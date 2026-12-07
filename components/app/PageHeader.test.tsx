// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@/contexts/DashboardContext", () => ({ useDashboardTitle: () => ({ setPageTitle: () => {} }) }));
import PageHeader from "./PageHeader";
import WorkspaceFrame from "@/components/dashboard/industrial/WorkspaceFrame";

afterEach(() => cleanup());

// Thanh đầu trang dashboard (DashboardLayoutContent) đã giữ <h1> duy nhất của trang,
// nên tiêu đề trong nội dung trang phải là <h2>.
describe("tiêu đề trong nội dung trang dashboard", () => {
  it("PageHeader không sinh thêm <h1>", () => {
    const { container } = render(<PageHeader title="Báo cáo AI" description="Mô tả" />);
    expect(container.querySelector("h1")).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Báo cáo AI" })).toBeDefined();
  });

  it("WorkspaceFrame (/emissions) không sinh thêm <h1>", () => {
    const { container } = render(
      <WorkspaceFrame title="Phát thải" description="Mô tả" loading={false} error={null} reload={() => {}}>
        <p>nội dung</p>
      </WorkspaceFrame>,
    );
    expect(container.querySelector("h1")).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Phát thải" })).toBeDefined();
  });
});
