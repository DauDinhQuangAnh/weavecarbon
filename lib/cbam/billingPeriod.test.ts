import { describe, expect, it } from "vitest";
import { billingPeriodQuarter, isBillingPeriodInQuarter } from "./billingPeriod";

describe("billing period → quarter", () => {
  it("reads month and quarter formats", () => {
    expect(billingPeriodQuarter("2026-09")).toEqual({ year: 2026, quarter: 3 });
    expect(billingPeriodQuarter("2026-10-05")).toEqual({ year: 2026, quarter: 4 });
    expect(billingPeriodQuarter("2024-Q2")).toEqual({ year: 2024, quarter: 2 });
    expect(billingPeriodQuarter("Q1/2025")).toEqual({ year: 2025, quarter: 1 });
    expect(billingPeriodQuarter("12/2026")).toEqual({ year: 2026, quarter: 4 });
    expect(billingPeriodQuarter("tháng chín")).toBeNull();
  });

  it("keeps a September invoice out of the Q4 report", () => {
    expect(isBillingPeriodInQuarter("2026-09", 2026, 4)).toBe(false);
    expect(isBillingPeriodInQuarter("2026-09", 2026, 3)).toBe(true);
    expect(isBillingPeriodInQuarter(null, 2026, 3)).toBe(false);
  });
});
