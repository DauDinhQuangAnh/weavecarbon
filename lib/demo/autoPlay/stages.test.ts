import { describe, expect, it } from "vitest";
import { ALL_MENU_PATHS } from "@/lib/dashboard/navigation";
import { AUTO_PLAY_STAGES, getAutoPlayStage } from "./stages";
import {
  AUTO_PLAY_COPY,
  formatStageCounter,
  getPauseReasonMessage,
  pickAutoPlayText,
} from "./i18n";

describe("AUTO_PLAY_STAGES full B2B platform scenario", () => {
  it("covers all 28 B2B pages (every sidebar menu route + report-builder) in order", () => {
    expect(AUTO_PLAY_STAGES).toHaveLength(28);

    const routes = AUTO_PLAY_STAGES.map((s) => s.route);
    for (const menuPath of ALL_MENU_PATHS) {
      expect(routes).toContain(`/demo${menuPath}`);
    }
    expect(routes).toContain("/demo/report-builder");
    expect(routes[0]).toBe("/demo/overview");
    expect(routes[routes.length - 1]).toBe("/demo/settings");

    // Ensure every route is unique and indices are contiguous
    expect(new Set(routes).size).toBe(AUTO_PLAY_STAGES.length);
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

  it("ensures every action has concise bilingual labels + captions, unique id, and safe selectors", () => {
    const seenIds = new Set<string>();
    for (const stage of AUTO_PLAY_STAGES) {
      for (const action of stage.actions) {
        expect(seenIds.has(action.id)).toBe(false);
        seenIds.add(action.id);
        expect(action.label?.vi.trim().length).toBeGreaterThan(0);
        expect(action.label?.en.trim().length).toBeGreaterThan(0);
        expect(action.caption.vi.trim().length).toBeGreaterThan(0);
        expect(action.caption.en.trim().length).toBeGreaterThan(0);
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

  it("scopes Products filter chip selectors under main (never bare aria-pressed)", () => {
    const productsStage = AUTO_PLAY_STAGES.find((s) => s.id === "products");
    expect(productsStage).toBeDefined();

    const filterActions = (productsStage?.actions ?? []).filter(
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

  it("preserves deep interactive flows for AI Intake, ESG, What-If sliders, and AI Report Builder", () => {
    const activityStage = AUTO_PLAY_STAGES.find((s) => s.id === "activity-data");
    const activitySelectors = (activityStage?.actions ?? []).flatMap((a) => a.selectors ?? []);
    expect(activitySelectors).toContain('[data-demo-target="activity-tab-ai-intake"]');
    expect(activitySelectors).toContain('[data-demo-target="activity-ocr-extract-btn"]');

    const mitigationStage = AUTO_PLAY_STAGES.find((s) => s.id === "mitigation-operations");
    const dragActions = (mitigationStage?.actions ?? []).filter((a) => a.type === "drag-slider");
    expect(dragActions).toHaveLength(2);
    expect(dragActions[0].selectors).toContain("#whatif-solarElectricitySharePct");
    expect(dragActions[0].sliderFrom).toBe(30);
    expect(dragActions[0].sliderTo).toBe(75);
    expect(dragActions[1].selectors).toContain("#whatif-recycledFiberSharePct");
    expect(dragActions[1].sliderFrom).toBe(25);
    expect(dragActions[1].sliderTo).toBe(65);

    const reportStage = AUTO_PLAY_STAGES.find((s) => s.id === "report-builder");
    const reportSelectors = (reportStage?.actions ?? []).flatMap((a) => a.selectors ?? []);
    expect(reportSelectors).toContain('[data-demo-target="report-create-btn"]');
    expect(reportSelectors).toContain('[data-demo-target="report-scan-steps"]');
    expect(reportSelectors).toContain('[data-demo-target="report-preview-dialog"]');
    expect(reportSelectors).toContain('[data-demo-target="report-tab-pdf"]');
    expect(reportSelectors).toContain('[data-demo-target="report-tab-xlsx"]');
  });

  it("formats bilingual copy, stage counters, and pause reasons accurately", () => {
    expect(pickAutoPlayText(AUTO_PLAY_COPY.triggerButton, "vi")).toBe("Xem trình diễn tự động");
    expect(pickAutoPlayText(AUTO_PLAY_COPY.triggerButton, "en")).toBe("Auto-Play Demo");
    expect(formatStageCounter(0, 28, "vi")).toBe("Chặng 1/28");
    expect(formatStageCounter(27, 28, "en")).toBe("Stage 28/28");
    expect(getPauseReasonMessage("user_click", "en")).toContain("Paused");
    expect(getPauseReasonMessage("escape", "vi")).toContain("Esc");
    expect(getPauseReasonMessage(null, "vi")).toBeNull();
  });
});
