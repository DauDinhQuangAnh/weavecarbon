import { DEMO_FACILITY_V2, DEMO_PACK_V2, type DemoSkuV2 } from "./demoPackV2";
import { OFFICIAL_CBAM_TABS, REPORT_SOURCES_V2, WEAVE_V2_COLORS } from "./reportTemplate";
import type { CarbonAuthorityReference } from "@/lib/productsApi";
import { evaluateCbamApplicability, type CbamApplicabilityStatus } from "@/lib/cbam/applicability";

export interface ReportBreakdownRowV2 {
  stage: string;
  activity: string;
  amount: number;
  unit: string;
  source: string;
  kgCo2e: number;
  color: string;
  isDefault?: boolean;
  formula: string;
}

export interface ReportPayloadV2 {
  sku: DemoSkuV2;
  facility: typeof DEMO_FACILITY_V2;
  generatedAt: string;
  totals: {
    pcfKgPerUnit: number;
    optimalKgPerUnit: number;
    cbamRiskEurPerUnit: number;
    batchTonnes: number;
  };
  breakdownRows: ReportBreakdownRowV2[];
  pieData: Array<{ name: string; value: number; color: string }>;
  /** Phần dữ liệu còn thiếu/ước tính, hiển thị như cảnh báo trong bản xem trước. */
  dataGaps?: string[];
  esgRows: Array<Record<string, string | number>>;
  cbamRows: Array<Record<string, string | number>>;
  cbamApplicability: CbamApplicabilityStatus;
  officialCbamRows: Record<(typeof OFFICIAL_CBAM_TABS)[number], Array<Record<string, string | number>>>;
  evidence: DemoSkuV2["evidence"];
  sources: string[];
  colors: typeof WEAVE_V2_COLORS;
  carbonAuthority?: CarbonAuthorityReference;
  carbonResults?: ProductRecordCarbonResultV2;
}

export interface ProductRecordCarbonResultV2 {
  perProduct: {
    materials: number;
    production: number;
    energy: number;
    transport: number;
    packaging?: number;
    total: number;
  };
  totalBatch?: { total?: number };
  scope1?: number | null;
  scope2?: number | null;
  scope3?: number | null;
}

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export function computeSkuCarbonV2(sku: DemoSkuV2) {
  const materials = sku.materials.reduce((sum, item) => sum + item.kgPerUnit * item.co2ePerKg, 0);
  const energy = sku.energy.reduce((sum, item) => sum + item.kwhPerUnit * item.factor, 0);
  const transportTotalKg = sku.transport.reduce(
    (sum, leg) => sum + leg.distanceKm * leg.weightTonnes * leg.defraFactor,
    0
  );
  const transport = transportTotalKg / Math.max(1, sku.units);
  const scope1 = sku.scope1KgCo2eBatch / Math.max(1, sku.units);
  const total = materials + energy + transport + scope1;
  const gap = sku.materials
    .filter((item) => item.isDefault)
    .reduce((sum, item) => sum + item.kgPerUnit * item.co2ePerKg, 0);

  return {
    materials,
    energy,
    transport,
    scope1,
    gap,
    total,
    optimal: Math.max(total - gap * 0.31, 0),
    batchTonnes: (total * sku.units) / 1000
  };
}

export function buildReportPayloadV2(
  sku: DemoSkuV2 = DEMO_PACK_V2[0],
  facility: typeof DEMO_FACILITY_V2 = DEMO_FACILITY_V2
): ReportPayloadV2 {
  const computed = computeSkuCarbonV2(sku);
  const materialRows: ReportBreakdownRowV2[] = sku.materials.map((material) => ({
    stage: material.isDefault ? "4. Khuyết dữ liệu" : "1. Nguyên liệu",
    activity: material.name,
    amount: material.kgPerUnit,
    unit: "kg",
    source: material.source,
    kgCo2e: material.kgPerUnit * material.co2ePerKg,
    color: material.color,
    isDefault: material.isDefault,
    formula: `${material.kgPerUnit} kg × ${material.co2ePerKg} kg CO2e/kg`
  }));
  const energyRows = sku.energy.map((energy) => ({
    stage: "2. Năng lượng",
    activity: energy.source,
    amount: energy.kwhPerUnit,
    unit: "kWh",
    source: energy.citation,
    kgCo2e: energy.kwhPerUnit * energy.factor,
    color: WEAVE_V2_COLORS.success,
    formula: `${energy.kwhPerUnit} kWh × ${energy.factor} kg CO2e/kWh`
  }));
  const transportKg = computed.transport;
  const transportRows: ReportBreakdownRowV2[] = sku.transport.length > 0 ? [
    {
      stage: "3. Vận chuyển",
      activity: sku.transport.map((leg) => leg.mode === "sea" ? "Sea freight" : leg.mode).join(" + "),
      amount: round(sku.transport.reduce((sum, leg) => sum + leg.distanceKm * leg.weightTonnes, 0), 3),
      unit: "tấn-km",
      source: "UK DEFRA 2024",
      kgCo2e: transportKg,
      color: "#219E9A",
      formula: "Σ(distance_km × weight_tonnes × DEFRA factor) / units"
    }
  ] : [];

  // Scope 1 (facility direct emissions) is part of the PCF total, so it must appear
  // as a line item — otherwise the breakdown rows don't sum to totals.pcfKgPerUnit.
  const scope1Rows: ReportBreakdownRowV2[] =
    computed.scope1 > 0
      ? [
          {
            stage: "5. Phát thải cơ sở (Scope 1)",
            activity: "Nhiên liệu & quy trình tại cơ sở",
            amount: round(computed.scope1, 3),
            unit: "kg CO2e",
            source: "Facility fuel/process estimate",
            kgCo2e: computed.scope1,
            color: WEAVE_V2_COLORS.formula,
            formula: "scope1_kg_co2e_batch / units"
          }
        ]
      : [];

  const breakdownRows = [...materialRows, ...energyRows, ...transportRows, ...scope1Rows];
  const totalPositive = Math.max(computed.total, 0.0001);
  // Các lát cắt phải cộng lại bằng tổng PCF: vật liệu dùng hệ số mặc định chỉ tính ở "Khuyết dữ liệu"
  // và phát thải trực tiếp tại cơ sở (Scope 1) có lát riêng.
  const pieData = [
    { name: "Nguyên liệu", value: round((Math.max(computed.materials - computed.gap, 0) / totalPositive) * 100, 1), color: "#06C167" },
    { name: "Năng lượng", value: round((computed.energy / totalPositive) * 100, 1), color: WEAVE_V2_COLORS.success },
    { name: "Vận chuyển", value: round((computed.transport / totalPositive) * 100, 1), color: "#219E9A" },
    { name: "Phát thải cơ sở (Scope 1)", value: round((computed.scope1 / totalPositive) * 100, 1), color: WEAVE_V2_COLORS.formula },
    { name: "Khuyết dữ liệu", value: round((computed.gap / totalPositive) * 100, 1), color: "#EF4444" }
  ];
  const dataGaps = [
    ...(computed.gap > 0 ? ["Vật liệu dùng hệ số mặc định — khuyết dữ liệu Scope 3"] : []),
    ...(sku.energy.length === 0 ? ["Chưa có dữ liệu năng lượng (Scope 2)"] : []),
    ...(sku.transport.length === 0 ? ["Chưa có dữ liệu vận chuyển (Scope 3)"] : []),
    ...(sku.evidence.length === 0 ? ["Chưa có chứng từ đính kèm"] : [])
  ];
  const cbamApplicability = evaluateCbamApplicability(sku.cnCode);
  const cbamReviewRequired = cbamApplicability === "REVIEW_ANNEX_I_MATCH";
  const cbamRows: Array<Record<string, string | number>> = [
    { field: "Applicability", value: cbamApplicability },
    { field: "CN code", value: sku.cnCode },
    ...(cbamReviewRequired ? [
      { field: "Review status", value: "CUSTOMS_REVIEW_REQUIRED_BEFORE_CBAM_USE" },
      { field: "Route", value: sku.routeCode },
      { field: "Internal direct-emissions estimate", value: round((computed.scope1 * sku.units) / 1000, 4), unit: "tCO2e" },
      { field: "Internal indirect-emissions estimate", value: round((computed.energy * sku.units) / 1000, 4), unit: "tCO2e" },
      { field: "Internal total estimate", value: round(computed.batchTonnes, 4), unit: "tCO2e" }
    ] : [])
  ];
  const emptyOfficialCbamRows: Record<
    (typeof OFFICIAL_CBAM_TABS)[number], Array<Record<string, string | number>>
  > = {
    A_INSTDATA: [], B_EMINST: [], C_EMISSIONS_ENERGY: [],
    D_PROCESSES: [], E_PURCHPREC: [], SUMMARY_COMMUNICATION: []
  };

  return {
    sku,
    facility,
    generatedAt: new Date().toISOString(),
    totals: {
      pcfKgPerUnit: round(computed.total, 3),
      optimalKgPerUnit: round(computed.optimal, 3),
      cbamRiskEurPerUnit: 0,
      batchTonnes: round(computed.batchTonnes, 4)
    },
    breakdownRows,
    pieData,
    dataGaps,
    esgRows: [
      { scope: "Scope 1", tCO2e: round(sku.scope1KgCo2eBatch / 1000, 4), source: "Facility fuel/process estimate" },
      { scope: "Scope 2", tCO2e: round((computed.energy * sku.units) / 1000, 4), source: "EVN grid bill allocation" },
      { scope: "Scope 3", tCO2e: round(((computed.materials + computed.transport) * sku.units) / 1000, 4), source: "Materials + DEFRA transport" }
    ],
    cbamRows,
    cbamApplicability,
    officialCbamRows: cbamReviewRequired ? {
      A_INSTDATA: [
        { field: "Installation name", value: facility.name },
        { field: "Address", value: facility.address },
        { field: "NACE", value: facility.naceCode },
        { field: "UN/LOCODE", value: facility.unLocode },
        { field: "Verifier", value: facility.verifier }
      ],
      B_EMINST: [
        { field: "Scope 1 emissions", value: round(sku.scope1KgCo2eBatch / 1000, 4), unit: "tCO2e" },
        { field: "Scope 2 emissions", value: round((computed.energy * sku.units) / 1000, 4), unit: "tCO2e" }
      ],
      C_EMISSIONS_ENERGY: sku.energy.map((item) => ({
        energy_source: item.source,
        activity_kwh_per_unit: item.kwhPerUnit,
        factor: item.factor,
        source: item.citation
      })),
      D_PROCESSES: breakdownRows.map((row) => ({
        process: row.stage,
        activity: row.activity,
        amount: row.amount,
        unit: row.unit,
        kg_co2e: round(row.kgCo2e, 4),
        formula: row.formula
      })),
      E_PURCHPREC: [],
      SUMMARY_COMMUNICATION: [
        {
          status: "CUSTOMS_REVIEW_REQUIRED_BEFORE_CBAM_USE", cn_code: sku.cnCode,
          sku: sku.sku, route: sku.routeCode, internal_estimate_tco2e: round(computed.batchTonnes, 4)
        }
      ]
    } : emptyOfficialCbamRows,
    evidence: sku.evidence,
    sources: REPORT_SOURCES_V2,
    colors: WEAVE_V2_COLORS
  };
}
