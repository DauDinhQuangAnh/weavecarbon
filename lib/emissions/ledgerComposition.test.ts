import { describe, expect, it } from "vitest";
import { ledgerComposition } from "./ledgerComposition";

// Kịch bản trên live 07/12: kiểm kê khai "Không gồm Scope 3" nhưng có dòng Scope 3 4,84 tCO₂e;
// Scope 1 + 2 (theo vị trí) = 42,77 tCO₂e → trước đây tỷ trọng các dòng cộng ra 111,3%.
const rows = [
  { scope: "scope1", category: "stationary_combustion", calculatedCo2eKg: 12_770 },
  { scope: "scope2", category: "purchased_electricity", accountingMethod: "location_based", calculatedCo2eKg: 30_000 },
  { scope: "scope3", category: "purchased_goods_and_services", calculatedCo2eKg: 4_840 },
];
const totals = { scope1KgCo2e: 12_770, scope2LocationBasedKgCo2e: 30_000, scope2MarketBasedKgCo2e: null, scope3KgCo2e: null };

describe("ledgerComposition", () => {
  it("tỷ trọng các dòng cộng đúng 100% (không còn 111,3%)", () => {
    const c = ledgerComposition(totals, rows);
    expect(c.ledgerTotalKg).toBe(47_610);
    const sum = rows.reduce((acc, r) => acc + (c.shareOf(r) ?? 0), 0);
    expect(sum).toBeCloseTo(100, 6);
  });

  it("Scope 3 có dữ liệu thì thẻ KPI có số, kèm cờ ngoài phạm vi đã khai; không cộng vào Scope 1 + 2", () => {
    const c = ledgerComposition(totals, rows);
    expect(c.scope3Kg).toBe(4_840);
    expect(c.scope3OutsideClaim).toBe(true);
    expect(c.scope1And2LocationKg).toBe(42_770);
    expect(c.scope1Share + c.scope2LocationShare + c.scope3Share).toBeCloseTo(100, 6);
  });

  it("dùng tổng Scope 3 của bản kiểm kê khi đã khai; không có dòng Scope 3 thì để trống", () => {
    expect(ledgerComposition({ ...totals, scope3KgCo2e: 4_840 }, rows)).toMatchObject({ scope3Kg: 4_840, scope3OutsideClaim: false });
    expect(ledgerComposition(totals, rows.slice(0, 2))).toMatchObject({ scope3Kg: null, scope3OutsideClaim: false, ledgerTotalKg: 42_770 });
  });

  it("dòng Scope 2 theo thị trường không tính vào mẫu số (tránh đếm trùng lượng điện)", () => {
    const market = { scope: "scope2", category: "purchased_electricity", accountingMethod: "market_based", calculatedCo2eKg: 10_000 };
    const c = ledgerComposition({ ...totals, scope2MarketBasedKgCo2e: 10_000 }, [...rows, market]);
    expect(c.ledgerTotalKg).toBe(47_610);
    expect(c.shareOf(market)).toBeNull();
    expect(rows.reduce((acc, r) => acc + (c.shareOf(r) ?? 0), 0)).toBeCloseTo(100, 6);
  });
});
