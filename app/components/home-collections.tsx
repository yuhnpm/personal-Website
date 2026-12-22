"use client";

import Link from "next/link";
import type { DocumentSummary } from "../lib/document-types";
import { articleViews, projectViews } from "../lib/content-view";
import { useDocuments } from "../lib/use-documents";
import { DocumentCover } from "./document-cover";
import { ProjectVisual } from "./project-visual";
import { ArrowIcon } from "./site-chrome";

export function HomeCollections({ initialDocuments, initialError }: { initialDocuments: DocumentSummary[]; initialError: string }) {
  const { documents, error } = useDocuments(initialDocuments, initialError);
  const work = projectViews(documents).slice(0, 2);
  const notes = articleViews(documents).slice(0, 3);
  return (
    <>
      {error && <p className="page-shell manager-warning" role="status">{error}</p>}
      <section className="content-section work-section" id="work" aria-labelledby="work-title">
        <div className="page-shell">
          <div className="section-heading">
            <div>
              <p className="section-kicker"><span className="kicker-block" />SELECTED WORK</p>
              <h2 id="work-title">从真实问题，走到清晰方案。</h2>
              <p className="section-description">记录我如何理解场景、拆解问题，并把想法转化为可讨论的产品方案。</p>
            </div>
            <Link className="section-link" href="/projects">查看全部项目 <ArrowIcon /></Link>
          </div>
          <div className="project-grid">
            {work.map((project) => (
              <article className="project-card" key={project.slug}>
                {project.visual ? <ProjectVisual kind={project.visual} /> : project.format && <DocumentCover format={project.format} />}
                <div className="project-card-body">
                  <div className="project-card-kicker mono-label"><span>{project.code}</span><ArrowIcon diagonal /></div>
                  <h3><Link href={"/projects/" + project.slug}>{project.title}</Link></h3>
                  <p>{project.summary}</p>
                  <div className="tag-list" aria-label="项目主题">
                    {project.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}
                  </div>
                  <Link className="card-more" href={"/projects/" + project.slug}>项目案例 <ArrowIcon /></Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="content-section journal-section" id="journal" aria-labelledby="journal-title">
        <div className="page-shell journal-layout">
          <div className="journal-intro">
            <p className="section-kicker"><span className="kicker-block" />LATEST WRITING</p>
            <h2 id="journal-title">边做边想，<br />把经验写下来。</h2>
            <p className="section-description">关于产品设计、AI 应用、工作流和学习过程的记录。</p>
            <Link className="section-link journal-all-link" href="/posts">浏览全部文章 <ArrowIcon /></Link>
          </div>
          <div className="post-list">
            {notes.map((article) => (
              <article className="post-row" key={article.slug}>
                <div className="post-meta"><time dateTime={article.dateTime}>{article.date}</time><span>{article.category}</span></div>
                <div className="post-content">
                  <h3><Link href={"/posts/" + article.slug}>{article.title}</Link></h3>
                  <p>{article.description}</p>
                </div>
                <Link className="post-arrow" href={"/posts/" + article.slug} aria-label={"阅读：" + article.title}><ArrowIcon diagonal /></Link>
              </article>
            ))}
            <Link className="mobile-all-link" href="/posts">浏览全部文章 <ArrowIcon /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
