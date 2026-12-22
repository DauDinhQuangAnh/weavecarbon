// @vitest-environment jsdom

import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const intakeMock = vi.hoisted(() => ({
  list: vi.fn(),
  extract: vi.fn(),
  confirmPromote: vi.fn(),
  discard: vi.fn(),
}));
const importMock = vi.hoisted(() => ({
  downloadTemplate: vi.fn(),
  validate: vi.fn(),
  downloadErrorFile: vi.fn(),
  commit: vi.fn(),
  listJobs: vi.fn(),
}));

vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ isRoot: true, canMutate: true }) }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ isDemoSession: false }) }));
vi.mock("@/lib/waveCApi", () => ({
  intakeApi: intakeMock,
  smartImportApi: importMock,
}));

import ActivityIntakeHub from "./ActivityIntakeHub";

describe("ActivityIntakeHub (Wave C)", () => {
  beforeEach(() => {
    Object.values(intakeMock).forEach((fn) => fn.mockReset());
    Object.values(importMock).forEach((fn) => fn.mockReset());
    intakeMock.list.mockResolvedValue([]);
  });
  afterEach(() => cleanup());

  it("extracts OCR draft without auto-commit and requires reviewer name before promote", async () => {
    const draft = {
      id: "d1",
      documentType: "electricity_invoice",
      filename: "evn.txt",
      mimeType: "text/plain",
      fileSha256: "abc",
      fileSizeBytes: 50,
      extractedFields: { billingMonth: "2026-11", quantity: 12500, unit: "kWh" },
      confidenceScore: 0.92,
      warnings: [],
      status: "pending_review",
      reviewedByName: null,
      promotedTargetTable: null,
      promotedRecordId: null,
      promotedAt: null,
      createdAt: "2026-12-10T00:00:00Z",
    };
    intakeMock.extract.mockResolvedValue(draft);
    intakeMock.confirmPromote.mockResolvedValue({ ...draft, status: "promoted", promotedTargetTable: "electricity_invoices" });

    render(<ActivityIntakeHub />);
    fireEvent.change(screen.getByLabelText("Nội dung hóa đơn / Văn bản OCR"), {
      target: { value: "EVN 01/11/2026 12.500 kWh" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Bóc tách bản nháp/ }));
    expect(await screen.findByText(/Độ tin cậy: 92%/)).toBeDefined();

    // Missing reviewer name shows alert
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận & Ghi sổ/ }));
    expect(await screen.findByText(/Bắt buộc nhập họ tên người đối chiếu/)).toBeDefined();
    expect(intakeMock.confirmPromote).not.toHaveBeenCalled();

    // With reviewer name promotes cleanly
    fireEvent.change(screen.getByLabelText("Họ tên người đối chiếu"), { target: { value: "Nguyễn A" } });
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận & Ghi sổ/ }));
    await waitFor(() => expect(intakeMock.confirmPromote).toHaveBeenCalledWith("d1", "Nguyễn A", expect.objectContaining({ billingMonth: "2026-11" })));
  });

  it("runs Smart Import Dry-Run validation and idempotent commit", async () => {
    importMock.validate.mockResolvedValue({
      id: "j1",
      domain: "electricity_invoices",
      filename: "upload.csv",
      status: "validated",
      totalRows: 2,
      validRows: 1,
      errorRows: 1,
      committedCount: 0,
      committedAt: null,
      createdAt: "2026-12-10T00:00:00Z",
      rowErrors: [{ rowNumber: 2, raw: {}, errors: ["Thiếu kWh"] }],
    });
    importMock.commit.mockResolvedValue({
      job: { id: "j1", domain: "electricity_invoices", filename: "upload.csv", status: "committed", totalRows: 2, validRows: 1, errorRows: 1, committedCount: 1, committedAt: "2026-12-10T00:01:00Z", createdAt: "2026-12-10T00:00:00Z" },
      idempotentReplay: false,
    });

    render(<ActivityIntakeHub />);
    fireEvent.click(screen.getByRole("button", { name: /Smart Import/ }));
    fireEvent.click(screen.getByRole("button", { name: /Kiểm tra thử/ }));
    expect(await screen.findByText(/Dry-Run xong: 1\/2 dòng hợp lệ/)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Ghi 1 dòng hợp lệ/ }));
    await waitFor(() => expect(importMock.commit).toHaveBeenCalledWith("j1", "ui-j1"));
  });
});
