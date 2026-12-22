import type { ProjectVisualKind } from "../content";
import type { FileFormat, DocumentSummary } from "./document-types";

export type ArticleView = {
  slug: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  date: string;
  dateTime: string;
  readingMinutes: number;
  format?: FileFormat;
  searchText?: string;
};

export type ProjectView = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  code: string;
  dateLabel: string;
  visual?: ProjectVisualKind;
  format?: FileFormat;
  searchText?: string;
};

const exampleVisuals: Record<string, { code: string; visual: ProjectVisualKind }> = {
  "defect-judgement": { code: "CASE / AI PRODUCT", visual: "flow" },
  "station-operations": { code: "CASE / FIELD NOTES", visual: "structure" },
};

export function articleViews(uploads: DocumentSummary[]): ArticleView[] {
  return uploads.filter((item) => item.kind === "article").map((item) => ({
      slug: item.slug, title: item.title, description: item.summary,
      category: item.category, tags: item.tags, format: item.format,
      date: item.createdAt.slice(0, 10).replaceAll("-", "."),
      dateTime: item.createdAt.slice(0, 10),
      readingMinutes: Math.max(1, Math.ceil(item.searchText.length / 400)),
      searchText: item.searchText,
    }));
}

export function projectViews(uploads: DocumentSummary[]): ProjectView[] {
  return uploads.filter((item) => item.kind === "project").map((item) => ({
      slug: item.slug, title: item.title, summary: item.summary,
      category: item.category, tags: item.tags, format: item.format,
      code: exampleVisuals[item.slug]?.code ?? "DOCUMENT / " + item.format.toUpperCase(),
      visual: exampleVisuals[item.slug]?.visual,
      dateLabel: item.createdAt.slice(0, 10).replaceAll("-", "."),
      searchText: item.searchText,
    }));
}
