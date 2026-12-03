import { describe, expect, it } from "vitest";
import { localizeServerMessage } from "./serverMessagesVi";
import { ApiError } from "@/lib/apiClient/request";

describe("localizeServerMessage", () => {
  it("translates a known error code", () => {
    expect(localizeServerMessage("ENTERPRISE_POLICY_ADMIN_MFA_INCOMPLETE", "Every active company administrator must have MFA enabled before policy approval."))
      .toBe("Mọi Admin đang hoạt động phải bật MFA trước khi phê duyệt chính sách.");
  });

  it("translates joined validation sentences one by one", () => {
    expect(localizeServerMessage("VN_MRV_CASE_INVALID", "caseReference is required. Confirmed listing requires a listing reference and evidence UUID."))
      .toBe("Cần mã hồ sơ. Trạng thái 'confirmed listed' cần số quyết định/danh mục và chứng từ pháp lý.");
  });

  it("keeps Vietnamese and unknown messages unchanged", () => {
    expect(localizeServerMessage("MITIGATION_NOT_LATEST", "Chỉ chuyển trạng thái từ revision mới nhất của sáng kiến.")).toBe("Chỉ chuyển trạng thái từ revision mới nhất của sáng kiến.");
    expect(localizeServerMessage("SOMETHING_NEW", "Brand new message.")).toBe("Brand new message.");
  });

  it("leaves sign-in errors in English for the auth form checks", () => {
    expect(localizeServerMessage("INVALID_CREDENTIALS", "Invalid login credentials")).toBe("Invalid login credentials");
  });

  it("is applied by ApiError and keeps the original text", () => {
    const error = new ApiError("Email already exists in company", { status: 409, code: "DUPLICATE_MEMBER_EMAIL" });
    expect(error.message).toBe("Email này đã là thành viên của doanh nghiệp.");
    expect(error.serverMessage).toBe("Email already exists in company");
  });
});
