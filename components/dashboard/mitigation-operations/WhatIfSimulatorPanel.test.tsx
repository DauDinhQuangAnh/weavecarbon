// @vitest-environment jsdom

import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const simMock = vi.hoisted(() => ({
  runWhatIf: vi.fn(),
  list: vi.fn(),
  saveAsScenario: vi.fn(),
}));

vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ isRoot: true, canMutate: true }) }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ isDemoSession: false }) }));
vi.mock("@/lib/waveCApi", () => ({
  simulationsApi: simMock,
}));

vi.mock("@/lib/mitigationOperationsApi", () => ({
  mitigationOperationsApi: { initiatives: async () => [{ id: "i1", initiativeReference: "TEST", revision: 1, title: "Solar" }] },
}));
import WhatIfSimulatorPanel from "./WhatIfSimulatorPanel";

const MOCK_RES = {
  isHypothetical: true as const,
  disclaimer: "Mô phỏng giả định",
  levers: { solarElectricitySharePct: 30, recycledFiberSharePct: 25, seaRailShiftPct: 20, biomassBoilerShiftPct: 15 },
  baseline: {
    scope1FuelTco2e: 420,
    scope2ElectricityTco2e: 860,
    scope12Tco2e: 1280,
    materialsTco2e: 1450,
    transportTco2e: 270,
    totalTco2e: 3000,
    pcfKgPerUnit: 8.4,
    quotaDeltaTco2e: 130,
    mitigationTargetTco2e: 350,
  },
  projected: {
    scope1FuelTco2e: 369.6,
    scope2ElectricityTco2e: 627.8,
    scope12Tco2e: 997.4,
    materialsTco2e: 1286.88,
    transportTco2e: 229.5,
    totalTco2e: 2513.78,
    reductionTco2e: 486.23,
    reductionPct: 16.2,
    pcfKgPerUnit: 7.039,
    quotaDeltaTco2e: -152.6,
    quotaStatus: "surplus" as const,
    targetRemainingTco2e: 0,
    targetAchieved: true,
    breakdown: { solarSavedTco2e: 232.2, recycledFiberSavedTco2e: 163.13, seaRailSavedTco2e: 40.5, biomassSavedTco2e: 50.4 },
  },
  saved: { id: "sim-1", name: "Kịch bản giảm phát thải 2027", savedScenarioId: null, createdAt: "2026-12-10T00:00:00Z" },
};

describe("WhatIfSimulatorPanel (Wave D)", () => {
  beforeEach(() => {
    Object.values(simMock).forEach((fn) => fn.mockReset());
    simMock.runWhatIf.mockResolvedValue(MOCK_RES);
    simMock.saveAsScenario.mockResolvedValue({ scenarioReference: "KB-SIM-123456" });
  });
  afterEach(() => cleanup());

  it("renders hypothetical disclaimer, projects savings and saves as KB scenario", async () => {
    render(<WhatIfSimulatorPanel />);
    expect(await screen.findByText(/Mô phỏng giả định \(Hypothetical\)/)).toBeDefined();
    expect(await screen.findByText(/Dư hạn ngạch/)).toBeDefined();

    fireEvent.change(screen.getByLabelText("Sáng kiến giảm phát thải"), { target: { value: "i1" } });
    fireEvent.click(screen.getByRole("button", { name: /Lưu kịch bản \(KB\)/ }));
    await waitFor(() => expect(simMock.saveAsScenario).toHaveBeenCalledWith("sim-1", "i1"));
    expect(await screen.findByText("KB-SIM-123456")).toBeDefined();
  });
});
