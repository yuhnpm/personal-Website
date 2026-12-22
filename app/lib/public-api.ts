import "server-only";
import type { DocumentSummary, UploadedDocument } from "./document-types";
import { emptyContact, type ContactInfo } from "./contact-types";

const base = (process.env.CONTENT_API_URL || "http://127.0.0.1:4000").replace(/\/$/, "");

export async function getPublicContact(): Promise<ContactInfo> {
  try {
    const response = await fetch(base + "/api/contact", { cache: "no-store", signal: AbortSignal.timeout(3000) });
    return response.ok ? await response.json() as ContactInfo : emptyContact;
  } catch { return emptyContact; }
}

export async function getPublicIndex(): Promise<{ documents: DocumentSummary[]; error: string }> {
  try {
    const response = await fetch(base + "/api/documents", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("API unavailable");
    return { documents: await response.json() as DocumentSummary[], error: "" };
  } catch {
    return { documents: [], error: "内容服务暂时无法连接，请稍后重试。" };
  }
}

export async function getPublicDocument(slug: string): Promise<UploadedDocument | undefined> {
  if (!/^[a-z0-9-]{1,110}$/.test(slug)) return undefined;
  const response = await fetch(base + "/api/documents/" + encodeURIComponent(slug), {
    cache: "no-store", signal: AbortSignal.timeout(5000),
  });
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error("内容服务暂时无法连接。");
  return await response.json() as UploadedDocument;
}
