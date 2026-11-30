export interface CadenceSourceRow {
  scope?: string;
  billingPeriod?: unknown;
  calculatedCo2eKg?: unknown;
}

export interface CadencePoint {
  month: string;
  scope1: number;
  scope2: number;
  scope3: number;
  total: number;
  cumulative: number;
}

export interface MonthlyCadence {
  points: CadencePoint[];
  /** tCO2e of activity rows that carry no billing month (not spread across months). */
  undatedTons: number;
}

const MONTH_RE = /^(\d{4})-(\d{2})$/;
const round = (value: number) => Number(value.toFixed(3));

const monthKeysBetween = (start: string, end: string): string[] => {
  const from = /^(\d{4})-(\d{2})/.exec(start || "");
  const to = /^(\d{4})-(\d{2})/.exec(end || "");
  if (!from || !to) return [];
  let year = Number(from[1]);
  let month = Number(from[2]);
  const endKey = Number(to[1]) * 12 + Number(to[2]);
  const keys: string[] = [];
  while (year * 12 + month <= endKey && keys.length < 60) {
    keys.push(`${year}-${String(month).padStart(2, "0")}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return keys;
};

/**
 * Monthly emissions from the inventory's own activity rows (by billing month).
 * Rows without a billing month are reported separately instead of being
 * spread over months with an assumed seasonal profile.
 */
export function buildMonthlyCadence(
rows: CadenceSourceRow[],
periodStart: string,
periodEnd: string)
: MonthlyCadence {
  const keys = monthKeysBetween(periodStart, periodEnd);
  const byMonth = new Map(keys.map((key) => [key, { scope1: 0, scope2: 0, scope3: 0 }]));
  let undatedKg = 0;

  for (const row of rows) {
    const kg = Number(row.calculatedCo2eKg);
    if (!Number.isFinite(kg)) continue;
    const period = typeof row.billingPeriod === "string" ? row.billingPeriod.trim() : "";
    const bucket = MONTH_RE.test(period) ? byMonth.get(period) : undefined;
    if (!bucket) {
      undatedKg += kg;
      continue;
    }
    if (row.scope === "scope1") bucket.scope1 += kg;else
    if (row.scope === "scope2") bucket.scope2 += kg;else
    if (row.scope === "scope3") bucket.scope3 += kg;else
    undatedKg += kg;
  }

  let cumulative = 0;
  const points = keys.map((key) => {
    const value = byMonth.get(key)!;
    const scope1 = round(value.scope1 / 1000);
    const scope2 = round(value.scope2 / 1000);
    const scope3 = round(value.scope3 / 1000);
    const total = round(scope1 + scope2 + scope3);
    cumulative = round(cumulative + total);
    const [year, month] = key.split("-");
    return { month: `T${Number(month)}/${year}`, scope1, scope2, scope3, total, cumulative };
  });

  return { points, undatedTons: round(undatedKg / 1000) };
}
