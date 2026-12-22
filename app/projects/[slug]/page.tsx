import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UploadedDetail } from "../../components/uploaded-detail";
import { SiteHeader } from "../../components/site-chrome";
import { SiteFooter } from "../../components/site-footer";
import { getPublicDocument } from "../../lib/public-api";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const document = await getPublicDocument((await params).slug);
  return document?.kind === "project"
    ? { title: document.title + " — 产品手记", description: document.summary }
    : { title: "项目未找到 — 产品手记" };
}
export default async function ProjectPage({ params }: Props) {
  const document = await getPublicDocument((await params).slug);
  if (!document || document.kind !== "project") notFound();
  return <><SiteHeader active="projects" /><UploadedDetail document={document} /><SiteFooter /></>;
}
