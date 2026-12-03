import { describe, expect, it } from "vitest";
import { translateToEnglish } from "./autoTranslate";

describe("autoTranslate QA v3 regression guards", () => {
  it("preserves Vietnamese legal entity and facility proper nouns without Vietglish mangling", () => {
    expect(translateToEnglish("Công ty TNHH Dệt May Xanh Việt Nam")).toBe(
      "Công ty TNHH Dệt May Xanh Việt Nam"
    );
    expect(translateToEnglish("Nhà máy Dệt Nhuộm Bình Dương")).toBe(
      "Nhà máy Dệt Nhuộm Bình Dương"
    );
    expect(translateToEnglish("Xưởng May & Đóng gói Đồng Nai")).toBe(
      "Xưởng May & Đóng gói Đồng Nai"
    );
  });

  it("translates pagination, period labels, and key QA v3 phrases cleanly", () => {
    expect(translateToEnglish("Trang 1/3")).toBe("Page 1/3");
    expect(translateToEnglish("Sau")).toBe("Next");
    expect(translateToEnglish("Xem")).toBe("View");
    expect(translateToEnglish("Kỳ 1/1/2027 – 31/1/2027")).toBe("Period 1/1/2027 – 31/1/2027");
    expect(translateToEnglish("Không giới hạn")).toBe("Unlimited");
    expect(translateToEnglish("Không giới hạn sản phẩm")).toBe("Unlimited products");
    expect(translateToEnglish("Hộ chiếu sản phẩm")).toBe("Product passport");
    expect(translateToEnglish("Do doanh nghiệp cung cấp")).toBe("Company-provided");
    expect(translateToEnglish("Chưa có đảm bảo độc lập")).toBe("No independent assurance yet");
    expect(translateToEnglish("Cơ sở đang theo dõi")).toBe("Monitored facilities");
  });
});
