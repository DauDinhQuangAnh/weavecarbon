/**
 * Nhãn ngắn cho ô chọn bản kiểm kê ở /emissions. Ô <select> gốc không xuống
 * dòng mà cắt chữ, nên kỳ báo cáo được rút gọn (09/2026, 01–12/2027, 07/2026–06/2027)
 * để luôn hiện đủ; nhãn đầy đủ nằm trong thuộc tính title.
 */

export interface InventoryOptionRow {
  inventoryReference: string;
  revision: number;
  reportingPeriodStart: string;
  reportingPeriodEnd: string;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

interface Ymd { y: number; m: number; d: number; raw: string }

const parse = (value: string): Ymd | null => {
  const match = ISO_DATE.exec(String(value || ""));
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { y, m, d, raw: value };
};

const pad = (n: number) => String(n).padStart(2, "0");
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const dmy = (v: Ymd) => `${pad(v.d)}/${pad(v.m)}/${v.y}`;

export function inventoryPeriodLabel(start: string, end: string): string {
  if (!start && !end) return "—";
  const a = parse(start);
  const b = parse(end);
  if (!a || !b) return `${start || "?"} – ${end || "?"}`;
  const wholeMonths = a.d === 1 && b.d === lastDay(b.y, b.m);
  if (!wholeMonths) return `${dmy(a)}–${dmy(b)}`;
  if (a.y === b.y && a.m === b.m) return `${pad(a.m)}/${a.y}`;
  if (a.y === b.y) return `${pad(a.m)}–${pad(b.m)}/${a.y}`;
  return `${pad(a.m)}/${a.y}–${pad(b.m)}/${b.y}`;
}

export const inventoryOptionLabel = (row: InventoryOptionRow) =>
  `${row.inventoryReference} · v${row.revision} · ${inventoryPeriodLabel(row.reportingPeriodStart, row.reportingPeriodEnd)}`;

export function inventoryOptionTitle(row: InventoryOptionRow): string {
  const a = parse(row.reportingPeriodStart);
  const b = parse(row.reportingPeriodEnd);
  const period = a && b ? `${dmy(a)} – ${dmy(b)}` : `${row.reportingPeriodStart} – ${row.reportingPeriodEnd}`;
  return `${row.inventoryReference} · v${row.revision} · ${period}`;
}
