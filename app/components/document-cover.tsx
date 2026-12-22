import type { FileFormat } from "../lib/document-types";

export function DocumentCover({ format }: { format: FileFormat }) {
  return (
    <div className="document-cover" aria-hidden="true">
      <div className="document-cover-paper">
        <span>{format.toUpperCase()}</span>
        <i /><i /><i />
      </div>
      <small>DOCUMENT PREVIEW</small>
    </div>
  );
}
