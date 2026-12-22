"use client";

import { useCallback, useEffect, useState, type DragEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, apiRequest, getAdminDocuments, notifyContentChanged, saveAdminDocument } from "../lib/api";
import { FILE_ACCEPT, fileFormat } from "../lib/file-validation";
import { getDocumentFile, listDocuments as listLegacyDocuments } from "../lib/document-store";
import type { DocumentKind, DocumentStatus, DocumentSummary } from "../lib/document-types";
import { ArrowIcon } from "./site-chrome";

function publicUrl(document: DocumentSummary) {
  return (document.kind === "article" ? "/posts/" : "/projects/") + document.slug;
}

function UploadForm({ initialKind, editing, onComplete, onCancel }: {
  initialKind: DocumentKind;
  editing?: DocumentSummary;
  onComplete: (document: DocumentSummary) => void;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<DocumentKind>(editing?.kind ?? initialKind);
  const [status, setStatus] = useState<DocumentStatus>(editing?.status ?? "published");
  const [title, setTitle] = useState(editing?.title ?? "");
  const [category, setCategory] = useState(editing?.category ?? (initialKind === "article" ? "学习笔记" : "产品项目"));
  const [tags, setTags] = useState(editing?.tags.join("，") ?? "");
  const [summary, setSummary] = useState(editing?.summary ?? "");
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  function chooseFile(selected?: File) {
    if (!selected) return;
    try {
      fileFormat(selected);
      setFile(selected);
      setError("");
      if (!title.trim()) setTitle(selected.name.replace(/\.[^.]+$/, ""));
    } catch (cause) {
      setFile(undefined);
      setError(cause instanceof Error ? cause.message : "文件无法使用。");
    }
  }
  function drop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length > 1) { setError("每次请选择一个文件。"); return; }
    chooseFile(event.dataTransfer.files[0]);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing && !file) { setError("请先选择文件。"); return; }
    const form = new FormData();
    for (const [key, value] of Object.entries({ kind, status, title, category, tags, summary })) form.set(key, value);
    if (file) form.set("file", file);
    setError(""); setBusy(true);
    try { onComplete(await saveAdminDocument(form, editing?.slug)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "保存失败。"); }
    finally { setBusy(false); }
  }
  return (
    <form className="manager-form" onSubmit={submit}>
      <div className="manager-form-heading">
        <div><p className="mono-label">CONTENT / {editing ? "EDIT" : "UPLOAD"}</p><h2>{editing ? "编辑内容" : "上传文档"}</h2></div>
        {editing && <button className="text-reset" type="button" onClick={onCancel}>取消编辑</button>}
      </div>
      <label className="upload-drop" data-dragging={dragging || undefined}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)} onDrop={drop}>
        <input type="file" accept={FILE_ACCEPT} disabled={busy} onChange={(event) => chooseFile(event.target.files?.[0])} />
        <strong>{file?.name ?? (editing ? "选择新版文件，或保留原文件" : "点击选择或拖拽文件到这里")}</strong>
        <span>MD、DOCX、PDF、XLSX、XLS、TXT，单个文件不超过 20 MB</span>
      </label>
      <div className="manager-fields">
        <label>内容类型<select value={kind} disabled={Boolean(editing)} onChange={(event) => {
          const next = event.target.value as DocumentKind;
          setKind(next); setCategory(next === "article" ? "学习笔记" : "产品项目");
        }}><option value="article">文章</option><option value="project">项目</option></select></label>
        <label>发布状态<select value={status} onChange={(event) => setStatus(event.target.value as DocumentStatus)}>
          <option value="published">已发布</option><option value="draft">草稿</option>
        </select></label>
        <label>标题<input value={title} maxLength={120} required onChange={(event) => setTitle(event.target.value)} placeholder="默认使用文件名" /></label>
        <label>分类<input value={category} maxLength={40} onChange={(event) => setCategory(event.target.value)} /></label>
        <label className="manager-wide">标签<input value={tags} maxLength={160} onChange={(event) => setTags(event.target.value)} placeholder="用逗号分隔，最多 8 个" /></label>
        <label className="manager-wide">摘要<textarea value={summary} maxLength={240} rows={3}
          onChange={(event) => setSummary(event.target.value)} placeholder="留空时从正文提取" /></label>
      </div>
      {error && <p className="manager-error" role="alert">{error}</p>}
      <div className="manager-actions">
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? "正在解析并保存" : editing ? "保存修改" : "上传并保存"}</button>
        <span>服务端解析文件，已发布内容会显示在网站上。</span>
      </div>
    </form>
  );
}

export function DocumentManager({ initialKind }: { initialKind: DocumentKind }) {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState<DocumentSummary>();
  const [formKey, setFormKey] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | DocumentKind>("all");
  const [importing, setImporting] = useState(false);
  const reload = useCallback(() => {
    void getAdminDocuments().then((items) => { setDocuments(items); setError(""); })
      .catch((cause: unknown) => {
        if (cause instanceof ApiError && cause.status === 401) router.replace("/admin/login");
        else setError("无法读取内容，请检查内容服务。");
      }).finally(() => setLoaded(true));
  }, [router]);
  useEffect(() => { reload(); }, [reload]);
  function changed(message: string) {
    setNotice(message); setError(""); notifyContentChanged(); reload();
  }
  async function remove(document: DocumentSummary) {
    if (!window.confirm("确定永久删除“" + document.title + "”及其原文件吗？")) return;
    try {
      await apiRequest("/api/admin/documents/" + document.slug, { method: "DELETE" });
      if (editing?.slug === document.slug) { setEditing(undefined); setFormKey((key) => key + 1); }
      changed("内容已删除。");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "删除失败。"); }
  }
  async function toggleStatus(document: DocumentSummary) {
    const form = new FormData();
    form.set("status", document.status === "published" ? "draft" : "published");
    try { await saveAdminDocument(form, document.slug); changed("发布状态已更新。"); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "更新失败。"); }
  }
  async function importLegacy() {
    setImporting(true); setError(""); setNotice("");
    let imported = 0, skipped = 0, failed = 0;
    try {
      const legacy = await listLegacyDocuments();
      for (const item of legacy) {
        if (documents.some((doc) => doc.slug === item.slug)) { skipped++; continue; }
        try {
          const file = await getDocumentFile(item.slug);
          if (!file) { failed++; continue; }
          const form = new FormData();
          for (const [key, value] of Object.entries({ legacyId: item.slug, kind: item.kind, status: "published",
            title: item.title, category: item.category, tags: item.tags.join(","), summary: item.summary })) form.set(key, value);
          form.set("file", file, item.filename);
          await saveAdminDocument(form);
          imported++;
        } catch (cause) {
          if (cause instanceof ApiError && cause.status === 409) skipped++; else failed++;
        }
      }
      changed("旧版内容导入完成。成功 " + imported + " 条，已存在 " + skipped + " 条，失败 " + failed + " 条。");
    } catch { setError("无法读取当前浏览器中的旧版内容。"); }
    finally { setImporting(false); }
  }
  const search = query.trim().toLocaleLowerCase();
  const visible = documents.filter((doc) => (filter === "all" || doc.kind === filter) &&
    (!search || [doc.title, doc.filename, doc.category, ...doc.tags].join(" ").toLocaleLowerCase().includes(search)));
  return (
    <div className="manager-layout">
      <div>
        <UploadForm key={formKey} initialKind={initialKind} editing={editing}
          onCancel={() => { setEditing(undefined); setFormKey((key) => key + 1); }}
          onComplete={() => { setEditing(undefined); setFormKey((key) => key + 1); changed("内容已保存。"); }} />
        {notice && <p className="manager-notice" role="status">{notice}</p>}
        {error && <p className="manager-error" role="alert">{error}</p>}
      </div>
      <section className="manager-list">
        <div className="manager-form-heading"><div><p className="mono-label">CONTENT LIBRARY</p><h2>内容列表</h2></div><span className="collection-count">{documents.length} 条</span></div>
        <div className="manager-library-controls">
          <label className="collection-search"><span className="sr-only">搜索内容</span>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题、文件名或标签" /></label>
          <div className="filter-chips" aria-label="内容类型">
            {([["all", "全部"], ["article", "文章"], ["project", "项目"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={filter === value}
                className={"filter-chip" + (filter === value ? " filter-chip-active" : "")} onClick={() => setFilter(value)}>{label}</button>
            ))}
          </div>
        </div>
        {!loaded && <p className="manager-empty">正在加载…</p>}
        {loaded && !visible.length && <p className="manager-empty">暂无符合条件的内容。</p>}
        {visible.map((doc) => <article className="manager-item" key={doc.slug}>
          <div className="manager-item-meta"><span>{doc.kind === "article" ? "文章" : "项目"}</span>
            <span>{doc.status === "published" ? "已发布" : "草稿"}</span><span>{doc.format.toUpperCase()}</span></div>
          <h3>{doc.title}</h3><p>{doc.filename}</p>
          {doc.warnings.map((warning) => <p className="manager-warning" key={warning}>{warning}</p>)}
          <div className="manager-item-actions">
            {doc.status === "published" && <Link href={publicUrl(doc)}>查看 <ArrowIcon /></Link>}
            <button type="button" onClick={() => { setEditing(doc); setFormKey((key) => key + 1); setNotice(""); }}>编辑 / 替换</button>
            <button type="button" onClick={() => void toggleStatus(doc)}>{doc.status === "published" ? "转为草稿" : "发布"}</button>
            <button className="delete-action" type="button" onClick={() => void remove(doc)}>删除</button>
          </div>
        </article>)}
        <div className="legacy-import">
          <button className="text-reset" type="button" disabled={importing} onClick={() => void importLegacy()}>
            {importing ? "正在导入…" : "导入旧版浏览器内容"}
          </button>
          <p>将当前浏览器以前上传的内容复制到数据库，已存在的内容会跳过。</p>
        </div>
      </section>
    </div>
  );
}
