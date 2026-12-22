import { parseDocument } from "./parse.mjs";
import { db, getDocument, insertDocument } from "./database.mjs";

export async function seedExamples(adminId) {
  if (db.prepare("SELECT value FROM settings WHERE key='sample_seed_v1'").get()) return;
  const { articles, projects } = await import("../app/content.ts");
  const examples = [
    ...articles.map((article) => ({
      slug: article.slug, kind: "article", title: article.title, category: article.category,
      summary: article.description, tags: article.tags, date: article.dateTime,
      markdown: article.sections.map((section) =>
        "## " + section.heading + "\n\n" + section.paragraphs.join("\n\n") +
        (section.bullets?.length ? "\n\n" + section.bullets.map((item) => "- " + item).join("\n") : "")
      ).join("\n\n"),
    })),
    ...projects.map((project, index) => ({
      slug: project.slug, kind: "project", title: project.title, category: project.category,
      summary: project.summary, tags: project.tags, date: "2026-12-0" + (index + 1),
      markdown: "## 项目背景\n\n" + project.context + "\n\n## 需要解决的问题\n\n" + project.challenge +
        "\n\n## 承担工作\n\n" + project.role + "\n\n## 设计过程\n\n" +
        project.steps.map((step) => "### " + step.number + " " + step.title + "\n\n" + step.description).join("\n\n") +
        "\n\n## 方案产出\n\n" + project.deliverables.map((item) => "- " + item).join("\n") +
        "\n\n## 复盘\n\n" + project.reflection,
    })),
  ];
  for (const item of examples) {
    if (getDocument(item.slug, true)) continue;
    const bytes = Buffer.from(item.markdown, "utf8");
    const parsed = await parseDocument(bytes, "md");
    const date = item.date.length === 7 ? item.date + "-01" : item.date;
    const timestamp = date + "T00:00:00.000Z";
    insertDocument({
      ...item, ...parsed, status: "published", filename: item.slug + ".md",
      format: "md", size: bytes.length, createdAt: timestamp, updatedAt: timestamp,
    }, bytes, adminId);
  }
  db.prepare("INSERT OR REPLACE INTO settings(key,value) VALUES ('sample_seed_v1','done')").run();
}
