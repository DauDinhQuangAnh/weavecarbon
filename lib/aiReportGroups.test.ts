import { describe, expect, it } from "vitest";
import { AI_REPORT_GROUP_BY_CODE, aiReportGroupLabel } from "./aiReportGroups";

describe("nhóm nghiệp vụ báo cáo AI", () => {
  it("mỗi mã BC-01…BC-15 thuộc đúng một nhóm trong 6 nhóm", () => {
    const codes = Array.from({ length: 15 }, (_, i) => `BC-${String(i + 1).padStart(2, "0")}`);
    for (const code of codes) expect(AI_REPORT_GROUP_BY_CODE[code], code).toBeTruthy();
    expect(new Set(Object.values(AI_REPORT_GROUP_BY_CODE)).size).toBe(6);
    expect(aiReportGroupLabel("BC-99")).toBe("Báo cáo khác");
  });
});
