import { describe, expect, it } from "vitest";
import {
  GHG_CATEGORY_VI,
  EVIDENCE_TYPE_VI,
  accountingMethodLabelVi,
  evidenceTypeLabelVi,
  factorGovernanceLabelVi,
  ghgCategoryLabelVi,
  summarizeGhgFindings,
} from "./ghgCodeLabels";
import { translateToEnglish } from "./autoTranslate";

const VI_CHARS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

// Danh mục nguồn Scope 1/2 của engine kiểm kê (BE corporateGhgInventoryControls.js)
// và 15 hạng mục Scope 3 theo GHG Protocol.
const SCHEMA_CATEGORIES = [
  "stationary_combustion", "mobile_combustion", "process_emissions", "fugitive_emissions",
  "purchased_electricity", "purchased_steam", "purchased_heat", "purchased_cooling",
  "purchased_goods_and_services", "capital_goods", "fuel_and_energy_related_activities",
  "upstream_transportation_and_distribution", "waste_generated_in_operations", "business_travel",
  "employee_commuting", "upstream_leased_assets", "downstream_transportation_and_distribution",
  "processing_of_sold_products", "use_of_sold_products", "end_of_life_treatment_of_sold_products",
  "downstream_leased_assets", "franchises", "investments",
];

// Loại chứng từ hợp lệ của BE (evidence VALID_KINDS + ACTIVITY_EVIDENCE_TYPES của audit bundle).
const SCHEMA_EVIDENCE_TYPES = [
  "electricity_bill", "fuel_receipt", "bom", "material_invoice", "warehouse_receipt", "supplier_certificate",
  "supplier_declaration", "logistics_invoice", "bill_of_lading", "air_waybill", "export_invoice", "packing_list",
  "emission_factor_source", "methodology", "pcf_source", "other",
  "bill_of_materials", "material_certificate", "packaging_specification", "packaging_invoice",
  "packaging_certificate", "electricity_invoice", "energy_invoice", "fuel_invoice", "meter_reading",
  "production_record", "utility_bill", "airway_bill", "carrier_document", "cmr", "freight_invoice",
  "transport_document", "commercial_invoice", "transport_bol", "erp_export",
];

describe("nhãn mã loại phát thải và loại chứng từ", () => {
  it("dùng đúng nhãn tiếng Việt đã thống nhất", () => {
    expect(ghgCategoryLabelVi("purchased_electricity")).toBe("Điện mua từ lưới");
    expect(ghgCategoryLabelVi("stationary_combustion")).toBe("Đốt nhiên liệu cố định");
    expect(ghgCategoryLabelVi("mobile_combustion")).toBe("Đốt nhiên liệu di động");
    expect(ghgCategoryLabelVi("purchased_goods_and_services")).toBe("Hàng hóa & dịch vụ mua vào");
    expect(evidenceTypeLabelVi("electricity_bill")).toBe("Hóa đơn điện");
    expect(evidenceTypeLabelVi("fuel_receipt")).toBe("Chứng từ nhiên liệu");
    expect(evidenceTypeLabelVi("material_invoice")).toBe("Hóa đơn nguyên liệu");
    expect(evidenceTypeLabelVi("bill_of_lading")).toBe("Vận đơn");
  });

  it("phủ toàn bộ mã trong schema, không nhãn nào còn dạng snake_case", () => {
    for (const code of SCHEMA_CATEGORIES) {
      expect(GHG_CATEGORY_VI[code], code).toBeTruthy();
      expect(ghgCategoryLabelVi(code)).not.toMatch(/_/);
    }
    for (const code of SCHEMA_EVIDENCE_TYPES) {
      expect(EVIDENCE_TYPE_VI[code], code).toBeTruthy();
      expect(evidenceTypeLabelVi(code)).not.toMatch(/_/);
    }
    expect(ghgCategoryLabelVi("some_new_category")).not.toMatch(/_/);
    expect(evidenceTypeLabelVi("some_new_kind")).not.toMatch(/_/);
    expect(accountingMethodLabelVi("location_based")).toBe("Theo địa điểm");
    expect(accountingMethodLabelVi("market_based")).toBe("Theo thị trường");
    expect(factorGovernanceLabelVi("submitted_for_review")).toBe("Chờ rà soát");
  });

  it("mọi nhãn tiếng Việt đều có bản tiếng Anh khi chọn EN", () => {
    const labels = [
      ...Object.values(GHG_CATEGORY_VI),
      ...Object.values(EVIDENCE_TYPE_VI),
      accountingMethodLabelVi("location_based"),
      accountingMethodLabelVi("market_based"),
      factorGovernanceLabelVi("submitted_for_review"),
      factorGovernanceLabelVi("needs_information"),
      factorGovernanceLabelVi("rejected"),
    ];
    for (const vi of new Set(labels)) {
      const en = translateToEnglish(vi);
      expect(en, vi).not.toMatch(VI_CHARS);
    }
    expect(translateToEnglish("Điện mua từ lưới")).toBe("Electricity purchased from the grid");
    expect(translateToEnglish("Chứng từ nhiên liệu")).toBe("Fuel receipt");
  });
});

describe("gộp phát hiện kiểm kê trùng lặp", () => {
  const incomplete = (index: number) => ({
    code: "GHG_ACTIVITY_SOURCE_INCOMPLETE",
    severity: "blocker",
    message: "Each activity row needs facility/scope/category, AD, EF provenance, GWP basis and evidence.",
    path: `activitySources[${index}]`,
  });

  it("gộp 4 dòng giống nhau thành 1 cảnh báo tiếng Việt có số lượng và tên dòng", () => {
    const rows = [
      { sourceReference: "ACT-DIEN-01" }, { sourceReference: "ACT-DAU-02" },
      { sourceReference: "ACT-VAI-03" }, { sourceReference: "ACT-VC-04" },
    ];
    const summary = summarizeGhgFindings([0, 1, 2, 3].map(incomplete), rows);
    expect(summary).toHaveLength(1);
    expect(summary[0].count).toBe(4);
    expect(summary[0].text).toBe("4 dòng hoạt động thiếu thông tin bắt buộc (cơ sở/phạm vi/hệ số/chứng từ)");
    expect(summary[0].references).toEqual(["ACT-DIEN-01", "ACT-DAU-02", "ACT-VAI-03"]);
    expect(summary[0].text).not.toMatch(/Each activity row/);
  });

  it("giữ nguyên phát hiện khác loại, dịch sang tiếng Việt, xếp mức chặn trước", () => {
    const summary = summarizeGhgFindings([
      { code: "GHG_DATA_INCOMPLETE", severity: "warning", message: "Inventory completeness is below 100%; disclose and resolve material gaps." },
      incomplete(0),
      incomplete(1),
      { code: "GHG_ACTIVITY_SOURCE_NOT_REVIEWED", severity: "blocker", message: "Invoice-derived activity must be reviewed or verified before inventory use.", path: "activitySources[1]" },
    ]);
    expect(summary.map((item) => item.code)).toEqual([
      "GHG_ACTIVITY_SOURCE_INCOMPLETE", "GHG_ACTIVITY_SOURCE_NOT_REVIEWED", "GHG_DATA_INCOMPLETE",
    ]);
    expect(summary[1].text).toBe("Hóa đơn dùng cho kiểm kê phải được rà soát hoặc xác minh trước.");
    expect(summary[1].count).toBe(1);
    expect(summary[2].text).toMatch(/^Độ đầy đủ dữ liệu dưới 100%/);
  });

  it("có bản tiếng Anh cho câu gộp và cho mọi phát hiện đã dịch", () => {
    const [item] = summarizeGhgFindings([0, 1, 2, 3].map(incomplete));
    expect(translateToEnglish(item.text)).toBe("4 activity rows missing required data (facility/scope/factor/evidence)");
    expect(translateToEnglish("Dòng liên quan: ACT-01, ACT-02")).toBe("Related rows: ACT-01, ACT-02");
    expect(translateToEnglish("3 dòng hoạt động")).toBe("3 activity rows");
    const vi = summarizeGhgFindings([
      { code: "GHG_DATA_INCOMPLETE", severity: "warning", message: "x" },
      { code: "GHG_EVIDENCE_NOT_CONTROLLED", severity: "blocker", message: "x" },
    ]);
    for (const finding of vi) expect(translateToEnglish(finding.text), finding.text).not.toMatch(VI_CHARS);
  });
});
