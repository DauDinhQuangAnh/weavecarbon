import type { AutoPlayStage } from "./types";

export const AUTO_PLAY_STAGES: readonly AutoPlayStage[] = [
  {
    id: "overview",
    index: 0,
    route: "/demo/overview",
    title: {
      vi: "Tổng quan phát thải doanh nghiệp",
      en: "Enterprise Emissions Overview",
    },
    summary: {
      vi: "Theo dõi nhanh tổng phát thải CO₂e theo sản phẩm và các chỉ số sẵn sàng xuất khẩu.",
      en: "Monitor total CO₂e across SKUs and key export-readiness KPIs at a glance.",
    },
    actions: [
      {
        id: "overview-spotlight-chart",
        type: "spotlight",
        selectors: [
          "main div.grid.grid-cols-1.lg\\:grid-cols-3 > div:first-child",
          "div.grid.grid-cols-1.lg\\:grid-cols-3 > div:first-child",
        ],
        caption: {
          vi: "Biểu đồ phát thải CO₂e theo sản phẩm và xu hướng theo tháng.",
          en: "Product-level CO₂e emissions chart with monthly trend tracking.",
        },
        durationMs: 1800,
        waitTimeoutMs: 5000,
      },
      {
        id: "overview-click-stage-toggle",
        type: "click",
        selectors: [
          "div.flex.rounded-lg.border.border-border > button:nth-of-type(2)",
          "div.rounded-lg.border > button:nth-of-type(2)",
        ],
        caption: {
          vi: "Chuyển sang chế độ xem theo giai đoạn (vật liệu, sản xuất, vận chuyển, đóng gói).",
          en: "Switching to lifecycle stage breakdown (materials, production, transport, packaging).",
        },
        durationMs: 1800,
        waitTimeoutMs: 4000,
      },
      {
        id: "overview-spotlight-kpis",
        type: "spotlight",
        selectors: [
          "div.grid.grid-cols-2.lg\\:grid-cols-4",
          "section[data-motion-reveal]",
        ],
        caption: {
          vi: "Các chỉ số KPI tổng hợp: tổng CO₂e, số SKU, mức sẵn sàng xuất khẩu và độ tin cậy dữ liệu.",
          en: "Executive KPI summary: total CO₂e, SKU count, export readiness, and data reliability.",
        },
        durationMs: 1800,
        waitTimeoutMs: 4000,
      },
    ],
  },
  {
    id: "activity-data",
    index: 1,
    route: "/demo/activity-data",
    title: {
      vi: "Dữ liệu hoạt động & OCR chứng từ AI",
      en: "Activity Data & AI Document Intake",
    },
    summary: {
      vi: "Tự động bóc tách hóa đơn điện EVN và nhiên liệu Scope 1-2 qua phân hệ Nhập chứng từ AI.",
      en: "Automatically extract Scope 1-2 electricity and fuel invoices via AI Document Intake.",
    },
    actions: [
      {
        id: "activity-spotlight-overview",
        type: "spotlight",
        selectors: [
          '[data-demo-target="activity-overview"]',
          "main div.grid.grid-cols-2.lg\\:grid-cols-4",
        ],
        caption: {
          vi: "Kho dữ liệu hoạt động Scope 1 & Scope 2 với chỉ số chất lượng dữ liệu DQI.",
          en: "Scope 1 & Scope 2 activity data ledger with live Data Quality Index (DQI).",
        },
        durationMs: 1500,
        waitTimeoutMs: 5000,
      },
      {
        id: "activity-click-ai-intake-tab",
        type: "click",
        selectors: ['[data-demo-target="activity-tab-ai-intake"]'],
        caption: {
          vi: "Mở tab Nhập chứng từ AI để bóc tách tự động hóa đơn điện EVN / nhiên liệu.",
          en: "Opening the AI Document Intake tab to extract EVN electricity & fuel invoices.",
        },
        durationMs: 1200,
        waitTimeoutMs: 4000,
      },
      {
        id: "activity-click-ocr-extract",
        type: "click",
        selectors: [
          '[data-demo-target="activity-ocr-extract-btn"]',
          '[data-demo-target="activity-ocr-sample-btn"]',
        ],
        caption: {
          vi: "Bóc tách nhanh hóa đơn tiền điện EVNSPC mẫu thành bản nháp đối chiếu.",
          en: "Extracting sample EVNSPC electricity invoice into a structured review draft.",
        },
        durationMs: 1400,
        waitTimeoutMs: 4000,
      },
      {
        id: "activity-spotlight-ocr-result",
        type: "spotlight",
        selectors: ['[data-demo-target="activity-ocr-result"]'],
        caption: {
          vi: "Bản nháp đối chiếu Split-View hiển thị kỳ hóa đơn, sản lượng kWh và độ tin cậy AI.",
          en: "Split-View reconciliation draft shows billing period, kWh volume, and AI confidence score.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
    ],
  },
  {
    id: "products",
    index: 2,
    route: "/demo/products",
    title: {
      vi: "Hồ sơ carbon từng sản phẩm (PCF)",
      en: "Product Carbon Footprints (PCF)",
    },
    summary: {
      vi: "Lọc nhanh danh mục SKU theo mức độ sẵn sàng kiểm toán và xem hồ sơ phát thải từng sản phẩm.",
      en: "Filter SKUs by audit readiness tier and inspect per-unit carbon footprints.",
    },
    actions: [
      {
        id: "products-spotlight-kpis",
        type: "spotlight",
        selectors: ['div.grid.grid-cols-3 > [role="button"]'],
        caption: {
          vi: "Thanh tóm tắt trạng thái danh mục SKU: tất cả, bản nháp và đã xuất bản.",
          en: "SKU portfolio status strip: total products, drafts, and published footprints.",
        },
        durationMs: 1500,
        waitTimeoutMs: 5000,
      },
      {
        id: "products-click-filter-chip",
        type: "click",
        selectors: [
          "main div.flex.flex-wrap > span[aria-hidden] ~ button[aria-pressed]:nth-of-type(7)",
          "main div.flex.flex-wrap > span[aria-hidden] ~ button[aria-pressed]:nth-of-type(5)",
        ],
        caption: {
          vi: "Lọc nhanh danh sách sản phẩm theo mức sẵn sàng dữ liệu kiểm toán.",
          en: "Filtering products by audit-readiness data quality tier.",
        },
        durationMs: 1300,
        waitTimeoutMs: 3000,
        optional: true,
      },
      {
        id: "products-restore-filter-chip",
        type: "click",
        selectors: [
          "main div.flex.flex-wrap > span[aria-hidden] + button[aria-pressed]",
          "main div.flex.flex-wrap > span[aria-hidden] ~ button[aria-pressed]:nth-of-type(4)",
        ],
        caption: {
          vi: "Khôi phục toàn bộ danh mục sản phẩm để xem tổng quan PCF.",
          en: "Restoring full SKU catalog view.",
        },
        durationMs: 1000,
        waitTimeoutMs: 3000,
        optional: true,
      },
      {
        id: "products-spotlight-first-card",
        type: "spotlight",
        selectors: [
          'div.grid.items-stretch > div:has([data-product-card-actions="true"])',
          '[data-product-card-actions="true"]',
        ],
        caption: {
          vi: "Thẻ sản phẩm hiển thị mã SKU, tỷ lệ vật liệu, tổng kg CO₂e và độ tin cậy dữ liệu.",
          en: "Product card displays SKU code, material mix, total kg CO₂e, and confidence score.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
    ],
  },
  {
    id: "suppliers",
    index: 3,
    route: "/demo/suppliers",
    title: {
      vi: "Chuỗi cung ứng & Sàng lọc ESG Scope 3",
      en: "Scope 3 Suppliers & ESG Screening",
    },
    summary: {
      vi: "Theo dõi thu thập dữ liệu Scope 3 Category 1 và đánh giá rủi ro ESG nhà cung cấp.",
      en: "Track Scope 3 Category 1 supplier requests and inspect automated ESG risk screening.",
    },
    actions: [
      {
        id: "suppliers-spotlight-table",
        type: "spotlight",
        selectors: ['[data-demo-target="suppliers-table"]', "main table"],
        caption: {
          vi: "Bảng quản trị yêu cầu thu thập dữ liệu phát thải Scope 3 từ các nhà cung cấp.",
          en: "Scope 3 emissions data collection ledger across upstream suppliers.",
        },
        durationMs: 1500,
        waitTimeoutMs: 5000,
      },
      {
        id: "suppliers-click-esg",
        type: "click",
        selectors: [
          '[data-demo-target="suppliers-esg-btn"]',
          "tbody tr:first-child td:nth-child(3) button",
        ],
        caption: {
          vi: "Mở bảng sàng lọc rủi ro ESG & cường độ carbon ước tính của nhà cung cấp đầu tiên.",
          en: "Opening the ESG & carbon intensity screening inspector for the first supplier.",
        },
        durationMs: 1200,
        waitTimeoutMs: 4000,
      },
      {
        id: "suppliers-spotlight-esg-dialog",
        type: "spotlight",
        selectors: ['[data-demo-target="suppliers-esg-dialog"]', '[role="dialog"]'],
        caption: {
          vi: "Hồ sơ sàng lọc ESG hiển thị điểm tổng hợp, chứng nhận môi trường, cảnh báo rủi ro và khuyến nghị.",
          en: "ESG inspector reveals composite score, certifications, risk flags, and recommended actions.",
        },
        durationMs: 2200,
        waitTimeoutMs: 4000,
      },
      {
        id: "suppliers-close-esg-dialog",
        type: "click",
        selectors: ['[data-demo-target="suppliers-esg-dialog-close"]'],
        caption: {
          vi: "Đóng hộp thoại sàng lọc để chuyển sang mô phỏng giảm phát thải.",
          en: "Closing screening dialog before advancing to mitigation simulation.",
        },
        durationMs: 900,
        waitTimeoutMs: 3000,
        optional: true,
      },
    ],
  },
  {
    id: "mitigation-operations",
    index: 4,
    route: "/demo/mitigation-operations",
    title: {
      vi: "Vận hành giảm phát thải & Mô phỏng What-If",
      en: "Mitigation Operations & What-If Simulator",
    },
    summary: {
      vi: "Kéo thanh trượt điện mặt trời và sợi tái chế để mô phỏng trực tiếp mức giảm CO₂e và hạn ngạch.",
      en: "Drag solar and recycled-fiber levers live to project CO₂e savings and quota position.",
    },
    actions: [
      {
        id: "mitigation-spotlight-overview",
        type: "spotlight",
        selectors: [
          '[data-demo-target="mitigation-overview"]',
          "main h1",
        ],
        caption: {
          vi: "Trung tâm vận hành giảm phát thải, lộ trình MACC và theo dõi hạn ngạch carbon.",
          en: "Mitigation operations hub for abatement initiatives, MACC curves, and carbon quotas.",
        },
        durationMs: 1400,
        waitTimeoutMs: 5000,
      },
      {
        id: "mitigation-click-whatif-tab",
        type: "click",
        selectors: ['[data-demo-target="mitigation-tab-whatif"]'],
        caption: {
          vi: "Chuyển sang tab Mô phỏng What-If để thử nghiệm các đòn bẩy khử carbon.",
          en: "Switching to the What-If Simulator tab to test decarbonization levers.",
        },
        durationMs: 1200,
        waitTimeoutMs: 4000,
      },
      {
        id: "mitigation-drag-solar",
        type: "drag-slider",
        selectors: ["#whatif-solarElectricitySharePct"],
        sliderFrom: 30,
        sliderTo: 75,
        caption: {
          vi: "Kéo tỷ lệ điện mặt trời áp mái / PPA từ 30% lên 75% để giảm mạnh phát thải Scope 2.",
          en: "Dragging rooftop solar / PPA share from 30% to 75% to cut Scope 2 emissions.",
        },
        durationMs: 1400,
        waitTimeoutMs: 4000,
      },
      {
        id: "mitigation-drag-recycled",
        type: "drag-slider",
        selectors: ["#whatif-recycledFiberSharePct"],
        sliderFrom: 25,
        sliderTo: 65,
        caption: {
          vi: "Tăng tỷ lệ sợi tái chế từ 25% lên 65% để tối ưu cường độ PCF sản phẩm.",
          en: "Increasing recycled fiber share from 25% to 65% to lower product PCF intensity.",
        },
        durationMs: 1400,
        waitTimeoutMs: 4000,
      },
      {
        id: "mitigation-spotlight-results",
        type: "spotlight",
        selectors: ['[data-demo-target="whatif-results"]', '[data-demo-target="whatif-panel"]'],
        caption: {
          vi: "Kết quả dự phóng cập nhật tức thì: tổng tCO₂e giảm, PCF mới, trạng thái hạn ngạch BC-06 và mục tiêu BC-07.",
          en: "Projected impact updates live: reduced tCO₂e, improved PCF, BC-06 quota surplus, and BC-07 target progress.",
        },
        durationMs: 2200,
        waitTimeoutMs: 4000,
      },
    ],
  },
  {
    id: "report-builder",
    index: 5,
    route: "/demo/report-builder",
    title: {
      vi: "Trình tạo Báo cáo AI (PDF & Excel)",
      en: "AI Report Builder (PDF & Excel)",
    },
    summary: {
      vi: "Chạy quy trình quét dữ liệu 6 bước và xem trước báo cáo PDF đánh giá cùng bảng tính Excel đối soát.",
      en: "Run the 6-step data audit scan and preview both the AI PDF narrative and Excel workbook.",
    },
    actions: [
      {
        id: "report-spotlight-sample",
        type: "spotlight",
        selectors: ['[data-demo-target="report-sample-toggle"]', "#ai-use-sample"],
        caption: {
          vi: "Báo cáo BC-01 đã sẵn sàng với chế độ dữ liệu mẫu chuẩn kiểm kê.",
          en: "BC-01 report is pre-configured with verified sample inventory data.",
        },
        durationMs: 1400,
        waitTimeoutMs: 5000,
      },
      {
        id: "report-click-create",
        type: "click",
        selectors: ['[data-demo-target="report-create-btn"]'],
        caption: {
          vi: "Nhấn Tạo báo cáo để khởi chạy quy trình quét 6 bước và sinh bộ hồ sơ PDF + XLSX.",
          en: "Clicking Generate Report to launch the 6-step audit scan and build PDF + XLSX files.",
        },
        durationMs: 800,
        waitTimeoutMs: 4000,
      },
      {
        id: "report-wait-scan",
        type: "wait-for-target",
        selectors: [
          '[data-demo-target="report-scan-steps"]',
          'ol[aria-label="Các bước quét dữ liệu"]',
        ],
        caption: {
          vi: "Hệ thống đang quét 6 bước: phạm vi, thu thập, đối soát, hệ số phát thải, AI đánh giá và kiểm tra phát hành.",
          en: "Running 6-step scan: scope, collection, reconciliation, emission factors, AI narrative, and release checks.",
        },
        durationMs: 1800,
        waitTimeoutMs: 4000,
        optional: true,
      },
      {
        id: "report-wait-preview-pdf",
        type: "wait-for-target",
        selectors: ['[data-demo-target="report-preview-dialog"]', '[role="dialog"]'],
        caption: {
          vi: "Xem trước trực tiếp tệp PDF báo cáo AI cùng 4 chỉ báo kiểm tra trước phát hành.",
          en: "Live PDF preview opens alongside the 4 pre-release verification tiles.",
        },
        durationMs: 2000,
        waitTimeoutMs: 8000,
      },
      {
        id: "report-spotlight-pdf-tab",
        type: "spotlight",
        selectors: ['[data-demo-target="report-tab-pdf"]'],
        caption: {
          vi: "Tab PDF hiển thị phần đánh giá và khuyến nghị do AI biên soạn từ số liệu thực.",
          en: "PDF tab displays AI-authored narrative and recommendations grounded in ledger figures.",
        },
        durationMs: 1400,
        waitTimeoutMs: 3000,
        optional: true,
      },
      {
        id: "report-click-xlsx-tab",
        type: "click",
        selectors: ['[data-demo-target="report-tab-xlsx"]'],
        caption: {
          vi: "Chuyển sang tab Excel để đối chiếu từng bảng tính số liệu gốc.",
          en: "Switching to the Excel tab to inspect every underlying calculation sheet.",
        },
        durationMs: 1400,
        waitTimeoutMs: 4000,
      },
      {
        id: "report-spotlight-xlsx-preview",
        type: "spotlight",
        selectors: ['[data-demo-target="report-preview-dialog"]', '[role="dialog"]'],
        caption: {
          vi: "Hoàn tất chu trình khép kín: mọi con số trong PDF đều đối chiếu 1-1 với tệp Excel xuất khẩu.",
          en: "Closed-loop complete: every figure in the PDF traces 1-to-1 to the exportable Excel workbook.",
        },
        durationMs: 2200,
        waitTimeoutMs: 4000,
      },
    ],
  },
];

export function getAutoPlayStage(index: number): AutoPlayStage | undefined {
  return AUTO_PLAY_STAGES[index];
}
