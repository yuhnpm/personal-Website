"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { loadPdf } from "../lib/document-parser";
import { publicFileUrl } from "../lib/api";
import type { SheetData, UploadedDocument } from "../lib/document-types";
import { ArrowIcon } from "./site-chrome";

function HtmlDocument({ html }: { html: string }) {
  // The content service sanitizes HTML before storing it.
  return <div className="document-prose" dangerouslySetInnerHTML={{ __html: html }} />;
}

function SheetViewer({ sheets }: { sheets: SheetData[] }) {
  const [sheetIndex, setSheetIndex] = useState(0);
  const [page, setPage] = useState(0);
  const sheet = sheets[sheetIndex];
  if (!sheet) return <p>工作簿中没有工作表。</p>;
  const pageSize = 100;
  const pageCount = Math.max(1, Math.ceil(sheet.rows.length / pageSize));
  const rows = sheet.rows.slice(page * pageSize, (page + 1) * pageSize);
  return (
    <div className="sheet-viewer">
      <div className="viewer-toolbar">
        <label>工作表
          <select value={sheetIndex} onChange={(event) => { setSheetIndex(Number(event.target.value)); setPage(0); }}>
            {sheets.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}
          </select>
        </label>
        <div className="viewer-pagination">
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>上一页</button>
          <span>{page + 1} / {pageCount}</span>
          <button type="button" disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)}>下一页</button>
        </div>
      </div>
      <div className="sheet-table-wrap">
        <table>
          <tbody>{rows.map((row, index) => (
            <tr key={index}><th scope="row">{page * pageSize + index + 1}</th>{row.map((cell, column) => <td key={column}>{cell}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
      {sheet.truncated && <p className="manager-warning">此工作表仅展示前 5000 行和 100 列。</p>}
    </div>
  );
}

function PdfViewer({ url }: { url: string }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [pageNumber, setPageNumber] = useState(1);
  const [error, setError] = useState("");
  const [rendering, setRendering] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    let task: Awaited<ReturnType<typeof loadPdf>> | undefined;
    void (async () => {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error("PDF unavailable");
      const bytes = await response.arrayBuffer();
      if (cancelled) return;
      task = await loadPdf(bytes);
      if (cancelled) { await task.destroy(); return; }
      const loaded = await task.promise;
      if (!cancelled) setPdf(loaded);
    })().catch(() => { if (!cancelled) setError("PDF 加载失败，请重新上传文件。"); });
    return () => { cancelled = true; if (task) void task.destroy(); };
  }, [url]);
  useEffect(() => {
    if (!pdf || !canvasRef.current) return;
    let cancelled = false;
    let render: RenderTask | undefined;
    const canvas = canvasRef.current;
    setRendering(true);
    void (async () => {
      const page = await pdf.getPage(pageNumber);
      if (cancelled) return;
      const viewport = page.getViewport({ scale: 1.5 });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      render = page.render({ canvas, viewport });
      await render.promise;
      if (!cancelled) setRendering(false);
    })().catch(() => {
      if (!cancelled) { setError("PDF 页面显示失败。"); setRendering(false); }
    });
    return () => { cancelled = true; render?.cancel(); };
  }, [pdf, pageNumber]);
  if (error) return <p className="manager-error" role="alert">{error}</p>;
  return (
    <div className="pdf-viewer">
      <div className="viewer-toolbar">
        <span>{!pdf ? "正在加载 PDF" : rendering ? "正在显示页面" : "PDF 阅读"}</span>
        {pdf && <div className="viewer-pagination">
          <button type="button" disabled={pageNumber <= 1} onClick={() => setPageNumber(pageNumber - 1)}>上一页</button>
          <span>{pageNumber} / {pdf.numPages}</span>
          <button type="button" disabled={pageNumber >= pdf.numPages} onClick={() => setPageNumber(pageNumber + 1)}>下一页</button>
        </div>}
      </div>
      <canvas ref={canvasRef} aria-label={"PDF 第 " + pageNumber + " 页"} />
    </div>
  );
}

export function UploadedDetail({ document }: { document: UploadedDocument }) {
  const kind = document.kind;
  const fileUrl = publicFileUrl(document.slug);
  const listUrl = kind === "article" ? "/posts" : "/projects";
  const listName = kind === "article" ? "文章与笔记" : "项目案例";
  return (
    <>
      <main className="detail-page" id="main-content">
        <div className="page-shell">
          <nav className="detail-breadcrumb" aria-label="面包屑导航"><Link href={listUrl}>{listName}</Link><span>/</span><span>文档详情</span></nav>
            <header className="article-detail-header uploaded-header">
              <p className="section-kicker"><span className="kicker-block" />{document.format.toUpperCase()} / {document.category}</p>
              <h1>{document.title}</h1>
              <p className="article-detail-description">{document.summary}</p>
              <div className="article-detail-meta"><time dateTime={document.createdAt}>{document.createdAt.slice(0, 10)}</time><span>{document.category}</span><span>{document.filename}</span></div>
              <div className="tag-list">{document.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div>
              <div className="uploaded-actions">
                <a className="file-download" href={fileUrl}>下载原文件 <ArrowIcon /></a>
              </div>
            </header>
            {document.warnings.map((warning) => <p className="manager-warning" key={warning}>{warning}</p>)}
            <div className="uploaded-layout">
              <article className="uploaded-body">
                {document.content.type === "html" && <HtmlDocument html={document.content.html} />}
                {document.content.type === "text" && <pre className="document-text">{document.content.text}</pre>}
                {document.content.type === "sheets" && <SheetViewer sheets={document.content.sheets} />}
                {document.content.type === "pdf" && <PdfViewer url={fileUrl} />}
              </article>
              {document.content.type === "html" && document.content.headings.length > 0 && (
                <aside className="uploaded-toc aside-card">
                  <p className="mono-label">ON THIS PAGE</p><h2>本文目录</h2>
                  {document.content.headings.map((heading) => <a key={heading.id} href={"#" + heading.id}>{heading.text}</a>)}
                </aside>
              )}
            </div>
        </div>
      </main>
    </>
  );
}
