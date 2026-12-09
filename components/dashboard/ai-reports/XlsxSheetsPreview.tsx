"use client";

import React, { useEffect, useState } from "react";
import { createWorkbook } from "@/lib/reports/excelRuntime";
import { cn } from "@/lib/utils";

/** Số dòng tối đa hiện cho mỗi sheet trong xem trước (tệp tải về vẫn đầy đủ). */
export const XLSX_PREVIEW_MAX_ROWS = 200;

interface SheetData {
  name: string;
  rows: string[][];
  total: number;
}

interface Props {
  blob: Blob;
  onError: (message: string) => void;
}

/** Xem trước tệp Excel: đọc đúng tệp sẽ tải về bằng exceljs, mỗi sheet một bảng. */
export default function XlsxSheetsPreview({ blob, onError }: Props) {
  const [sheets, setSheets] = useState<SheetData[] | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const wb = await createWorkbook();
      await wb.xlsx.load(await blob.arrayBuffer());
      const data = wb.worksheets.map((ws) => {
        const rows: string[][] = [];
        const last = Math.min(ws.rowCount, XLSX_PREVIEW_MAX_ROWS);
        for (let r = 1; r <= last; r += 1) {
          const row = ws.getRow(r);
          const cells: string[] = [];
          for (let c = 1; c <= row.cellCount; c += 1) cells.push(String(row.getCell(c).text ?? ""));
          rows.push(cells);
        }
        return { name: ws.name, rows, total: ws.rowCount };
      });
      if (!cancelled) setSheets(data);
    })().catch(() => { if (!cancelled) onError("Không đọc được tệp Excel để xem trước. Bạn vẫn tải được tệp."); });
    return () => { cancelled = true; };
  }, [blob, onError]);

  if (!sheets) return <p className="py-10 text-center text-sm text-muted-foreground">Đang đọc tệp Excel…</p>;
  const sheet = sheets[active];
  const width = Math.max(1, ...sheet.rows.map((r) => r.length));
  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Các sheet">
        {sheets.map((s, i) => (
          <button
            key={s.name}
            type="button"
            onClick={() => setActive(i)}
            aria-pressed={i === active}
            className={cn(
              "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
              i === active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted",
            )}
          >
            {s.name}
          </button>
        ))}
      </div>
      <div className="max-h-[60vh] overflow-auto rounded-lg border bg-background">
        <table className="w-full border-collapse text-xs">
          <tbody>
            {sheet.rows.map((cells, r) => (
              <tr key={r} className={r === 0 ? "sticky top-0 bg-muted font-semibold" : "odd:bg-muted/30"}>
                {Array.from({ length: width }, (_, c) => (
                  <td key={c} className="whitespace-pre-wrap border-b border-r px-2 py-1.5 align-top">{cells[c] ?? ""}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sheet.total > XLSX_PREVIEW_MAX_ROWS ? (
        <p className="text-xs text-muted-foreground">Đang hiện {XLSX_PREVIEW_MAX_ROWS}/{sheet.total} dòng; tệp tải về có đủ.</p>
      ) : null}
    </div>
  );
}
