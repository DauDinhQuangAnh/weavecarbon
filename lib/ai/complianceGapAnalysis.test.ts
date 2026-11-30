import { describe, expect, it } from "vitest";
import { runMultiFrameworkGapAnalysis } from "./carbonDataAiService";

const status = (fw: Parameters<typeof runMultiFrameworkGapAnalysis>[0], id: string) =>
runMultiFrameworkGapAnalysis(fw).checklist.find((item) => item.id === id)?.status;

describe("runMultiFrameworkGapAnalysis (VN MRV)", () => {
  const base = { framework: "VN_MRV" as const, facilityCount: 1, activitiesCount: 4, verifiedEvidenceCount: 2 };

  it("does not pass the measurement plan or Mau 06 from activity/evidence counts alone", () => {
    expect(status(base, "vnmrv-2")).toBe("warning");
    expect(status(base, "vnmrv-3")).toBe("warning");
    expect(status(base, "vnmrv-4")).toBe("warning");
  });

  it("passes them only when a plan and a blocker-free filing exist", () => {
    const ready = { ...base, measurementPlanCount: 1, readyFilingCount: 1 };
    expect(status(ready, "vnmrv-2")).toBe("pass");
    expect(status(ready, "vnmrv-4")).toBe("pass");
  });

  it("needs an approved inventory for ISO gas coverage", () => {
    const iso = { framework: "ISO_14064" as const, facilityCount: 1, activitiesCount: 4 };
    expect(status(iso, "iso-2")).toBe("warning");
    expect(status({ ...iso, approvedInventoryCount: 1 }, "iso-2")).toBe("pass");
  });
});
