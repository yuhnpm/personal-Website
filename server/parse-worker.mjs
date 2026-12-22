import { parentPort, workerData } from "node:worker_threads";
import { createRequire } from "node:module";
import path from "node:path";
import { JSDOM } from "jsdom";
import createDOMPurify from "dompurify";
import { marked } from "marked";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import yauzl from "yauzl";

const require = createRequire(import.meta.url);
const window = new JSDOM("").window;
const purify = createDOMPurify(window);
const bytes = Buffer.from(workerData.bytes);
const format = workerData.format;

function validateZip(expectedEntry) {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(bytes, { lazyEntries: true, validateEntrySizes: true }, (error, zip) => {
      if (error || !zip) { reject(new Error("Office 文件格式无效。")); return; }
      let count = 0, total = 0, found = false;
      const fail = (message) => { zip.close(); reject(new Error(message)); };
      zip.on("error", () => reject(new Error("Office 文件压缩内容无效。")));
      zip.on("entry", (entry) => {
        count++;
        total += entry.uncompressedSize;
        if (count > 5000 || total > 100 * 1024 * 1024 || entry.uncompressedSize > 50 * 1024 * 1024)
          return fail("Office 文件解压后过大，请拆分后上传。");
        if (entry.generalPurposeBitFlag & 1) return fail("暂不支持加密的 Office 文件。");
        if (entry.fileName === expectedEntry) found = true;
        zip.readEntry();
      });
      zip.on("end", () => found ? resolve() : reject(new Error("文件内容与扩展名不符。")));
      zip.readEntry();
    });
  });
}

function decode() {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { return new TextDecoder("gb18030").decode(bytes); }
}

function cleanHtml(html) {
  if (html.length > 30 * 1024 * 1024) throw new Error("解析后的内容过大，请拆分后上传。");
  const sanitized = purify.sanitize(html, {
    FORBID_TAGS: ["style", "iframe", "form", "input", "svg", "math"],
    FORBID_ATTR: ["style", "srcset"],
  });
  const root = window.document.createElement("div");
  root.innerHTML = sanitized;
  root.querySelectorAll("img").forEach((image) => {
    const src = image.getAttribute("src") || "";
    if (!/^data:image\/(png|jpeg|gif|webp);base64,/i.test(src) && !/^https:\/\//i.test(src)) image.removeAttribute("src");
    image.setAttribute("referrerpolicy", "no-referrer");
    image.setAttribute("loading", "lazy");
  });
  const headings = [];
  root.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach((heading, index) => {
    heading.id = "doc-heading-" + (index + 1);
    headings.push({ id: heading.id, text: heading.textContent.trim() || "章节", level: Number(heading.tagName.slice(1)) });
  });
  const text = Array.from(root.querySelectorAll("p,li,h1,h2,h3,h4,h5,h6,tr,pre,blockquote"))
    .map((element) => element.textContent).join("\n") || root.textContent;
  return { html: root.innerHTML, headings, text };
}

async function parse() {
  const starts = (...signature) => signature.every((value, index) => bytes[index] === value);
  if (format === "pdf" && !starts(0x25, 0x50, 0x44, 0x46, 0x2d)) throw new Error("文件内容不是有效的 PDF。");
  if (format === "xls" && !starts(0xd0, 0xcf, 0x11, 0xe0)) throw new Error("文件内容不是有效的 XLS。");
  if (format === "docx" || format === "xlsx") {
    if (!starts(0x50, 0x4b, 0x03, 0x04)) throw new Error("文件内容与扩展名不符。");
    await validateZip(format === "docx" ? "word/document.xml" : "xl/workbook.xml");
  }
  const warnings = [];
  if (format === "txt") {
    const text = decode();
    return { content: { type: "text", text }, searchText: text, warnings };
  }
  if (format === "md" || format === "docx") {
    let html;
    if (format === "md") html = await marked.parse(decode(), { gfm: true });
    else {
      const result = await mammoth.convertToHtml({ buffer: bytes }, { externalFileAccess: false });
      html = result.value;
      warnings.push(...result.messages.slice(0, 3).map((message) => message.message));
    }
    const clean = cleanHtml(html);
    return { content: { type: "html", html: clean.html, headings: clean.headings }, searchText: clean.text, warnings };
  }
  if (format === "pdf") {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const pdfRoot = path.dirname(require.resolve("pdfjs-dist/package.json"));
    const assetPath = (name) => path.join(pdfRoot, name).replaceAll("\\", "/") + "/";
    const task = pdfjs.getDocument({
      data: new Uint8Array(bytes), useSystemFonts: false,
      cMapUrl: assetPath("cmaps"), cMapPacked: true,
      standardFontDataUrl: assetPath("standard_fonts"), wasmUrl: assetPath("wasm"),
    });
    try {
      const pdf = await task.promise;
      if (pdf.numPages > 300) throw new Error("PDF 超过 300 页，请拆分后上传。");
      const pages = [];
      for (let index = 1; index <= pdf.numPages; index++) {
        const page = await pdf.getPage(index);
        const text = await page.getTextContent();
        pages.push(text.items.map((item) => "str" in item ? item.str : "").join(" "));
        page.cleanup();
      }
      if (!pages.join("").trim()) warnings.push("此 PDF 没有文字层，页面可阅读，正文搜索不可用。");
      return { content: { type: "pdf", pageCount: pdf.numPages }, searchText: pages.join("\n"), warnings };
    } finally { await task.destroy(); }
  }
  const book = XLSX.read(bytes, { type: "buffer", cellFormula: false, cellHTML: false, sheetRows: 5001 });
  if (book.SheetNames.length > 30) throw new Error("工作簿超过 30 个工作表，请拆分后上传。");
  const sheets = book.SheetNames.map((name) => {
    const sheet = book.Sheets[name];
    const reference = sheet["!fullref"] || sheet["!ref"];
    const range = reference ? XLSX.utils.decode_range(reference) : undefined;
    const truncated = Boolean(range && (range.e.r >= 5000 || range.e.c >= 100));
    const rows = range ? XLSX.utils.sheet_to_json(sheet, {
      header: 1, raw: false, defval: "", blankrows: false,
      range: { s: { r: 0, c: 0 }, e: { r: Math.min(range.e.r, 4999), c: Math.min(range.e.c, 99) } },
    }).map((row) => row.map((cell) => String(cell ?? ""))) : [];
    return { name, rows, truncated };
  });
  if (sheets.some((sheet) => sheet.truncated)) warnings.push("较大的工作表仅展示前 5000 行和 100 列。");
  return {
    content: { type: "sheets", sheets },
    searchText: sheets.map((sheet) => sheet.name + "\n" + sheet.rows.map((row) => row.join(" ")).join("\n")).join("\n"),
    warnings,
  };
}

try {
  parentPort.postMessage({ result: await parse() });
} catch (error) {
  parentPort.postMessage({ error: error instanceof Error ? error.message : "文档解析失败。" });
} finally {
  window.close();
}
