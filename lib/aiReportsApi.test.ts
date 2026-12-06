import { afterEach, describe, expect, it } from "vitest";
import { setApiRequestAdapter, type ApiRequestAdapter, type ApiRequestAdapterRequest } from "@/lib/apiClient";
import { aiReportsApi, aiReportFileName, isTerminalAiReportStatus } from "@/lib/aiReportsApi";

function record(value: unknown = []) {
  const calls: Array<{ method: string; path: string; body: unknown }> = [];
  setApiRequestAdapter(((request: ApiRequestAdapterRequest) => {
    calls.push({ method: request.method, path: request.path, body: request.body });
    return { handled: true, value };
  }) as ApiRequestAdapter);
  return calls;
}

describe("aiReportsApi", () => {
  afterEach(() => setApiRequestAdapter(null));

  it("builds the REST paths of /api/ai-reports", async () => {
    const calls = record({ id: "r1" });
    await aiReportsApi.definitions();
    await aiReportsApi.list();
    await aiReportsApi.create({ code: "BC-01", params: { period: "2026-11" }, useSample: true });
    await aiReportsApi.get("r1");
    await aiReportsApi.reassess("r1");
    await aiReportsApi.review("r1", "Lê Văn C");
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      "GET /ai-reports/definitions",
      "GET /ai-reports",
      "POST /ai-reports",
      "GET /ai-reports/r1",
      "POST /ai-reports/r1/reassess",
      "POST /ai-reports/r1/review",
    ]);
    expect(calls[2].body).toEqual({ code: "BC-01", params: { period: "2026-11" }, useSample: true });
    expect(calls[5].body).toEqual({ name: "Lê Văn C" });
  });

  it("downloads a file as blob from the files endpoint", async () => {
    const calls = record(new Blob(["x"]));
    const blob = await aiReportsApi.download("r 1", "pdf");
    expect(blob).toBeInstanceOf(Blob);
    expect(calls[0].path).toBe("/ai-reports/r%201/files/pdf");
  });

  it("names files the same way as the server", () => {
    expect(aiReportFileName({ code: "BC-01", periodLabel: "Tháng 11/2026", useSample: true }, "xlsx")).toBe("BC-01_Thang-11-2026_DEMO.xlsx");
    expect(aiReportFileName({ code: "BC-09", periodLabel: "Tính đến 04/12/2026", useSample: false }, "pdf")).toBe("BC-09_Tinh-den-04-12-2026.pdf");
    expect(aiReportFileName({ code: "BC-05", periodLabel: "Lô LH-2026-118", useSample: true }, "xlsx")).toBe("BC-05_Lo-LH-2026-118_DEMO.xlsx");
    expect(aiReportFileName({ code: "BC-10", periodLabel: "Gói lần 2 · gửi buyer", useSample: true }, "pdf")).toBe("BC-10_Goi-lan-2-gui-buyer_DEMO.pdf");
  });

  it("knows terminal statuses", () => {
    expect(isTerminalAiReportStatus("assessing")).toBe(false);
    expect((["completed", "partial", "failed"] as const).every((s) => isTerminalAiReportStatus(s))).toBe(true);
  });
});
