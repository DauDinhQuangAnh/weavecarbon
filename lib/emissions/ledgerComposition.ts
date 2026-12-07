/**
 * Cơ cấu phát thải dùng chung cho thẻ KPI và bảng hoạt động trên /emissions.
 *
 * - Mẫu số tỷ trọng = tổng các dòng hoạt động được tính: Scope 1, Scope 2 theo vị trí (location-based) và Scope 3.
 *   Dòng Scope 2 theo thị trường (market-based) là cách tính khác cho cùng lượng điện nên không vào mẫu số.
 *   → tỷ trọng các dòng luôn cộng đúng 100%.
 * - Scope 3: dùng tổng của bản kiểm kê khi đã khai; nếu bản kiểm kê khai "Không gồm Scope 3" (tổng rỗng) nhưng vẫn có
 *   dòng Scope 3 > 0 thì lấy tổng các dòng đó và đánh dấu `scope3OutsideClaim` — không bao giờ cộng vào Scope 1 + 2.
 */

export interface LedgerTotals {
  scope1KgCo2e?: number | null;
  scope2LocationBasedKgCo2e?: number | null;
  scope2MarketBasedKgCo2e?: number | null;
  scope3KgCo2e?: number | null;
}

export interface LedgerRow {
  scope?: string;
  accountingMethod?: string;
  calculatedCo2eKg?: unknown;
}

export interface LedgerComposition {
  scope1Kg: number;
  scope2LocationKg: number;
  scope3Kg: number | null;
  /** Có dòng Scope 3 nhưng bản kiểm kê khai không gồm Scope 3. */
  scope3OutsideClaim: boolean;
  scope1And2LocationKg: number;
  /** Mẫu số tỷ trọng: tổng các dòng được tính. */
  ledgerTotalKg: number;
  scope1Share: number;
  scope2LocationShare: number;
  scope3Share: number;
  /** Tỷ trọng (%) của một dòng; null với dòng Scope 2 theo thị trường hoặc dòng không có số. */
  shareOf: (row: LedgerRow) => number | null;
}

const kgOf = (row: LedgerRow): number | null =>
  typeof row.calculatedCo2eKg === "number" && Number.isFinite(row.calculatedCo2eKg) ? row.calculatedCo2eKg : null;

export const isMarketBasedScope2 = (row: LedgerRow) => row.scope === "scope2" && row.accountingMethod === "market_based";

const counted = (row: LedgerRow) => (row.scope === "scope1" || row.scope === "scope2" || row.scope === "scope3") && !isMarketBasedScope2(row);

export function ledgerComposition(totals: LedgerTotals | null | undefined, rows: readonly LedgerRow[] | null | undefined): LedgerComposition {
  const list = rows ?? [];
  const sum = (pred: (r: LedgerRow) => boolean) => list.filter(pred).reduce((acc, r) => acc + (kgOf(r) ?? 0), 0);
  const scope3Rows = sum((r) => r.scope === "scope3");
  const declared = totals?.scope3KgCo2e;
  const scope3Kg = declared != null && Number.isFinite(declared) ? declared : scope3Rows > 0 ? scope3Rows : null;
  const scope3OutsideClaim = (declared == null || !Number.isFinite(declared)) && scope3Rows > 0;
  const scope1Kg = totals?.scope1KgCo2e ?? sum((r) => r.scope === "scope1");
  const scope2LocationKg = totals?.scope2LocationBasedKgCo2e ?? sum((r) => r.scope === "scope2" && !isMarketBasedScope2(r));
  const ledgerTotalKg = sum(counted);
  const pct = (kg: number | null) => (ledgerTotalKg > 0 && kg != null ? (kg / ledgerTotalKg) * 100 : 0);
  return {
    scope1Kg,
    scope2LocationKg,
    scope3Kg,
    scope3OutsideClaim,
    scope1And2LocationKg: scope1Kg + scope2LocationKg,
    ledgerTotalKg,
    scope1Share: pct(sum((r) => r.scope === "scope1")),
    scope2LocationShare: pct(sum((r) => r.scope === "scope2" && !isMarketBasedScope2(r))),
    scope3Share: pct(scope3Rows),
    shareOf: (row) => {
      if (!counted(row) || ledgerTotalKg <= 0) return null;
      const kg = kgOf(row);
      return kg == null ? null : (kg / ledgerTotalKg) * 100;
    },
  };
}
