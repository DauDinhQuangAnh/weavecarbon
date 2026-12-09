#!/usr/bin/env node
// pdf.js (xem trước báo cáo AI) chạy trình phân tích PDF trong một Web Worker nạp từ URL.
// Tự host worker trong public/ thay vì CDN để qua kiểm tra network và chạy được khi offline/demo.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILES = ["pdf.worker.min.mjs"];

export function copyPdfjsWorker({ targetDir = path.join(root, "public", "vendor", "pdfjs") } = {}) {
  const require = createRequire(path.join(root, "package.json"));
  const buildDir = path.join(path.dirname(require.resolve("pdfjs-dist/package.json")), "build");
  fs.mkdirSync(targetDir, { recursive: true });
  return FILES.map((file) => {
    const source = path.join(buildDir, file);
    if (!fs.existsSync(source)) throw new Error(`[pdfjs-worker] Missing ${source}; is pdfjs-dist installed?`);
    const dest = path.join(targetDir, file);
    fs.copyFileSync(source, dest);
    return dest;
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const written = copyPdfjsWorker();
    console.log(`[pdfjs-worker] Copied ${written.map((f) => path.basename(f)).join(", ")} to public/vendor/pdfjs`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
