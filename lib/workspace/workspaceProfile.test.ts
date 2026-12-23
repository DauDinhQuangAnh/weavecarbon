// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PILOT_FLAGS,
  deriveDefaultWorkspaceProfile,
  isAiReportRecommendedForProfile,
  isMenuPathVisibleForProfile,
  normalizeWorkspaceProfile,
  readWorkspaceProfile,
  suggestWorkspaceModeForBusinessType,
  writeWorkspaceProfile,
  type WorkspaceProfile,
} from "./workspaceProfile";

const profileWith = (overrides: Partial<WorkspaceProfile> = {}): WorkspaceProfile => ({
  mode: "hybrid",
  industry: "general",
  pilots: { ...DEFAULT_PILOT_FLAGS },
  configured: true,
  ...overrides,
});

describe("workspaceProfile", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("suggests mode accurately from business type and target markets", () => {
    expect(suggestWorkspaceModeForBusinessType("shop_online", ["VN"])).toBe("product_export");
    expect(suggestWorkspaceModeForBusinessType("brand", ["EU"])).toBe("product_export");
    expect(suggestWorkspaceModeForBusinessType("factory", ["VN"])).toBe("industrial_mrv");
    expect(suggestWorkspaceModeForBusinessType("factory", [])).toBe("industrial_mrv");
    expect(suggestWorkspaceModeForBusinessType("factory", ["VN", "EU"])).toBe("hybrid");
    expect(suggestWorkspaceModeForBusinessType(null, null)).toBe("hybrid");
  });

  it("derives default profiles with all pilot flags off", () => {
    const derived = deriveDefaultWorkspaceProfile({ id: "c1", business_type: "factory", target_markets: ["VN"] });
    expect(derived.mode).toBe("industrial_mrv");
    expect(derived.configured).toBe(false);
    expect(derived.pilots).toEqual(DEFAULT_PILOT_FLAGS);
    expect(Object.values(derived.pilots).every((v) => v === false)).toBe(true);
  });

  it("persists and reads profiles cleanly per company and demo scope", () => {
    const saved = writeWorkspaceProfile(
      profileWith({ mode: "product_export", industry: "textile_apparel", pilots: { ...DEFAULT_PILOT_FLAGS, extendedExportDocs: true } }),
      "company-1",
      false
    );
    expect(saved.configured).toBe(true);
    const loaded = readWorkspaceProfile({ id: "company-1" }, false);
    expect(loaded).toEqual(saved);

    // Other companies and demo scope stay isolated
    expect(readWorkspaceProfile({ id: "company-2" }, false).mode).toBe("hybrid");
    expect(readWorkspaceProfile(null, true).mode).toBe("hybrid");
  });

  it("normalizes invalid values safely back to fallbacks", () => {
    const fallback = deriveDefaultWorkspaceProfile(null);
    const normalized = normalizeWorkspaceProfile(
      { mode: "unknown_mode", industry: "bad_industry", pilots: { weavenode: 1, climateRisk: 0 } },
      fallback
    );
    expect(normalized.mode).toBe("hybrid");
    expect(normalized.industry).toBe("general");
    expect(normalized.pilots.weavenode).toBe(true);
    expect(normalized.pilots.climateRisk).toBe(false);
    expect(normalized.pilots.industryPacks).toBe(false);
  });

  it("filters sidebar routes by workspace mode and pilot flags", () => {
    const modeA = profileWith({ mode: "product_export" });
    expect(isMenuPathVisibleForProfile("/products", modeA)).toBe(true);
    expect(isMenuPathVisibleForProfile("/logistics", modeA)).toBe(true);
    expect(isMenuPathVisibleForProfile("/export", modeA)).toBe(true);
    expect(isMenuPathVisibleForProfile("/facilities", modeA)).toBe(false);
    expect(isMenuPathVisibleForProfile("/emissions", modeA)).toBe(false);
    expect(isMenuPathVisibleForProfile("/vietnam-carbon", modeA)).toBe(false);

    const modeB = profileWith({ mode: "industrial_mrv" });
    expect(isMenuPathVisibleForProfile("/facilities", modeB)).toBe(true);
    expect(isMenuPathVisibleForProfile("/emissions", modeB)).toBe(true);
    expect(isMenuPathVisibleForProfile("/mitigation-operations", modeB)).toBe(true);
    expect(isMenuPathVisibleForProfile("/vietnam-carbon", modeB)).toBe(true);
    expect(isMenuPathVisibleForProfile("/products", modeB)).toBe(false);
    expect(isMenuPathVisibleForProfile("/logistics", modeB)).toBe(false);
    expect(isMenuPathVisibleForProfile("/export", modeB)).toBe(false);

    // Pilot routes hidden by default in all modes, shown only when toggled on
    const hybrid = profileWith({ mode: "hybrid" });
    expect(isMenuPathVisibleForProfile("/connected-data", hybrid)).toBe(false);
    expect(isMenuPathVisibleForProfile("/climate-risk", hybrid)).toBe(false);
    expect(isMenuPathVisibleForProfile("/industry-packs", hybrid)).toBe(false);

    const hybridWithPilots = profileWith({
      mode: "hybrid",
      pilots: { ...DEFAULT_PILOT_FLAGS, weavenode: true, climateRisk: true, industryPacks: true },
    });
    expect(isMenuPathVisibleForProfile("/connected-data", hybridWithPilots)).toBe(true);
    expect(isMenuPathVisibleForProfile("/climate-risk", hybridWithPilots)).toBe(true);
    expect(isMenuPathVisibleForProfile("/industry-packs", hybridWithPilots)).toBe(true);
  });

  it("filters AI report catalog recommendations by mode and pilot flags", () => {
    const modeA = profileWith({ mode: "product_export" });
    expect(isAiReportRecommendedForProfile("BC-01", modeA)).toBe(true);
    expect(isAiReportRecommendedForProfile("BC-04", modeA)).toBe(true);
    expect(isAiReportRecommendedForProfile("BC-14", modeA)).toBe(true);
    expect(isAiReportRecommendedForProfile("BC-02", modeA)).toBe(false);
    expect(isAiReportRecommendedForProfile("BC-08", modeA)).toBe(false);
    expect(isAiReportRecommendedForProfile("BC-12", modeA)).toBe(false);
    expect(isAiReportRecommendedForProfile("BC-15", modeA)).toBe(false);

    const modeB = profileWith({ mode: "industrial_mrv" });
    expect(isAiReportRecommendedForProfile("BC-02", modeB)).toBe(true);
    expect(isAiReportRecommendedForProfile("BC-03", modeB)).toBe(true);
    expect(isAiReportRecommendedForProfile("BC-07", modeB)).toBe(true);
    expect(isAiReportRecommendedForProfile("BC-08", modeB)).toBe(true);
    expect(isAiReportRecommendedForProfile("BC-04", modeB)).toBe(false);
    expect(isAiReportRecommendedForProfile("BC-06", modeB)).toBe(false);

    const modeBPilots = profileWith({
      mode: "industrial_mrv",
      pilots: { ...DEFAULT_PILOT_FLAGS, quotaAllowances: true, climateRisk: true, weavenode: true },
    });
    expect(isAiReportRecommendedForProfile("BC-06", modeBPilots)).toBe(true);
    expect(isAiReportRecommendedForProfile("BC-12", modeBPilots)).toBe(true);
    expect(isAiReportRecommendedForProfile("BC-15", modeBPilots)).toBe(true);
  });
});
