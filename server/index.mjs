import http from "node:http";
import { randomUUID } from "node:crypto";
import { config } from "./config.mjs";
import { db, transaction, listDocuments, getDocument, getFile, insertDocument, updateDocument, deleteDocument } from "./database.mjs";
import { currentAdmin, createSession, endSession,
  verifyPassword, hashPassword, validPassword } from "./auth.mjs";
import { parseDocument } from "./parse.mjs";
import { getContact, saveContact, validateContact } from "./contact.mjs";

const formats = new Set(["md", "docx", "pdf", "xlsx", "xls", "txt"]);
let parsing = 0;

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function json(res, status, data, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff", ...headers });
  res.end(JSON.stringify(data));
}
function readBody(req, max) {
  if (Number(req.headers["content-length"] || 0) > max) {
    req.resume();
    return Promise.reject(new HttpError(413, "请求内容过大。"));
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size <= max) chunks.push(chunk);
    });
    req.on("end", () => size > max ? reject(new HttpError(413, "请求内容过大。")) : resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
async function readJson(req) {
  try {
    const value = JSON.parse((await readBody(req, 8192)).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid JSON object");
    return value;
  }
  catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "请求格式无效。");
  }
}
function checkOrigin(req) {
  if (!config.origins.includes(req.headers.origin)) throw new HttpError(403, "请求来源不受信任。");
}
function requireAdmin(req) {
  const admin = currentAdmin(req);
  if (!admin) throw new HttpError(401, "登录已失效，请重新登录。");
  return admin;
}
function safeFilename(name) {
  return String(name).split(/[\\/]/).pop().replace(/[\x00-\x1f\x7f]/g, "").slice(0, 180) || "document";
}
async function readDocumentForm(req) {
  const contentType = req.headers["content-type"] || "";
  if (!contentType.startsWith("multipart/form-data;")) throw new HttpError(400, "请使用文件表单提交。");
  const body = await readBody(req, config.maxFileBytes + 64 * 1024);
  try {
    return await new Request("http://localhost/", { method: "POST", headers: { "content-type": contentType }, body }).formData();
  } catch { throw new HttpError(400, "文件表单格式无效。"); }
}
function field(form, name, max, fallback = "") {
  const value = form.get(name);
  if (value === null) return fallback;
  if (typeof value !== "string" || value.length > max) throw new HttpError(400, name + " 字段过长或格式无效。");
  return value.trim();
}
async function makeDocument(form, existing) {
  const kind = field(form, "kind", 20, existing?.kind || "article");
  const status = field(form, "status", 20, existing?.status || "published");
  if (!["article", "project"].includes(kind) || (existing && kind !== existing.kind))
    throw new HttpError(400, "内容类型无效。");
  if (!["draft", "published"].includes(status)) throw new HttpError(400, "发布状态无效。");
  const title = field(form, "title", 120, existing?.title || "");
  if (!title) throw new HttpError(400, "请填写标题。");
  const category = field(form, "category", 40, existing?.category || (kind === "article" ? "学习笔记" : "产品项目")) ||
    (kind === "article" ? "学习笔记" : "产品项目");
  const tags = [...new Set(field(form, "tags", 160, existing?.tags.join(",") || "")
    .split(/[,，、]/).map((tag) => tag.trim()).filter(Boolean))].slice(0, 8);
  const summary = field(form, "summary", 240, existing?.summary || "");
  const file = form.get("file");
  if (file && (typeof file === "string" || file.size === 0)) throw new HttpError(400, "文件不能为空。");
  let bytes, filename = existing?.filename, format = existing?.format, size = existing?.size;
  let content = existing?.content, searchText = existing?.searchText, warnings = existing?.warnings;
  if (file && typeof file !== "string" && file.size > 0) {
    if (file.size > config.maxFileBytes) throw new HttpError(413, "文件超过 20 MB。");
    filename = safeFilename(file.name);
    format = filename.split(".").pop().toLowerCase();
    if (!formats.has(format)) throw new HttpError(400, "仅支持 MD、DOCX、PDF、XLSX、XLS、TXT。");
    if (parsing >= 2) throw new HttpError(503, "解析服务繁忙，请稍后重试。");
    bytes = Buffer.from(await file.arrayBuffer());
    size = bytes.length;
    parsing++;
    try {
      const parsed = await parseDocument(bytes, format);
      ({ content, searchText, warnings } = parsed);
    } catch (error) { throw new HttpError(422, error.message || "文档解析失败。"); }
    finally { parsing--; }
  }
  if (!content) throw new HttpError(400, "请上传一个非空文件。");
  const now = new Date().toISOString();
  const legacyId = field(form, "legacyId", 50);
  if (legacyId && !/^upload-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(legacyId))
    throw new HttpError(400, "旧版内容标识无效。");
  const slug = existing?.slug || legacyId || "upload-" + randomUUID();
  if (!existing && getDocument(slug, true)) throw new HttpError(409, "这份内容已导入。");
  return { bytes, doc: {
    slug, kind, status, title, category, tags, filename, format, size, content, searchText,
    warnings, summary: summary || searchText.replace(/\s+/g, " ").trim().slice(0, 100) || "文档内容",
    createdAt: existing?.createdAt || now, updatedAt: now,
  } };
}
function sendFile(res, file) {
  const encoded = encodeURIComponent(file.filename).replace(/['()*]/g, (char) => "%" + char.charCodeAt(0).toString(16).toUpperCase());
  res.writeHead(200, { "Content-Type": "application/octet-stream", "Content-Length": file.data.length,
    "Content-Disposition": "attachment; filename=\"document\"; filename*=UTF-8''" + encoded,
    "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(Buffer.from(file.data));
}

async function handle(req, res) {
  const url = new URL(req.url, "http://localhost");
  const route = url.pathname;
  const method = req.method;
  if (["POST", "PATCH", "DELETE", "PUT"].includes(method)) checkOrigin(req);
  if (route === "/api/health" && method === "GET") return json(res, 200, { ok: true });
  if (route === "/api/contact" && method === "GET") return json(res, 200, getContact());
  if (route === "/api/admin/login" && method === "POST") {
    const body = await readJson(req);
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const admin = db.prepare("SELECT * FROM admins WHERE username=?").get(username);
    const valid = await verifyPassword(body.password, admin?.password_hash);
    if (!valid || !admin) throw new HttpError(401, "账号或密码错误。");
    return json(res, 200, { username: admin.username }, { "Set-Cookie": createSession(admin.id) });
  }
  if (route === "/api/admin/session" && method === "GET") {
    const admin = requireAdmin(req);
    return json(res, 200, { username: admin.username });
  }
  if (route === "/api/admin/logout" && method === "POST")
    return json(res, 200, { ok: true }, { "Set-Cookie": endSession(req) });
  if (route === "/api/admin/password" && method === "POST") {
    const admin = requireAdmin(req);
    const body = await readJson(req);
    if (!validPassword(body.newPassword)) throw new HttpError(400, "新密码不能为空。");
    const row = db.prepare("SELECT password_hash FROM admins WHERE id=?").get(admin.id);
    if (!await verifyPassword(body.currentPassword, row.password_hash)) throw new HttpError(400, "当前密码错误。");
    const hash = await hashPassword(body.newPassword);
    transaction(() => {
      db.prepare("UPDATE admins SET password_hash=?,updated_at=? WHERE id=?").run(hash, new Date().toISOString(), admin.id);
      db.prepare("DELETE FROM sessions WHERE admin_id=?").run(admin.id);
    });
    return json(res, 200, { ok: true }, { "Set-Cookie": "pn_session=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0" +
      (config.secureCookie ? "; Secure" : "") });
  }
  if (route === "/api/documents" && method === "GET") return json(res, 200, listDocuments());
  const publicMatch = route.match(/^\/api\/documents\/([a-z0-9-]{1,110})(\/file)?$/);
  if (publicMatch && method === "GET") {
    const item = publicMatch[2] ? getFile(publicMatch[1]) : getDocument(publicMatch[1]);
    if (!item) throw new HttpError(404, "内容不存在。");
    return publicMatch[2] ? sendFile(res, item) : json(res, 200, item);
  }
  if (route.startsWith("/api/admin/")) {
    const admin = requireAdmin(req);
    if (route === "/api/admin/contact" && method === "GET") return json(res, 200, getContact());
    if (route === "/api/admin/contact" && method === "PUT") {
      const body = await readJson(req);
      let contact;
      try { contact = validateContact(body); }
      catch (error) { throw new HttpError(400, error.message); }
      return json(res, 200, saveContact(contact));
    }
    if (route === "/api/admin/documents" && method === "GET") return json(res, 200, listDocuments(true));
    if (route === "/api/admin/documents" && method === "POST") {
      const { doc, bytes } = await makeDocument(await readDocumentForm(req));
      return json(res, 201, insertDocument(doc, bytes, admin.id));
    }
    const match = route.match(/^\/api\/admin\/documents\/([a-z0-9-]{1,110})$/);
    if (match && (method === "PATCH" || method === "DELETE")) {
      const existing = getDocument(match[1], true);
      if (!existing) throw new HttpError(404, "内容不存在。");
      if (method === "DELETE") { deleteDocument(match[1]); return json(res, 200, { ok: true }); }
      const { doc, bytes } = await makeDocument(await readDocumentForm(req), existing);
      return json(res, 200, updateDocument(doc, bytes));
    }
  }
  throw new HttpError(404, "接口不存在。");
}

const server = http.createServer((req, res) => {
  void handle(req, res).catch((error) => {
    if (!(error instanceof HttpError)) console.error("API error:", error);
    if (!res.headersSent) json(res, error.status || 500, { error: error instanceof HttpError ? error.message : "服务暂时不可用。" });
    else res.end();
  });
});
server.requestTimeout = 60000;
server.listen(config.port, config.host, () => console.log("内容 API 已启动 http://" + config.host + ":" + config.port));
