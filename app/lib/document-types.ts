export type DocumentKind = "article" | "project";
export type DocumentStatus = "draft" | "published";
export type FileFormat = "md" | "docx" | "pdf" | "xlsx" | "xls" | "txt";

export type DocumentHeading = { id: string; text: string; level: number };
export type SheetData = { name: string; rows: string[][]; truncated: boolean };
export type ParsedContent =
  | { type: "html"; html: string; headings: DocumentHeading[] }
  | { type: "text"; text: string }
  | { type: "pdf"; pageCount: number }
  | { type: "sheets"; sheets: SheetData[] };

export type DocumentSummary = {
  slug: string;
  kind: DocumentKind;
  status: DocumentStatus;
  title: string;
  category: string;
  tags: string[];
  summary: string;
  filename: string;
  format: FileFormat;
  size: number;
  createdAt: string;
  updatedAt: string;
  searchText: string;
  warnings: string[];
};
export type UploadedDocument = DocumentSummary & { content: ParsedContent };
