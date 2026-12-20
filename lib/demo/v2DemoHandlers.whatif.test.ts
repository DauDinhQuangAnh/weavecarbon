import { describe, expect, it } from "vitest";
import {
  computeDemoWhatIfSimulation,
  handleB2BDemoV2Endpoint,
} from "./v2DemoHandlers";
import type { DemoDataset } from "./schema";
import type { OcrIntakeDraft, WhatIfSimulationResult } from "@/lib/waveCApi";

function createMockDataset(): DemoDataset {
  return {
    uiState: {},
    products: [],
  } as unknown as DemoDataset;
}

describe("v2DemoHandlers offline What-If & OCR Intake", () => {
  it("computes deterministic What-If simulation and meaningfully reduces emissions as levers increase", () => {
    const initial = computeDemoWhatIfSimulation({
      solarElectricitySharePct: 30,
      recycledFiberSharePct: 25,
      seaRailShiftPct: 20,
      biomassBoilerShiftPct: 15,
    });

    const upgraded = computeDemoWhatIfSimulation({
      solarElectricitySharePct: 75,
      recycledFiberSharePct: 65,
      seaRailShiftPct: 20,
      biomassBoilerShiftPct: 15,
    });

    expect(initial.isHypothetical).toBe(true);
    expect(upgraded.projected.totalTco2e).toBeLessThan(initial.projected.totalTco2e);
    expect(upgraded.projected.reductionPct).toBeGreaterThan(initial.projected.reductionPct);
    expect(upgraded.projected.pcfKgPerUnit).toBeLessThan(initial.projected.pcfKgPerUnit);
    expect(upgraded.projected.breakdown.solarSavedTco2e).toBeGreaterThan(
      initial.projected.breakdown.solarSavedTco2e
    );
    expect(upgraded.projected.breakdown.recycledFiberSavedTco2e).toBeGreaterThan(
      initial.projected.breakdown.recycledFiberSavedTco2e
    );
    expect(initial.projected.quotaStatus).toBe("deficit");
    expect(upgraded.projected.quotaStatus).toBe("surplus");
    expect(initial.projected.targetAchieved).toBe(false);
    expect(upgraded.projected.targetAchieved).toBe(true);
  });

  it("handles POST what-if, save, list, and save-as-scenario endpoints offline", async () => {
    const dataset = createMockDataset();
    const getDemoDataset = () => dataset;
    const mutateDemoResult = async <T,>(mutator: (draft: DemoDataset) => T | Promise<T>) =>
      mutator(dataset);

    const simRes = await handleB2BDemoV2Endpoint({
      method: "POST",
      pathname: "/ai-reports/workspace/simulations/what-if",
      body: {
        name: "Kịch bản 2027",
        save: true,
        levers: {
          solarElectricitySharePct: 75,
          recycledFiberSharePct: 65,
          seaRailShiftPct: 20,
          biomassBoilerShiftPct: 15,
        },
      },
      getDemoDataset,
      mutateDemoResult,
    });

    expect(simRes?.handled).toBe(true);
    const sim = simRes?.value as WhatIfSimulationResult;
    expect(sim.saved?.id).toBeTruthy();
    expect(sim.projected.quotaStatus).toBe("surplus");

    const listRes = await handleB2BDemoV2Endpoint({
      method: "GET",
      pathname: "/ai-reports/workspace/simulations",
      body: undefined,
      getDemoDataset,
      mutateDemoResult,
    });
    expect(listRes?.handled).toBe(true);
    expect(Array.isArray(listRes?.value)).toBe(true);
    expect((listRes?.value as unknown[]).length).toBe(1);

    const promoteRes = await handleB2BDemoV2Endpoint({
      method: "POST",
      pathname: `/ai-reports/workspace/simulations/${sim.saved!.id}/save-as-scenario`,
      body: undefined,
      getDemoDataset,
      mutateDemoResult,
    });
    expect(promoteRes?.handled).toBe(true);
    expect((promoteRes?.value as { scenarioReference: string }).scenarioReference).toMatch(
      /^KB-DEMO-/
    );
  });

  it("handles offline OCR document intake list, extract, confirm-promote, and discard", async () => {
    const dataset = createMockDataset();
    const getDemoDataset = () => dataset;
    const mutateDemoResult = async <T,>(mutator: (draft: DemoDataset) => T | Promise<T>) =>
      mutator(dataset);

    const initialList = await handleB2BDemoV2Endpoint({
      method: "GET",
      pathname: "/ai-reports/workspace/intake",
      body: undefined,
      getDemoDataset,
      mutateDemoResult,
    });
    expect(initialList?.handled).toBe(true);
    expect((initialList?.value as OcrIntakeDraft[]).length).toBeGreaterThanOrEqual(1);

    const extractRes = await handleB2BDemoV2Endpoint({
      method: "POST",
      pathname: "/ai-reports/workspace/intake/extract",
      body: {
        documentType: "electricity_invoice",
        filename: "hoa_don_evn_11_2026.txt",
        rawText:
          "Hóa đơn tiền điện EVNSPC · Số hóa đơn: EVN-2026-1109 · Ngày lập: 01/11/2026 · Điện năng tiêu thụ: 38.500 kWh",
      },
      getDemoDataset,
      mutateDemoResult,
    });
    expect(extractRes?.handled).toBe(true);
    const draft = extractRes?.value as OcrIntakeDraft;
    expect(draft.status).toBe("pending_review");
    expect(draft.extractedFields.billingMonth).toBe("2026-11");
    expect(draft.extractedFields.quantity).toBe(38500);
    expect(draft.extractedFields.unit).toBe("kWh");
    expect(draft.confidenceScore).toBeGreaterThanOrEqual(0.95);

    const confirmRes = await handleB2BDemoV2Endpoint({
      method: "POST",
      pathname: `/ai-reports/workspace/intake/${draft.id}/confirm-promote`,
      body: {
        reviewedByName: "Nguyễn Văn A",
        fields: { quantity: 38500 },
      },
      getDemoDataset,
      mutateDemoResult,
    });
    expect(confirmRes?.handled).toBe(true);
    const promoted = confirmRes?.value as OcrIntakeDraft;
    expect(promoted.status).toBe("promoted");
    expect(promoted.promotedTargetTable).toBe("electricity_invoices");
    expect(promoted.reviewedByName).toBe("Nguyễn Văn A");
  });
});
