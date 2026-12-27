import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { cp, mkdir, copyFile } from "node:fs/promises";
const require = createRequire(import.meta.url);
const root = dirname(require.resolve("pdfjs-dist/package.json"));
const output = new URL("../public/pdf-assets/", import.meta.url);
await mkdir(output, { recursive: true });
await copyFile(join(root, "LICENSE"), new URL("LICENSE", output));
await copyFile(join(root, "build", "pdf.worker.min.mjs"), new URL("pdf.worker.min.mjs", output));
for (const folder of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
  await cp(join(root, folder), new URL(folder + "/", output), { recursive: true });
}
console.log("PDF viewer assets ready.");
