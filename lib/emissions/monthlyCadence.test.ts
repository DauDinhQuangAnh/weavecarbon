import { describe, expect, it } from "vitest";
import { buildMonthlyCadence } from "./monthlyCadence";

describe("buildMonthlyCadence", () => {
  it("puts each activity row in its billing month only", () => {
    const result = buildMonthlyCadence(
      [
      { scope: "scope2", billingPeriod: "2026-09", calculatedCo2eKg: 51480 },
      { scope: "scope1", billingPeriod: "2026-09", calculatedCo2eKg: 5376 },
      { scope: "scope2", billingPeriod: "2026-10", calculatedCo2eKg: 1000 }],
      "2026-01-01",
      "2026-12-31"
    );
    expect(result.points).toHaveLength(12);
    expect(result.points[0]).toMatchObject({ month: "T1/2026", total: 0 });
    expect(result.points[8]).toMatchObject({ month: "T9/2026", scope1: 5.376, scope2: 51.48, total: 56.856 });
    expect(result.points[9]).toMatchObject({ month: "T10/2026", scope2: 1, cumulative: 57.856 });
    expect(result.undatedTons).toBe(0);
  });

  it("keeps rows without a billing month out of the monthly series", () => {
    const result = buildMonthlyCadence(
      [{ scope: "scope1", calculatedCo2eKg: 2000 }, { scope: "scope2", billingPeriod: "2025-12", calculatedCo2eKg: 500 }],
      "2026-01-01",
      "2026-03-31"
    );
    expect(result.points.map((p) => p.total)).toEqual([0, 0, 0]);
    expect(result.undatedTons).toBe(2.5);
  });
});
