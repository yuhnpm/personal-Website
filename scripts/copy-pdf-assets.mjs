import { cpSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = new URL("../node_modules/pdfjs-dist/", import.meta.url);
const destination = new URL("../public/pdfjs/", import.meta.url);
mkdirSync(destination, { recursive: true });
for (const name of ["build/pdf.worker.min.mjs", "cmaps", "standard_fonts", "wasm"]) {
  cpSync(new URL(name, source), new URL(name.replace("build/", ""), destination), { recursive: true });
}
console.log("PDF.js assets copied to", fileURLToPath(destination));
