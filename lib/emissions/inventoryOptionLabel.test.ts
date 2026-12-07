import { describe, expect, it } from "vitest";
import { translateToEnglish } from "@/lib/i18n/autoTranslate";
import { inventoryOptionLabel, inventoryOptionTitle, inventoryPeriodLabel } from "./inventoryOptionLabel";

const row = (start: string, end: string) => ({ inventoryReference: "INV-2027-01", revision: 2, reportingPeriodStart: start, reportingPeriodEnd: end });

describe("nhãn ô chọn bản kiểm kê", () => {
  it("rút gọn kỳ báo cáo để vừa một dòng", () => {
    expect(inventoryPeriodLabel("2026-09-01", "2026-09-30")).toBe("09/2026");
    expect(inventoryPeriodLabel("2027-01-01", "2027-12-31")).toBe("01–12/2027");
    expect(inventoryPeriodLabel("2027-01-01", "2027-06-30")).toBe("01–06/2027");
    expect(inventoryPeriodLabel("2026-07-01", "2027-06-30")).toBe("07/2026–06/2027");
    expect(inventoryPeriodLabel("2027-01-15", "2027-01-20")).toBe("15/01/2027–20/01/2027");
  });

  it("nhãn ngắn không còn mũi tên và ngày ISO dài; title giữ đủ thông tin", () => {
    const label = inventoryOptionLabel(row("2027-01-01", "2027-12-31"));
    expect(label).toBe("INV-2027-01 · v2 · 01–12/2027");
    expect(label).not.toMatch(/→/);
    expect(label.length).toBeLessThanOrEqual(32);
    expect(inventoryOptionTitle(row("2027-01-01", "2027-12-31"))).toBe("INV-2027-01 · v2 · 01/01/2027 – 31/12/2027");
  });

  it("dữ liệu ngày lạ thì hiện nguyên văn, không lỗi", () => {
    expect(inventoryPeriodLabel("", "")).toBe("—");
    expect(inventoryPeriodLabel("2027-13-99", "x")).toBe("2027-13-99 – x");
  });

  it("nhãn không chứa chữ tiếng Việt nên giống nhau ở VI và EN", () => {
    expect(translateToEnglish("INV-2027-01 · v2 · 01–12/2027")).toBe("INV-2027-01 · v2 · 01–12/2027");
  });
});
