import { describe, expect, it } from "vitest";
import { AUTO_PLAY_STAGES, getAutoPlayStage } from "./stages";
import {
  AUTO_PLAY_COPY,
  formatStageCounter,
  getPauseReasonMessage,
  pickAutoPlayText,
} from "./i18n";

describe("AUTO_PLAY_STAGES closed-loop scenario", () => {
  it("defines the exact 6-stage B2B closed loop in order", () => {
    expect(AUTO_PLAY_STAGES).toHaveLength(6);
    expect(AUTO_PLAY_STAGES.map((s) => s.id)).toEqual([
      "overview",
      "activity-data",
      "products",
      "suppliers",
      "mitigation-operations",
      "report-builder",
    ]);
    expect(AUTO_PLAY_STAGES.map((s) => s.route)).toEqual([
      "/demo/overview",
      "/demo/activity-data",
      "/demo/products",
      "/demo/suppliers",
      "/demo/mitigation-operations",
      "/demo/report-builder",
    ]);
    AUTO_PLAY_STAGES.forEach((stage, idx) => {
      expect(stage.index).toBe(idx);
      expect(getAutoPlayStage(idx)).toBe(stage);
      expect(stage.title.vi.trim().length).toBeGreaterThan(0);
      expect(stage.title.en.trim().length).toBeGreaterThan(0);
      expect(stage.summary.vi.trim().length).toBeGreaterThan(0);
      expect(stage.summary.en.trim().length).toBeGreaterThan(0);
      expect(stage.actions.length).toBeGreaterThan(0);
    });
  });

  it("ensures every action has bilingual captions, unique id, and safe non-destructive selectors", () => {
    const seenIds = new Set<string>();
    for (const stage of AUTO_PLAY_STAGES) {
      for (const action of stage.actions) {
        expect(seenIds.has(action.id)).toBe(false);
        seenIds.add(action.id);
        expect(action.label?.vi.trim().length).toBeGreaterThan(0);
        expect(action.label?.en.trim().length).toBeGreaterThan(0);
        expect(action.caption.vi.trim().length).toBeGreaterThan(0);
        expect(action.caption.en.trim().length).toBeGreaterThan(0);
        // Keep narration concise and scannable while watching the demo
        expect(action.caption.vi.length).toBeLessThanOrEqual(130);
        expect(action.caption.en.length).toBeLessThanOrEqual(130);
        expect(action.durationMs).toBeGreaterThan(0);

        // Must never target destructive delete or mailto actions
        for (const selector of action.selectors ?? []) {
          expect(selector.toLowerCase()).not.toContain("mailto:");
          expect(selector.toLowerCase()).not.toContain("delete");
        }
      }
    }
  });

  it("scopes Stage 3 product filter chip selectors under main (never bare aria-pressed)", () => {
    const stage3 = AUTO_PLAY_STAGES[2];
    expect(stage3.id).toBe("products");

    const filterActions = stage3.actions.filter(
      (a) =>
        a.id === "products-click-filter-chip" ||
        a.id === "products-restore-filter-chip"
    );
    expect(filterActions).toHaveLength(2);

    for (const action of filterActions) {
      expect(action.selectors && action.selectors.length).toBeGreaterThan(0);
      for (const selector of action.selectors ?? []) {
        expect(selector.startsWith("main ")).toBe(true);
        expect(selector).not.toMatch(/^button\[aria-pressed\]/);
      }
    }
  });

  it("includes live What-If slider drags in Stage 5 and PDF/Excel preview in Stage 6", () => {
    const stage5 = AUTO_PLAY_STAGES[4];
    const dragActions = stage5.actions.filter((a) => a.type === "drag-slider");
    expect(dragActions).toHaveLength(2);
    expect(dragActions[0].selectors).toContain("#whatif-solarElectricitySharePct");
    expect(dragActions[0].sliderFrom).toBe(30);
    expect(dragActions[0].sliderTo).toBe(75);
    expect(dragActions[1].selectors).toContain("#whatif-recycledFiberSharePct");
    expect(dragActions[1].sliderFrom).toBe(25);
    expect(dragActions[1].sliderTo).toBe(65);

    const stage6 = AUTO_PLAY_STAGES[5];
    const selectors = stage6.actions.flatMap((a) => a.selectors ?? []);
    expect(selectors).toContain('[data-demo-target="report-create-btn"]');
    expect(selectors).toContain('[data-demo-target="report-scan-steps"]');
    expect(selectors).toContain('[data-demo-target="report-preview-dialog"]');
    expect(selectors).toContain('[data-demo-target="report-tab-pdf"]');
    expect(selectors).toContain('[data-demo-target="report-tab-xlsx"]');
  });

  it("formats bilingual copy, stage counters, and pause reasons accurately", () => {
    expect(pickAutoPlayText(AUTO_PLAY_COPY.triggerButton, "vi")).toBe("Xem trình diễn tự động");
    expect(pickAutoPlayText(AUTO_PLAY_COPY.triggerButton, "en")).toBe("Auto-Play Demo");
    expect(formatStageCounter(0, 6, "vi")).toBe("Chặng 1/6");
    expect(formatStageCounter(5, 6, "en")).toBe("Stage 6/6");
    expect(getPauseReasonMessage("user_click", "en")).toContain("Paused");
    expect(getPauseReasonMessage("escape", "vi")).toContain("Esc");
    expect(getPauseReasonMessage(null, "vi")).toBeNull();
  });
});
