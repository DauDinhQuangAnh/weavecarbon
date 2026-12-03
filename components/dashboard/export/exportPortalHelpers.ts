import type { ExportConfigV2 } from "@/lib/weave-v2/exportLogisticsDocs";

// GS1 check digit (GTIN-8/12/13/14), cùng quy tắc với backend.
export const isValidGtinV2 = (value: string) => {
  const digits = value.replace(/\s/g, "");
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(digits)) return false;
  const body = digits.slice(0, -1);
  const sum = [...body].reverse().reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(digits[digits.length - 1]);
};

export const isPublicHttpsUrlV2 = (value: string) => {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && host !== "localhost" && !host.endsWith(".local") && !host.endsWith(".internal")
      && !/^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);
  } catch {
    return false;
  }
};

export const DPP_LOCK_ERROR_MESSAGES: Record<string, string> = {
  VALID_GTIN_REQUIRED: "Cần mã GTIN (GS1) hợp lệ, đúng chữ số kiểm tra. WeaveCarbon không tự sinh mã giả.",
  PUBLIC_DPP_URL_REQUIRED: "Cần URL hộ chiếu số công khai dạng https (không chấp nhận localhost/mạng nội bộ).",
  DPP_ACTOR_IDENTIFIERS_REQUIRED: "Cần nhập mã nhà vận hành và mã cơ sở sản xuất.",
  AUTHORITATIVE_CARBON_REQUIRED: "Sản phẩm chưa có phép tính carbon do máy chủ xác nhận. Hãy hoàn tất và xuất bản đánh giá carbon trước."
};

export const downloadText = (filename: string, content: string, mime: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

// Cấu hình trống cho tài khoản thật: không điền sẵn số tờ khai/PO/B/L/buyer mẫu.
export const EMPTY_EXPORT_CONFIG_V2: ExportConfigV2 = {
  customsDeclarationNo: "",
  poContractId: "",
  billOfLadingNo: "",
  containerNo: "",
  barcodeStandard: "GS1-Digital",
  buyerBrand: "",
  buyerWebhookUrl: ""
};

// Cách diễn đạt cho tài khoản thật: không khẳng định có đơn vị thứ ba xác minh/kiểm toán
// khi doanh nghiệp chưa có bằng chứng đó, và không dùng hải trình/đơn giá giả định.
export const REAL_EXPORT_COPY = {
  tradeDocsTitle: "Chứng từ Vận tải & Thương mại nhúng Carbon",
  sealTitle: "Niêm phong số liệu WeaveCarbon (SHA-256)",
  sealAuditorPrefix: "Xác minh độc lập:",
  sealAuditorName: "chưa có (số liệu tự khai báo)",
  placeholderHash: "chưa khoá số liệu",
  dppAuditorLine: "Chưa có xác minh độc lập của bên thứ ba · Phương pháp ISO 14067 (tự khai báo)",
  qrVerifiedLine: "Số liệu tự khai báo · chưa xác minh độc lập",
  preAuditTitle: "Gói hồ sơ chuẩn bị cho kiểm toán (pre-audit pack)",
  auditReadyBadge: "ĐỦ DỮ LIỆU SƠ CẤP",
  originalDocsHeading: "HỒ SƠ CHỨNG TỪ GỐC (TẢI VỀ CHO ĐƠN VỊ XÁC MINH)",
  invoiceCopy:
    "Phục vụ thanh toán ngân hàng & hải quan: bổ sung chỉ số phát thải carbon (kg CO₂e/đơn vị) và tổng phát thải của lô hàng để chuẩn bị dữ liệu CBAM khi áp dụng.",
  ladingCopy:
    "Phục vụ hãng tàu & logistics: đo lường phát thải vận tải biển Well-to-Wake (GLEC / IMO DCS) theo chặng vận tải thực tế của lô hàng.",
  invoiceHeader: (buyer: string, po: string) =>
    `Nhà mua hàng: ${buyer || "chưa nhập"} · Hợp đồng/PO: ${po || "chưa nhập"}`,
  packingHeader: (container: string) => `Số hiệu Container: ${container || "chưa nhập"}`,
  ladingHeader: "Hải trình, tàu và khoảng cách lấy theo dữ liệu vận tải thực tế của lô hàng",
  ladingRouteNote: "Cần khối lượng hàng và chặng vận tải thực tế để tính theo GLEC v3.0",
  ladingTotalNote: "Chưa gồm vận tải biển khi thiếu dữ liệu chặng vận tải",
};
