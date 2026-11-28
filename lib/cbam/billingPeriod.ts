/**
 * Xác định một kỳ hóa đơn ("2026-09", "2026-09-15", "2026-Q3", "Q3/2026", "09/2026")
 * có thuộc quý báo cáo đã chọn hay không. Kỳ không đọc được trả về null.
 */
export function billingPeriodQuarter(value: string | null | undefined): { year: number; quarter: number } | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  let match = text.match(/^(\d{4})\s*[-/ ]?\s*Q([1-4])$/i);
  if (match) return { year: Number(match[1]), quarter: Number(match[2]) };
  match = text.match(/^Q([1-4])\s*[-/ ]\s*(\d{4})$/i);
  if (match) return { year: Number(match[2]), quarter: Number(match[1]) };
  match = text.match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?/);
  if (match) {
    const month = Number(match[2]);
    if (month >= 1 && month <= 12) return { year: Number(match[1]), quarter: Math.floor((month - 1) / 3) + 1 };
  }
  match = text.match(/^(\d{1,2})\/(\d{4})$/);
  if (match) {
    const month = Number(match[1]);
    if (month >= 1 && month <= 12) return { year: Number(match[2]), quarter: Math.floor((month - 1) / 3) + 1 };
  }
  return null;
}

export function isBillingPeriodInQuarter(value: string | null | undefined, year: number, quarter: number): boolean {
  const parsed = billingPeriodQuarter(value);
  return parsed !== null && parsed.year === year && parsed.quarter === quarter;
}
