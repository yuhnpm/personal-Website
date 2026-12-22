import type { Metadata } from "next";
import { ProjectCollection } from "../components/collections";
import { SiteHeader } from "../components/site-chrome";
import { SiteFooter } from "../components/site-footer";
import { getPublicIndex } from "../lib/public-api";

export const metadata: Metadata = {
  title: "项目案例 — 产品手记",
  description: "产品规划、AI 应用与工作流设计项目案例。",
};

export const dynamic = "force-dynamic";
export default async function ProjectsPage() {
  const { documents, error } = await getPublicIndex();
  return (
    <>
      <SiteHeader active="projects" />
      <main className="listing-page" id="main-content">
        <div className="page-shell">
          <header className="listing-intro">
            <div>
              <p className="section-kicker"><span className="kicker-block" />PROJECT INDEX / 作品索引</p>
              <h1>项目案例<span>。</span></h1>
              <p className="listing-description">记录从理解场景、拆解问题到形成产品方案的过程。</p>
            </div>
          </header>
          <ProjectCollection initialDocuments={documents} initialError={error} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
