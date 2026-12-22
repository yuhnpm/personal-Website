"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { DocumentSummary } from "../lib/document-types";
import { ArrowIcon } from "./site-chrome";
import { ProjectVisual } from "./project-visual";
import { DocumentCover } from "./document-cover";
import { articleViews, projectViews } from "../lib/content-view";
import { useDocuments } from "../lib/use-documents";

function SearchField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <label className="collection-search">
      <span className="sr-only">{label}</span>
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
        <circle cx="8.8" cy="8.8" r="5.7" stroke="currentColor" strokeWidth="1.5" />
        <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="搜索标题、主题或关键词"
      />
    </label>
  );
}

export function ProjectCollection({ initialDocuments, initialError }: { initialDocuments: DocumentSummary[]; initialError: string }) {
  const { documents, error } = useDocuments(initialDocuments, initialError);
  const allProjects = useMemo(() => projectViews(documents), [documents]);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("全部");
  const categories = useMemo(() => ["全部", ...new Set(allProjects.map((project) => project.category))], [allProjects]);
  const filteredProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return allProjects.filter((project) => {
      const matchesCategory = activeCategory === "全部" || project.category === activeCategory;
      const searchable = [project.title, project.summary, project.category, project.searchText ?? "", ...project.tags].join(" ").toLocaleLowerCase();
      return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [activeCategory, allProjects, query]);

  return (
    <>
      {error && <p className="manager-warning" role="status">{error}</p>}
      <div className="collection-controls">
        <SearchField value={query} onChange={setQuery} label="搜索项目" />
        <div className="collection-filter-area">
          <div className="filter-chips" aria-label="项目类别筛选">
            {categories.map((category) => (
              <button
                aria-pressed={activeCategory === category}
                className={`filter-chip${activeCategory === category ? " filter-chip-active" : ""}`}
                key={category}
                onClick={() => setActiveCategory(category)}
                type="button"
              >
                {category}
              </button>
            ))}
          </div>
          <span aria-live="polite" className="collection-count">显示 {filteredProjects.length} / {allProjects.length} 个项目</span>
        </div>
      </div>

      {filteredProjects.length > 0 ? (
        <div className="project-grid collection-project-grid">
          {filteredProjects.map((project, index) => (
            <article className="project-card collection-project-card" key={project.slug}>
              {project.visual ? <ProjectVisual kind={project.visual} /> : project.format && <DocumentCover format={project.format} />}
              <div className="project-card-body">
                <div className="project-card-kicker mono-label">
                  <span>{project.code}</span>
                  <span className="project-order">{String(index + 1).padStart(2, "0")}</span>
                </div>
                <h2><Link href={`/projects/${project.slug}`}>{project.title}</Link></h2>
                <p>{project.summary}</p>
                <div className="project-card-meta"><span>{project.category}</span><span>{project.dateLabel}</span></div>
                <div className="tag-list" aria-label="项目主题">
                  {project.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}
                </div>
                <Link className="card-more" href={`/projects/${project.slug}`}>查看项目拆解 <ArrowIcon /></Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="collection-empty" role="status">
          <span className="mono-label">NO MATCHING PROJECTS</span>
          <p>没有找到符合条件的项目，试试其他关键词或类别。</p>
          <button className="text-reset" onClick={() => { setQuery(""); setActiveCategory("全部"); }} type="button">清除筛选</button>
        </div>
      )}
    </>
  );
}

export function ArticleCollection({ initialDocuments, initialError }: { initialDocuments: DocumentSummary[]; initialError: string }) {
  const { documents, error } = useDocuments(initialDocuments, initialError);
  const allArticles = useMemo(() => articleViews(documents), [documents]);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("全部");
  const categories = useMemo(() => ["全部", ...new Set(allArticles.map((article) => article.category))], [allArticles]);
  const filteredArticles = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return allArticles.filter((article) => {
      const matchesCategory = activeCategory === "全部" || article.category === activeCategory;
      const searchable = [article.title, article.description, article.category, article.searchText ?? "", ...article.tags].join(" ").toLocaleLowerCase();
      return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [activeCategory, allArticles, query]);
  const [featuredArticle, ...otherArticles] = filteredArticles;

  return (
    <>
      {error && <p className="manager-warning" role="status">{error}</p>}
      <div className="collection-controls">
        <SearchField value={query} onChange={setQuery} label="搜索文章" />
        <div className="collection-filter-area">
          <div className="filter-chips" aria-label="文章类别筛选">
            {categories.map((category) => (
              <button
                aria-pressed={activeCategory === category}
                className={`filter-chip${activeCategory === category ? " filter-chip-active" : ""}`}
                key={category}
                onClick={() => setActiveCategory(category)}
                type="button"
              >
                {category}
              </button>
            ))}
          </div>
          <span aria-live="polite" className="collection-count">显示 {filteredArticles.length} / {allArticles.length} 篇文章</span>
        </div>
      </div>

      {featuredArticle ? (
        <div className="article-collection">
          <article className="featured-article">
            <div className="featured-article-index mono-label"><span>FEATURED NOTE</span><span>/{String(allArticles.indexOf(featuredArticle) + 1).padStart(2, "0")}</span></div>
            <div className="featured-article-meta"><time dateTime={featuredArticle.dateTime}>{featuredArticle.date}</time><span>{featuredArticle.category}</span><span>{featuredArticle.readingMinutes} 分钟阅读</span></div>
            <h2><Link href={`/posts/${featuredArticle.slug}`}>{featuredArticle.title}</Link></h2>
            <p>{featuredArticle.description}</p>
            <div className="tag-list" aria-label="文章主题">
              {featuredArticle.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}
            </div>
            <Link className="card-more" href={`/posts/${featuredArticle.slug}`}>继续阅读 <ArrowIcon /></Link>
            <span className="featured-article-mark" aria-hidden="true">N.</span>
          </article>
          {otherArticles.length > 0 && (
            <div className="post-list article-archive" aria-label="更多文章">
              {otherArticles.map((article) => (
                <article className="post-row" key={article.slug}>
                  <div className="post-meta"><time dateTime={article.dateTime}>{article.date}</time><span>{article.category}</span></div>
                  <div className="post-content">
                    <h3><Link href={`/posts/${article.slug}`}>{article.title}</Link></h3>
                    <p>{article.description}</p>
                    <div className="article-row-tags">{article.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                  </div>
                  <Link className="post-arrow" href={`/posts/${article.slug}`} aria-label={`阅读：${article.title}`}><ArrowIcon diagonal /></Link>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="collection-empty" role="status">
          <span className="mono-label">NO MATCHING ARTICLES</span>
          <p>没有找到符合条件的文章，试试其他关键词或类别。</p>
          <button className="text-reset" onClick={() => { setQuery(""); setActiveCategory("全部"); }} type="button">清除筛选</button>
        </div>
      )}
    </>
  );
}
