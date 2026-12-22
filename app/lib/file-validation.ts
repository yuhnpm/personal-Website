import type { FileFormat } from "./document-types";

export const FILE_ACCEPT = ".md,.docx,.pdf,.xlsx,.xls,.txt";
const formats: FileFormat[] = ["md", "docx", "pdf", "xlsx", "xls", "txt"];

export function fileFormat(file: File): FileFormat {
  const extension = file.name.split(".").pop()?.toLowerCase() as FileFormat;
  if (!formats.includes(extension)) throw new Error("请选择 MD、DOCX、PDF、XLSX、XLS 或 TXT 文件。");
  if (!file.size || file.size > 20 * 1024 * 1024) throw new Error("文件不能为空，且不能超过 20 MB。");
  return extension;
}
