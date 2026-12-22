import type { DocumentSummary, UploadedDocument } from "./document-types";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { ...options, cache: "no-store", credentials: "same-origin" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, body.error || "请求失败，请稍后重试。");
  return body as T;
}

export function notifyContentChanged() {
  window.dispatchEvent(new Event("product-notes-content-changed"));
}

export const contentChangedEvent = "product-notes-content-changed";
export const publicFileUrl = (slug: string) => "/api/documents/" + encodeURIComponent(slug) + "/file";
export const getAdminDocuments = () => apiRequest<DocumentSummary[]>("/api/admin/documents");
export const getPublicDocuments = () => apiRequest<DocumentSummary[]>("/api/documents");
export const saveAdminDocument = (form: FormData, slug?: string) => apiRequest<UploadedDocument>(
  "/api/admin/documents" + (slug ? "/" + encodeURIComponent(slug) : ""),
  { method: slug ? "PATCH" : "POST", body: form },
);
