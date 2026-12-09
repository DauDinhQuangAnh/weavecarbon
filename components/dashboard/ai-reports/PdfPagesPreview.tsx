"use client";

import React, { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

/** Worker pdf.js tự host (scripts/copy-pdfjs-worker.mjs chép vào public/ ở predev/prebuild). */
export const PDFJS_WORKER_SRC = "/vendor/pdfjs/pdf.worker.min.mjs";

interface Props {
  blob: Blob;
  onError: (message: string) => void;
}

function PdfPage({ doc, pageNumber, onVisible }: { doc: PDFDocumentProxy; pageNumber: number; onVisible: (n: number) => void }) {
  const holder = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [shown, setShown] = useState(typeof IntersectionObserver === "undefined");

  // Chỉ vẽ trang khi sắp cuộn tới; trang đang ở giữa khung cập nhật "Trang x/y".
  useEffect(() => {
    const el = holder.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setShown(true);
        if (entry.intersectionRatio >= 0.5) onVisible(pageNumber);
      }
    }, { rootMargin: "600px 0px", threshold: [0, 0.5] });
    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNumber, onVisible]);

  useEffect(() => {
    if (!shown) return;
    let cancelled = false;
    void (async () => {
      const page = await doc.getPage(pageNumber);
      if (cancelled || !canvas.current || !holder.current) return;
      const width = holder.current.clientWidth || 794;
      const base = page.getViewport({ scale: 1 });
      const ratio = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      const viewport = page.getViewport({ scale: (width / base.width) * ratio });
      canvas.current.width = viewport.width;
      canvas.current.height = viewport.height;
      await page.render({ canvas: canvas.current, viewport }).promise;
    })().catch(() => undefined);
    return () => { cancelled = true; };
  }, [doc, pageNumber, shown]);

  return (
    <div ref={holder} className="mx-auto w-full max-w-[794px] overflow-hidden rounded-sm bg-white shadow-md" style={{ aspectRatio: "595 / 842" }}>
      <canvas ref={canvas} className="h-full w-full" aria-label={`Trang ${pageNumber}`} />
    </div>
  );
}

/** Xem trước PDF từng trang bằng pdf.js (nạp động, chỉ khi mở màn xem trước). */
export default function PdfPagesPreview({ blob, onError }: Props) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [current, setCurrent] = useState(1);

  useEffect(() => {
    let cancelled = false;
    let task: { destroy: () => Promise<void> } | null = null;
    void (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_SRC;
      const loading = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) });
      task = loading;
      const loaded = await loading.promise;
      if (!cancelled) setDoc(loaded);
    })().catch(() => { if (!cancelled) onError("Không đọc được tệp PDF để xem trước. Bạn vẫn tải được tệp."); });
    return () => {
      cancelled = true;
      if (task) void task.destroy();
    };
  }, [blob, onError]);

  if (!doc) return <p className="py-10 text-center text-sm text-muted-foreground">Đang dựng trang PDF…</p>;
  return (
    <div className="space-y-4">
      <p className="sticky top-0 z-10 mx-auto w-fit rounded-full bg-foreground/75 px-3 py-1 text-xs font-medium text-background">
        Trang {current}/{doc.numPages}
      </p>
      {Array.from({ length: doc.numPages }, (_, i) => (
        <PdfPage key={i + 1} doc={doc} pageNumber={i + 1} onVisible={setCurrent} />
      ))}
    </div>
  );
}
