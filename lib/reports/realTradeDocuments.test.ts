import { describe, expect, it } from "vitest";
import { buildRealTradeDocumentCsv, buildRealTradeDocumentRows, realTradeDocumentFileName } from "./tradeDocumentsXlsx";
import type { ExportConfigV2 } from "@/lib/weave-v2/exportLogisticsDocs";

const cfg = {
  customsDeclarationNo: "TK-1",
  poContractId: "PO-9",
  billOfLadingNo: "BL-7",
  containerNo: "CONT-1",
  barcodeStandard: "GS1-Digital",
  buyerBrand: "Buyer",
  buyerWebhookUrl: ""
} as ExportConfigV2;

const items = [
  { sku: { sku: "TEE-1", name: "Áo thun", cnCode: "61091000", units: 50 }, embeddedKgPerUnit: 2.642, embeddedTonnesBatch: 0.1321 },
  { sku: { sku: "POLO-1", name: "Polo", cnCode: "61051000", units: 20 }, embeddedKgPerUnit: 2.509, embeddedTonnesBatch: 0.05018 }
];

describe("real trade documents export", () => {
  it("only contains real fields and the numbers the user entered", () => {
    const { header, rows } = buildRealTradeDocumentRows("commercial-invoice", cfg, items);
    expect(header.join("|")).not.toMatch(/Đơn giá|CBM|Gross|Hải trình/);
    expect(rows[0]).toEqual(["INV-PO-9", "PO-9", "Buyer", "TK-1", "BL-7", "CONT-1", "TEE-1", "Áo thun", "61091000", 50, 2.642, 0.1321]);
  });

  it("totals the carbon of every line and carries the self-declared note", () => {
    const csv = buildRealTradeDocumentCsv("packing-list", cfg, items);
    expect(csv).toContain('"Tổng","","","","","","","","","70","","0.1823"');
    expect(csv).toContain("chưa được xác minh độc lập");
    expect(csv).not.toMatch(/MSKU9012445|ONEVNHAN|10,450/);
  });

  it("names files after the document number and never invents one", () => {
    expect(realTradeDocumentFileName("bill-of-lading", cfg, "xlsx")).toBe("WeaveCarbon_bill-of-lading_BL-7.xlsx");
    expect(realTradeDocumentFileName("commercial-invoice", { ...cfg, poContractId: "" }, "csv")).toBe("WeaveCarbon_commercial-invoice_chua-nhap-so.csv");
  });
});
