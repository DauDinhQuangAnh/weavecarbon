import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/apiClient";
import type { DemoDataset } from "@/lib/demo/schema";
import { handleAiReportsDemo, AI_REPORTS_DEMO_ASSET_BASE } from "@/lib/demo/aiReportsDemo";

const DEFINITIONS = [
  { code: "BC-01", title: "Báo cáo carbon định kỳ", purpose: "p", version: "1.0.0", params: [], questions: [] },
  { code: "BC-09", title: "Chất lượng dữ liệu & khoảng trống", purpose: "p", version: "1.0.0", params: [], questions: [] },
];

const SAMPLES = {
  "BC-01": { title: "Báo cáo carbon định kỳ", periodLabel: "Tháng 11/2026", subjectLabel: "Toàn doanh nghiệp", params: { period: "2026-11" }, aiModel: "rules-v1" },
  "BC-09": { title: "Chất lượng dữ liệu & khoảng trống", periodLabel: "Tính đến 04/12/2026", subjectLabel: "Mục đích: Chung", params: { purpose: "general" }, aiModel: "rules-v1" },
};

function harness() {
  let dataset = { uiState: {} } as unknown as DemoDataset;
  const fetched: string[] = [];
  const deps = {
    fetchAsset: async (url: string) => {
      fetched.push(url);
      if (url.endsWith("definitions.json")) return new Blob([JSON.stringify(DEFINITIONS)], { type: "application/json" });
      if (url.endsWith("samples.json")) return new Blob([JSON.stringify(SAMPLES)], { type: "application/json" });
      return new Blob(["file"], { type: "application/octet-stream" });
    },
    now: () => new Date("2026-12-05T08:00:00Z"),
  };
  const call = (method: string, pathname: string, body?: unknown) =>
    handleAiReportsDemo(
      {
        method,
        pathname,
        body,
        getDemoDataset: () => dataset,
        mutateDemoResult: async (mutator) => {
          const draft = structuredClone(dataset);
          const result = await mutator(draft);
          dataset = draft;
          return result;
        },
      },
      deps
    );
  return { call, fetched };
}

describe("AI reports in demo mode", () => {
  it("ignores unrelated paths", async () => {
    expect(await harness().call("GET", "/reports")).toBeNull();
  });

  it("serves definitions from the static demo asset", async () => {
    const h = harness();
    const res = await h.call("GET", "/ai-reports/definitions");
    expect(res).toEqual({ handled: true, value: DEFINITIONS });
    expect(h.fetched[0]).toBe(`${AI_REPORTS_DEMO_ASSET_BASE}/definitions.json`);
  });

  it("creates a completed sample report that shows up in history", async () => {
    const h = harness();
    const created = (await h.call("POST", "/ai-reports", { code: "BC-01", params: { period: "2026-11" }, useSample: true }))!;
    const report = created.value as { id: string; status: string; hasPdf: boolean; periodLabel: string };
    expect(report.status).toBe("completed");
    expect(report.hasPdf).toBe(true);
    expect(report.periodLabel).toBe("Tháng 11/2026");
    expect((report as unknown as { params: unknown }).params).toEqual({ period: "2026-11" });
    const list = (await h.call("GET", "/ai-reports"))!.value as Array<{ id: string }>;
    expect(list[0].id).toBe(report.id);
  });

  it("downloads the pre-generated sample file with the right MIME type", async () => {
    const h = harness();
    const { id } = (await h.call("POST", "/ai-reports", { code: "BC-09", params: {}, useSample: true }))!.value as { id: string };
    const file = (await h.call("GET", `/ai-reports/${id}/files/xlsx`))!.value as Blob;
    expect(h.fetched.at(-1)).toBe(`${AI_REPORTS_DEMO_ASSET_BASE}/BC-09-mau.xlsx`);
    expect(file.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  });

  it("blocks real-data reports with a Vietnamese message", async () => {
    const h = harness();
    await expect(h.call("POST", "/ai-reports", { code: "BC-01", params: {}, useSample: false })).rejects.toSatisfy(
      (error: unknown) => error instanceof ApiError && error.status === 422 && /dữ liệu mẫu/.test(error.message)
    );
  });

  it("records the reviewer name", async () => {
    const h = harness();
    const { id } = (await h.call("POST", "/ai-reports", { code: "BC-01", params: {}, useSample: true }))!.value as { id: string };
    const reviewed = (await h.call("POST", `/ai-reports/${id}/review`, { name: "Trần Thị B" }))!.value as { reviewedBy: string };
    expect(reviewed.reviewedBy).toBe("Trần Thị B");
    await expect(h.call("POST", `/ai-reports/${id}/review`, { name: " " })).rejects.toBeInstanceOf(ApiError);
  });

  it("returns 404 for unknown report ids", async () => {
    await expect(harness().call("GET", "/ai-reports/nope")).rejects.toSatisfy(
      (error: unknown) => error instanceof ApiError && error.status === 404
    );
  });
});
