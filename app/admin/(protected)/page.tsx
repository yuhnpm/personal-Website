import type { Metadata } from "next";
import { DocumentManager } from "../../components/document-manager";

export const metadata: Metadata = { title: "后台内容管理 — 产品手记" };
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ type?: string | string[] }> }) {
  const { type } = await searchParams;
  return <>
    <header className="admin-heading"><p className="mono-label">CONTENT MANAGEMENT</p><h1>内容管理<span>。</span></h1>
      <p className="admin-muted">上传、解析和维护文章与项目，发布后同步到网站。</p></header>
    <DocumentManager initialKind={type === "project" ? "project" : "article"} />
  </>;
}
