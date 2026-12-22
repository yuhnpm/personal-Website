import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { config } from "./config.mjs";

mkdirSync(path.dirname(config.database), { recursive: true });
export const db = new DatabaseSync(config.database);
const version = db.prepare("PRAGMA user_version").get().user_version;
if (version > 1) throw new Error("数据库版本高于当前服务支持的版本。");
db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));

export function transaction(action) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = action();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function tagsFor(slug) {
  return db.prepare(
    "SELECT t.name FROM document_tags dt JOIN tags t ON t.id = dt.tag_id WHERE dt.document_slug = ? ORDER BY dt.position"
  ).all(slug).map((row) => row.name);
}

function toDocument(row, full = false) {
  if (!row) return undefined;
  const result = {
    slug: row.slug, kind: row.kind, status: row.status, title: row.title,
    category: row.category, summary: row.summary, filename: row.filename,
    format: row.format, size: row.size, searchText: row.search_text,
    warnings: JSON.parse(row.warnings_json), tags: tagsFor(row.slug),
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
  if (full) result.content = JSON.parse(row.content_json);
  return result;
}

const summaryColumns = "slug, kind, status, title, category, summary, filename, format, size, search_text, warnings_json, created_at, updated_at";

export function listDocuments(admin = false) {
  return db.prepare(
    "SELECT " + summaryColumns + " FROM documents" + (admin ? "" : " WHERE status = 'published'") + " ORDER BY created_at DESC, slug"
  ).all().map((row) => toDocument(row));
}

export function getDocument(slug, admin = false) {
  const row = db.prepare("SELECT * FROM documents WHERE slug = ?" + (admin ? "" : " AND status = 'published'")).get(slug);
  return toDocument(row, true);
}

export function getFile(slug, admin = false) {
  return db.prepare(
    "SELECT f.data, d.filename FROM document_files f JOIN documents d ON d.slug = f.document_slug WHERE d.slug = ?" +
    (admin ? "" : " AND d.status = 'published'")
  ).get(slug);
}

function setTags(slug, tags) {
  db.prepare("DELETE FROM document_tags WHERE document_slug = ?").run(slug);
  const insertTag = db.prepare("INSERT OR IGNORE INTO tags(name) VALUES (?)");
  const findTag = db.prepare("SELECT id FROM tags WHERE name = ?");
  const link = db.prepare("INSERT INTO document_tags(document_slug, tag_id, position) VALUES (?, ?, ?)");
  tags.forEach((tag, position) => {
    insertTag.run(tag);
    link.run(slug, findTag.get(tag).id, position);
  });
}

export function insertDocument(doc, bytes, adminId) {
  return transaction(() => {
    db.prepare(
      "INSERT INTO documents(slug,kind,status,title,category,summary,filename,format,size,content_json,search_text,warnings_json,created_at,updated_at,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    ).run(doc.slug, doc.kind, doc.status, doc.title, doc.category, doc.summary, doc.filename,
      doc.format, doc.size, JSON.stringify(doc.content), doc.searchText, JSON.stringify(doc.warnings),
      doc.createdAt, doc.updatedAt, adminId);
    db.prepare("INSERT INTO document_files(document_slug,data) VALUES (?,?)").run(doc.slug, bytes);
    setTags(doc.slug, doc.tags);
    return getDocument(doc.slug, true);
  });
}

export function updateDocument(doc, bytes) {
  return transaction(() => {
    db.prepare(
      "UPDATE documents SET status=?,title=?,category=?,summary=?,filename=?,format=?,size=?,content_json=?,search_text=?,warnings_json=?,updated_at=? WHERE slug=?"
    ).run(doc.status, doc.title, doc.category, doc.summary, doc.filename, doc.format, doc.size,
      JSON.stringify(doc.content), doc.searchText, JSON.stringify(doc.warnings), doc.updatedAt, doc.slug);
    if (bytes) db.prepare("UPDATE document_files SET data=? WHERE document_slug=?").run(bytes, doc.slug);
    setTags(doc.slug, doc.tags);
    return getDocument(doc.slug, true);
  });
}

export function deleteDocument(slug) {
  return db.prepare("DELETE FROM documents WHERE slug=?").run(slug).changes;
}
