/**
 * Single source of truth for the public price list (pitch deck, approved
 * 2026-11-18). Used by the landing page, /billing and the pricing modal.
 * Keep in sync with BE src/services/subscriptionService/planRules.js:
 *   Starter    -> backend plan id "standard" (VNPAY checkout, 20 SKU)
 *   Pro        -> backend plan id "export"   (sales-assisted)
 *   Enterprise -> request-upgrade / contact sales
 */

export type PricingLanguage = "vi" | "en";

export const SALES_CONTACT = {
  phone: "0828413747",
  phoneDisplay: "0828 413 747",
  email: "teamcet.st@gmail.com"
} as const;

export const salesMailto = (subject: string) =>
  `mailto:${SALES_CONTACT.email}?subject=${encodeURIComponent(subject)}`;

export type PricingPlanKey = "trial" | "starter" | "pro" | "enterprise";

export interface PricingPlan {
  key: PricingPlanKey;
  backendPlanId: "trial" | "standard" | "export" | null;
  name: string;
  priceVnd: number | null;
  skuLimit: number | null;
  audience: Record<PricingLanguage, string>;
  priceLabel: Record<PricingLanguage, string>;
  features: Record<PricingLanguage, string[]>;
}

const formatVnd = (value: number, language: PricingLanguage) =>
  language === "en"
    ? `${value.toLocaleString("en-US")} VND/month`
    : `${value.toLocaleString("vi-VN")} ₫/tháng`;

export const PRICING_PLANS: Record<PricingPlanKey, PricingPlan> = {
  trial: {
    key: "trial",
    backendPlanId: "trial",
    name: "Trial",
    priceVnd: 0,
    skuLimit: null,
    audience: { vi: "Dùng thử khi tạo tài khoản", en: "Starts automatically on sign-up" },
    priceLabel: { vi: "Miễn phí 14 ngày", en: "Free for 14 days" },
    features: {
      vi: ["Tính carbon ước tính (proxy)", "Nhập sản phẩm và dữ liệu hoạt động", "Không xuất báo cáo / hồ sơ xuất khẩu chính thức"],
      en: ["Estimated (proxy) carbon calculation", "Enter products and activity data", "No official report / export dossier output"]
    }
  },
  starter: {
    key: "starter",
    backendPlanId: "standard",
    name: "Starter",
    priceVnd: 6_000_000,
    skuLimit: 20,
    audience: { vi: "1 cơ sở / nhu cầu cơ bản", en: "1 facility / essential needs" },
    priceLabel: { vi: formatVnd(6_000_000, "vi"), en: formatVnd(6_000_000, "en") },
    features: {
      vi: ["Kiểm kê carbon cơ bản", "Dashboard năng lượng & dữ liệu", "Tải lên chứng từ (evidence)", "Báo cáo PDF cơ bản"],
      en: ["Basic carbon inventory", "Energy & data dashboard", "Evidence upload", "Basic PDF report"]
    }
  },
  pro: {
    key: "pro",
    backendPlanId: "export",
    name: "Pro",
    priceVnd: 8_000_000,
    skuLimit: null,
    audience: { vi: "Doanh nghiệp đang mở rộng", en: "Growing businesses" },
    priceLabel: { vi: formatVnd(8_000_000, "vi"), en: formatVnd(8_000_000, "en") },
    features: {
      vi: ["Đa quy trình / đa SKU", "Quy trình carbon sản phẩm (PCF)", "Cổng Magic-Link nhà cung ứng Scope 3", "Báo cáo AI song ngữ VI/EN & hồ sơ xuất khẩu", "Mô phỏng giảm phát thải What-If"],
      en: ["Multi-process / multi-SKU", "Product carbon workflow (PCF)", "Supplier Magic-Link portal (Scope 3)", "Bilingual VI/EN AI reports & export dossier", "What-If decarbonization simulator"]
    }
  },
  enterprise: {
    key: "enterprise",
    backendPlanId: null,
    name: "Enterprise",
    priceVnd: null,
    skuLimit: null,
    audience: { vi: "Đa cơ sở / triển khai sâu", en: "Multi-facility / deep deployment" },
    priceLabel: { vi: "Liên hệ", en: "Contact us" },
    features: {
      vi: ["Quản lý đa cơ sở & phân bổ đa cấp", "Audit Pack ZIP & bảo mật MFA/SSO nâng cao", "Mở khóa thí điểm Industry Pack & Hạn ngạch", "Chương trình thí điểm WeaveNode IoT & Rủi ro khí hậu", "Hỗ trợ triển khai chuyên trách"],
      en: ["Multi-facility management & dynamic allocation", "Audit Pack ZIP & advanced MFA/SSO security", "Pilot access: Industry Packs & Quota operations", "Pilot program: WeaveNode IoT & Climate Risk", "Dedicated onboarding support"]
    }
  }
};

export const PRICING_PLAN_ORDER: PricingPlanKey[] = ["trial", "starter", "pro", "enterprise"];
