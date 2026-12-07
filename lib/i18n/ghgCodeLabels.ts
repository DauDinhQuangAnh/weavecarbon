import { ghgFindingVi } from "./serverMessagesVi";

/**
 * Nhãn tiếng Việt cho các mã nội bộ của kiểm kê KNK (hạng mục nguồn, loại
 * chứng từ, phương pháp Scope 2, trạng thái duyệt hệ số). Bản tiếng Anh do
 * AutoLocalizer dịch qua `lib/i18n/en/dictionary.ts`, nên mọi nhãn ở đây phải
 * có mục tương ứng trong từ điển (được kiểm tra trong ghgCodeLabels.test.ts).
 */

export const GHG_CATEGORY_VI: Record<string, string> = {
  // Scope 1
  stationary_combustion: "Đốt nhiên liệu cố định",
  mobile_combustion: "Đốt nhiên liệu di động",
  process_emissions: "Phát thải từ quá trình sản xuất",
  fugitive_emissions: "Phát thải rò rỉ",
  // Scope 2
  purchased_electricity: "Điện mua từ lưới",
  purchased_steam: "Hơi nước mua vào",
  purchased_heat: "Nhiệt mua vào",
  purchased_cooling: "Làm mát mua vào",
  // Scope 3 – 15 hạng mục GHG Protocol (kèm tên viết tắt đang dùng trong dữ liệu)
  purchased_goods_and_services: "Hàng hóa & dịch vụ mua vào",
  capital_goods: "Tài sản cố định mua vào",
  fuel_and_energy_related_activities: "Hoạt động liên quan nhiên liệu & năng lượng",
  fuel_and_energy_related: "Hoạt động liên quan nhiên liệu & năng lượng",
  upstream_transportation_and_distribution: "Vận chuyển & phân phối thượng nguồn",
  upstream_transportation: "Vận chuyển & phân phối thượng nguồn",
  waste_generated_in_operations: "Chất thải phát sinh trong vận hành",
  waste_generated: "Chất thải phát sinh trong vận hành",
  business_travel: "Đi công tác",
  employee_commuting: "Nhân viên đi lại",
  upstream_leased_assets: "Tài sản thuê (thượng nguồn)",
  downstream_transportation_and_distribution: "Vận chuyển & phân phối hạ nguồn",
  downstream_transportation: "Vận chuyển & phân phối hạ nguồn",
  processing_of_sold_products: "Chế biến sản phẩm đã bán",
  use_of_sold_products: "Sử dụng sản phẩm đã bán",
  end_of_life_treatment_of_sold_products: "Xử lý cuối vòng đời sản phẩm đã bán",
  end_of_life_treatment: "Xử lý cuối vòng đời sản phẩm đã bán",
  downstream_leased_assets: "Tài sản cho thuê (hạ nguồn)",
  franchises: "Nhượng quyền thương mại",
  investments: "Khoản đầu tư",
};

export const EVIDENCE_TYPE_VI: Record<string, string> = {
  electricity_bill: "Hóa đơn điện",
  electricity_invoice: "Hóa đơn điện",
  utility_bill: "Hóa đơn tiện ích",
  energy_invoice: "Hóa đơn năng lượng",
  fuel_receipt: "Chứng từ nhiên liệu",
  fuel_invoice: "Hóa đơn nhiên liệu",
  meter_reading: "Chỉ số công tơ",
  production_record: "Sổ ghi chép sản xuất",
  bom: "Định mức nguyên vật liệu (BOM)",
  bill_of_materials: "Định mức nguyên vật liệu (BOM)",
  material_invoice: "Hóa đơn nguyên liệu",
  material_certificate: "Chứng nhận nguyên liệu",
  warehouse_receipt: "Phiếu nhập/xuất kho",
  supplier_certificate: "Chứng chỉ nhà cung cấp",
  supplier_declaration: "Tờ khai nhà cung cấp",
  packaging_specification: "Quy cách bao bì",
  packaging_invoice: "Hóa đơn bao bì",
  packaging_certificate: "Chứng nhận bao bì",
  logistics_invoice: "Hóa đơn vận chuyển",
  freight_invoice: "Hóa đơn cước vận tải",
  bill_of_lading: "Vận đơn",
  transport_bol: "Vận đơn",
  air_waybill: "Vận đơn hàng không",
  airway_bill: "Vận đơn hàng không",
  cmr: "Vận đơn đường bộ (CMR)",
  carrier_document: "Chứng từ hãng vận chuyển",
  transport_document: "Chứng từ vận tải",
  commercial_invoice: "Hóa đơn thương mại",
  export_invoice: "Hóa đơn xuất khẩu",
  packing_list: "Phiếu đóng gói hàng",
  emission_factor_source: "Nguồn hệ số phát thải",
  emission_factor_certificate: "Chứng nhận hệ số phát thải",
  methodology: "Tài liệu phương pháp tính",
  pcf_source: "Nguồn số liệu PCF",
  calibration_certificate: "Chứng nhận hiệu chuẩn",
  carbon_footprint_report: "Báo cáo dấu chân carbon",
  manual_report: "Báo cáo nhập thủ công",
  erp_export: "Dữ liệu xuất từ ERP",
  other: "Chứng từ khác",
};

const ACCOUNTING_METHOD_VI: Record<string, string> = {
  location_based: "Theo địa điểm",
  market_based: "Theo thị trường",
  direct: "Đo trực tiếp",
  spend_based: "Theo chi tiêu",
  average_data: "Theo dữ liệu trung bình",
  supplier_specific: "Theo số liệu nhà cung cấp",
  distance_based: "Theo quãng đường",
  fuel_based: "Theo lượng nhiên liệu",
};

const FACTOR_GOVERNANCE_VI: Record<string, string> = {
  submitted_for_review: "Chờ rà soát",
  needs_information: "Cần bổ sung thông tin",
  rejected: "Bị từ chối",
  approved_for_release_candidate: "Đã duyệt",
};

const SNAKE_CASE = /^[a-z0-9]+(?:_[a-z0-9]+)+$/;

/** Mã lạ (chưa có nhãn) vẫn không hiện dạng snake_case thô. */
const readable = (code: string) => (SNAKE_CASE.test(code) ? code.replace(/_/g, " ") : code);

const lookup = (map: Record<string, string>, code: unknown, empty: string) => {
  const value = String(code ?? "").trim();
  if (!value) return empty;
  return map[value] ?? map[value.toLowerCase()] ?? readable(value);
};

export const ghgCategoryLabelVi = (code: unknown) => lookup(GHG_CATEGORY_VI, code, "Chưa phân loại");
export const evidenceTypeLabelVi = (code: unknown) => lookup(EVIDENCE_TYPE_VI, code, "Chứng từ");
export const accountingMethodLabelVi = (code: unknown) => lookup(ACCOUNTING_METHOD_VI, code, "Tiêu chuẩn");
export const factorGovernanceLabelVi = (code: unknown) => lookup(FACTOR_GOVERNANCE_VI, code, "Chờ rà soát");

export interface GhgFindingLike {
  code: string;
  severity: string;
  message: string;
  path?: string | null;
}

export interface GhgFindingSummary {
  key: string;
  code: string;
  severity: string;
  /** Số phát hiện gốc đã gộp. */
  count: number;
  /** Câu tiếng Việt hiển thị (đã gộp số lượng khi cần). */
  text: string;
  /** Mã dòng hoạt động liên quan (tối đa 3) để người dùng tìm được dòng cần sửa. */
  references: string[];
  /** Phát hiện gắn với dòng hoạt động (activitySources[i]). */
  activityScoped: boolean;
}

const SEVERITY_RANK: Record<string, number> = { blocker: 0, specialist: 1, warning: 2 };
const ACTIVITY_PATH = /^activitySources\[(\d+)\]/;
const MAX_REFERENCES = 3;

/**
 * Gộp các phát hiện cùng mã và mức độ của engine kiểm kê thành một dòng tiếng
 * Việt kèm số lượng, thay vì lặp lại cùng một câu tiếng Anh cho từng dòng.
 */
export function summarizeGhgFindings(
  findings: readonly GhgFindingLike[] | null | undefined,
  activityRows: ReadonlyArray<{ sourceReference?: string | null }> = [],
): GhgFindingSummary[] {
  const groups = new Map<string, { first: GhgFindingLike; count: number; refs: string[]; activity: boolean }>();
  for (const finding of findings || []) {
    const key = `${finding.code}:${finding.severity}`;
    const group = groups.get(key) ?? { first: finding, count: 0, refs: [], activity: false };
    group.count += 1;
    const match = ACTIVITY_PATH.exec(finding.path || "");
    if (match) {
      group.activity = true;
      const ref = activityRows[Number(match[1])]?.sourceReference;
      if (ref && !group.refs.includes(ref)) group.refs.push(ref);
    }
    groups.set(key, group);
  }
  return [...groups.entries()]
    .map(([key, { first, count, refs, activity }]) => ({
      key,
      code: first.code,
      severity: first.severity,
      count,
      text: first.code === "GHG_ACTIVITY_SOURCE_INCOMPLETE"
        ? `${count} dòng hoạt động thiếu thông tin bắt buộc (cơ sở/phạm vi/hệ số/chứng từ)`
        : ghgFindingVi(first.code, first.message),
      references: refs.slice(0, MAX_REFERENCES),
      activityScoped: activity,
    }))
    .sort((a, b) => (SEVERITY_RANK[a.severity] ?? 3) - (SEVERITY_RANK[b.severity] ?? 3));
}

/** Dòng phụ cho một phát hiện đã gộp: số dòng/lần và mã dòng ví dụ. */
export function findingSummaryDetail(item: GhgFindingSummary): string | null {
  const parts: string[] = [];
  if (item.count > 1 && item.code !== "GHG_ACTIVITY_SOURCE_INCOMPLETE") {
    parts.push(item.activityScoped ? `${item.count} dòng hoạt động` : `${item.count} trường hợp`);
  }
  if (item.references.length) parts.push(`Dòng liên quan: ${item.references.join(", ")}`);
  return parts.length ? parts.join(" · ") : null;
}
