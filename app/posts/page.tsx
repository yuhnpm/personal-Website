import type { Metadata } from "next";
import { ArticleCollection } from "../components/collections";
import { SiteHeader } from "../components/site-chrome";
import { SiteFooter } from "../components/site-footer";
import { getPublicIndex } from "../lib/public-api";

export const metadata: Metadata = {
  title: "文章与学习笔记 — 产品手记",
  description: "关于产品方法、AI 应用、工作流和设计实践的学习记录。",
};

export const dynamic = "force-dynamic";
export default async function PostsPage() {
  const { documents, error } = await getPublicIndex();
  return (
    <>
      <SiteHeader active="posts" />
      <main className="listing-page posts-page" id="main-content">
        <div className="page-shell">
          <header className="listing-intro">
            <div>
              <p className="section-kicker"><span className="kicker-block" />FIELD NOTES / 学习记录</p>
              <h1>文章与笔记<span>。</span></h1>
              <p className="listing-description">把实践中的问题、方法和阶段性想法整理成可以回看的记录。</p>
            </div>
          </header>
          <ArticleCollection initialDocuments={documents} initialError={error} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
