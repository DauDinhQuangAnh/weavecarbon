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
        label: {
          vi: "Biểu đồ phát thải CO₂e theo sản phẩm",
          en: "Product CO₂e Emissions Chart",
        },
        caption: {
          vi: "So sánh lượng khí thải của từng dòng sản phẩm để nhận diện nhanh mặt hàng phát thải cao nhất.",
          en: "Compares emissions across product lines so you can spot top carbon drivers immediately.",
        },
        durationMs: 2400,
        waitTimeoutMs: 5000,
      },
      {
        id: "overview-click-stage-toggle",
        type: "click",
        selectors: [
          "div.flex.rounded-lg.border.border-border > button:nth-of-type(2)",
          "div.rounded-lg.border > button:nth-of-type(2)",
        ],
        label: {
          vi: "Phân rã theo 4 giai đoạn vòng đời",
          en: "4-Stage Lifecycle Breakdown",
        },
        caption: {
          vi: "Bấm để tách rõ phát thải từ Vật liệu, Sản xuất, Vận chuyển và Đóng gói trên cùng biểu đồ.",
          en: "Click to split each bar into Materials, Production, Transport, and Packaging stages.",
        },
        durationMs: 2400,
        waitTimeoutMs: 4000,
      },
      {
        id: "overview-spotlight-kpis",
        type: "spotlight",
        selectors: [
          "div.grid.grid-cols-2.lg\\:grid-cols-4",
          "section[data-motion-reveal]",
        ],
        label: {
          vi: "Bảng chỉ số KPI & sẵn sàng xuất khẩu",
          en: "Executive KPI & Export Readiness",
        },
        caption: {
          vi: "Tóm tắt tổng tCO₂e, số SKU đã kiểm kê và mức độ sẵn sàng cho kiểm toán xuất khẩu.",
          en: "Summarizes total tCO₂e, inventoried SKUs, and readiness for export compliance audits.",
        },
        durationMs: 2400,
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
        label: {
          vi: "Sổ dữ liệu hoạt động Scope 1 & Scope 2",
          en: "Scope 1 & Scope 2 Activity Ledger",
        },
        caption: {
          vi: "Theo dõi điện năng, nhiên liệu tiêu thụ tại nhà máy kèm chỉ số chất lượng dữ liệu DQI.",
          en: "Tracks plant electricity and fuel usage alongside a live Data Quality Index (DQI).",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "activity-click-ai-intake-tab",
        type: "click",
        selectors: ['[data-demo-target="activity-tab-ai-intake"]'],
        label: {
          vi: "Tab Nhập chứng từ AI (OCR)",
          en: "AI Document Intake Tab (OCR)",
        },
        caption: {
          vi: "Chuyển sang phân hệ AI để đọc hóa đơn điện EVN / nhiên liệu thay vì nhập tay thủ công.",
          en: "Switches to AI OCR intake to read electricity and fuel bills instead of manual typing.",
        },
        durationMs: 1600,
        waitTimeoutMs: 4000,
      },
      {
        id: "activity-click-ocr-extract",
        type: "click",
        selectors: [
          '[data-demo-target="activity-ocr-extract-btn"]',
          '[data-demo-target="activity-ocr-sample-btn"]',
        ],
        label: {
          vi: "Bóc tách nhanh hóa đơn tiền điện EVN",
          en: "One-Click EVN Invoice Extraction",
        },
        caption: {
          vi: "AI tự động đọc số hóa đơn, kỳ thanh toán và sản lượng kWh để tạo bản nháp đối chiếu.",
          en: "AI extracts invoice number, billing month, and kWh usage into a review draft.",
        },
        durationMs: 1700,
        waitTimeoutMs: 4000,
      },
      {
        id: "activity-spotlight-ocr-result",
        type: "spotlight",
        selectors: ['[data-demo-target="activity-ocr-result"]'],
        label: {
          vi: "Bảng đối chiếu Split-View trước khi ghi sổ",
          en: "Split-View Review Before Posting",
        },
        caption: {
          vi: "Hiển thị kỳ 2026-11, 38.500 kWh và độ tin cậy 96% để kiểm tra lại trước khi lưu chính thức.",
          en: "Shows period 2026-11, 38,500 kWh, and 96% confidence for human review before posting.",
        },
        durationMs: 2500,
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
        label: {
          vi: "Tóm tắt danh mục sản phẩm (SKU)",
          en: "SKU Portfolio Status Strip",
        },
        caption: {
          vi: "Cho biết tổng số sản phẩm, bản nháp đang bổ sung và hồ sơ PCF đã xuất bản.",
          en: "Shows total SKUs, drafts in progress, and published carbon footprint profiles.",
        },
        durationMs: 1900,
        waitTimeoutMs: 5000,
      },
      {
        id: "products-click-filter-chip",
        type: "click",
        selectors: [
          "main div.flex.flex-wrap > span[aria-hidden] ~ button[aria-pressed]:nth-of-type(7)",
          "main div.flex.flex-wrap > span[aria-hidden] ~ button[aria-pressed]:nth-of-type(5)",
        ],
        label: {
          vi: "Bộ lọc mức sẵn sàng kiểm toán",
          en: "Audit-Readiness Quality Filter",
        },
        caption: {
          vi: "Lọc nhanh nhóm sản phẩm theo mức độ tin cậy dữ liệu: Audit-ready, Pre-audit hoặc Ước tính.",
          en: "Filters SKUs by data reliability tier: Audit-ready, Pre-audit, or Estimate.",
        },
        durationMs: 1600,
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
        label: {
          vi: "Mở lại toàn bộ danh mục SKU",
          en: "Restore Full SKU Catalog",
        },
        caption: {
          vi: "Hiển thị lại tất cả sản phẩm để so sánh phát thải giữa các nhóm hàng.",
          en: "Brings back every product line to compare footprints side by side.",
        },
        durationMs: 1300,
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
        label: {
          vi: "Thẻ hồ sơ carbon sản phẩm (PCF)",
          en: "Product Carbon Footprint Card",
        },
        caption: {
          vi: "Thể hiện tỷ lệ nguyên liệu, tổng kg CO₂e/tấn sản phẩm và thanh điểm tin cậy dữ liệu.",
          en: "Displays material mix, total kg CO₂e per unit, and data confidence bar at a glance.",
        },
        durationMs: 2500,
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
        label: {
          vi: "Bảng thu thập dữ liệu Scope 3",
          en: "Scope 3 Supplier Data Ledger",
        },
        caption: {
          vi: "Quản lý yêu cầu gửi tới nhà cung ứng nguyên liệu đầu vào và theo dõi tiến độ phản hồi.",
          en: "Tracks upstream material emissions requests and supplier response status.",
        },
        durationMs: 1900,
        waitTimeoutMs: 5000,
      },
      {
        id: "suppliers-click-esg",
        type: "click",
        selectors: [
          '[data-demo-target="suppliers-esg-btn"]',
          "tbody tr:first-child td:nth-child(3) button",
        ],
        label: {
          vi: "Sàng lọc rủi ro ESG tự động",
          en: "Automated ESG Risk Screening",
        },
        caption: {
          vi: "Bấm để xem đánh giá ESG và cường độ carbon ước tính của nhà cung cấp đầu tiên.",
          en: "Opens AI-assisted ESG scoring and estimated carbon intensity for the first supplier.",
        },
        durationMs: 1500,
        waitTimeoutMs: 4000,
      },
      {
        id: "suppliers-spotlight-esg-dialog",
        type: "spotlight",
        selectors: ['[data-demo-target="suppliers-esg-dialog"]', '[role="dialog"]'],
        label: {
          vi: "Chi tiết điểm ESG & khuyến nghị",
          en: "ESG Score & Action Recommendations",
        },
        caption: {
          vi: "Tổng hợp điểm ESG, chứng chỉ môi trường, cờ rủi ro và gợi ý cải thiện chuỗi cung ứng.",
          en: "Summarizes ESG score, green certifications, risk flags, and sourcing recommendations.",
        },
        durationMs: 2600,
        waitTimeoutMs: 4000,
      },
      {
        id: "suppliers-close-esg-dialog",
        type: "click",
        selectors: ['[data-demo-target="suppliers-esg-dialog-close"]'],
        label: {
          vi: "Sang bước mô phỏng giảm phát thải",
          en: "Advance to Mitigation Simulator",
        },
        caption: {
          vi: "Đóng hộp thoại sàng lọc để thử nghiệm các phương án cắt giảm CO₂e.",
          en: "Closes the inspector before simulating decarbonization scenarios.",
        },
        durationMs: 1100,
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
        label: {
          vi: "Vận hành giảm phát thải & hạn ngạch",
          en: "Mitigation & Carbon Quota Hub",
        },
        caption: {
          vi: "Quản lý danh mục sáng kiến giảm CO₂e, đường cong chi phí MACC và hạn ngạch phát thải.",
          en: "Manages abatement initiatives, MACC cost curves, and annual emission quotas.",
        },
        durationMs: 1800,
        waitTimeoutMs: 5000,
      },
      {
        id: "mitigation-click-whatif-tab",
        type: "click",
        selectors: ['[data-demo-target="mitigation-tab-whatif"]'],
        label: {
          vi: "Tab Mô phỏng kịch bản What-If",
          en: "Interactive What-If Simulator Tab",
        },
        caption: {
          vi: "Thử nghiệm các đòn bẩy khử carbon giả định mà không làm thay đổi sổ kiểm kê chính thức.",
          en: "Tests hypothetical reduction levers safely without altering official GHG figures.",
        },
        durationMs: 1500,
        waitTimeoutMs: 4000,
      },
      {
        id: "mitigation-drag-solar",
        type: "drag-slider",
        selectors: ["#whatif-solarElectricitySharePct"],
        sliderFrom: 30,
        sliderTo: 75,
        label: {
          vi: "Đòn bẩy Điện mặt trời áp mái / PPA",
          en: "Rooftop Solar / PPA Lever",
        },
        caption: {
          vi: "Kéo tỷ lệ điện sạch từ 30% lên 75% để giảm ngay phát thải điện lưới Scope 2.",
          en: "Raises clean electricity share from 30% to 75% to cut Scope 2 grid emissions.",
        },
        durationMs: 1700,
        waitTimeoutMs: 4000,
      },
      {
        id: "mitigation-drag-recycled",
        type: "drag-slider",
        selectors: ["#whatif-recycledFiberSharePct"],
        sliderFrom: 25,
        sliderTo: 65,
        label: {
          vi: "Đòn bẩy Nguyên liệu / Sợi tái chế",
          en: "Recycled Material / Fiber Lever",
        },
        caption: {
          vi: "Tăng tỷ lệ sợi tái chế từ 25% lên 65% giúp hạ trực tiếp cường độ PCF từng sản phẩm.",
          en: "Lifts recycled fiber share from 25% to 65% to directly lower product PCF intensity.",
        },
        durationMs: 1700,
        waitTimeoutMs: 4000,
      },
      {
        id: "mitigation-spotlight-results",
        type: "spotlight",
        selectors: ['[data-demo-target="whatif-results"]', '[data-demo-target="whatif-panel"]'],
        label: {
          vi: "Kết quả dự phóng cập nhật tức thì",
          en: "Live Projected Impact Card",
        },
        caption: {
          vi: "Hiển thị ngay tổng tCO₂e giảm được, PCF mới và trạng thái hạn ngạch BC-06 chuyển sang dư.",
          en: "Shows reduced tCO₂e, new PCF intensity, and BC-06 quota flipping into surplus.",
        },
        durationMs: 2600,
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
        label: {
          vi: "Báo cáo carbon định kỳ BC-01",
          en: "BC-01 Periodic Carbon Report",
        },
        caption: {
          vi: "Cấu hình sẵn dữ liệu mẫu chuẩn kiểm kê để tạo nhanh bộ hồ sơ báo cáo doanh nghiệp.",
          en: "Pre-loaded with verified sample inventory data for instant report generation.",
        },
        durationMs: 1800,
        waitTimeoutMs: 5000,
      },
      {
        id: "report-click-create",
        type: "click",
        selectors: ['[data-demo-target="report-create-btn"]'],
        label: {
          vi: "Khởi tạo đồng thời PDF & Excel",
          en: "Generate PDF & Excel Together",
        },
        caption: {
          vi: "Bấm Tạo báo cáo để hệ thống tổng hợp số liệu và chạy kiểm tra trước khi xuất bản.",
          en: "Starts automated data compilation and pre-release quality checks.",
        },
        durationMs: 1000,
        waitTimeoutMs: 4000,
      },
      {
        id: "report-wait-scan",
        type: "wait-for-target",
        selectors: [
          '[data-demo-target="report-scan-steps"]',
          'ol[aria-label="Các bước quét dữ liệu"]',
        ],
        label: {
          vi: "Quy trình quét kiểm định 6 bước",
          en: "6-Step Data Audit Scan",
        },
        caption: {
          vi: "Tự kiểm tra phạm vi, đối soát chứng từ, hệ số phát thải và chặn lỗi trước phát hành.",
          en: "Verifies scope, evidence links, emission factors, and blockers before publishing.",
        },
        durationMs: 2000,
        waitTimeoutMs: 4000,
        optional: true,
      },
      {
        id: "report-wait-preview-pdf",
        type: "wait-for-target",
        selectors: ['[data-demo-target="report-preview-dialog"]', '[role="dialog"]'],
        label: {
          vi: "Xem trước báo cáo & 4 chỉ báo kiểm duyệt",
          en: "Live Preview & 4 Pre-Release Checks",
        },
        caption: {
          vi: "Mở ngay bản xem trước cùng kết quả Pass / Warning / Blocker ngay trên trình duyệt.",
          en: "Displays live preview alongside Pass, Warning, and Blocker readiness tiles.",
        },
        durationMs: 2300,
        waitTimeoutMs: 8000,
      },
      {
        id: "report-spotlight-pdf-tab",
        type: "spotlight",
        selectors: ['[data-demo-target="report-tab-pdf"]'],
        label: {
          vi: "Tab PDF — Phân tích & khuyến nghị AI",
          en: "PDF Tab — AI Narrative & Advice",
        },
        caption: {
          vi: "Tóm tắt xu hướng phát thải, điểm bất thường và khuyến nghị hành động cho lãnh đạo.",
          en: "Summarizes emission trends, anomalies, and executive action recommendations.",
        },
        durationMs: 1800,
        waitTimeoutMs: 3000,
        optional: true,
      },
      {
        id: "report-click-xlsx-tab",
        type: "click",
        selectors: ['[data-demo-target="report-tab-xlsx"]'],
        label: {
          vi: "Chuyển sang tab Excel đối chiếu",
          en: "Switch to Excel Reconciliation Tab",
        },
        caption: {
          vi: "Xem trực tiếp các bảng tính số liệu gốc phục vụ kiểm toán và nộp báo cáo.",
          en: "Opens underlying calculation sheets for transparent audit reconciliation.",
        },
        durationMs: 1700,
        waitTimeoutMs: 4000,
      },
      {
        id: "report-spotlight-xlsx-preview",
        type: "spotlight",
        selectors: ['[data-demo-target="report-preview-dialog"]', '[role="dialog"]'],
        label: {
          vi: "Hoàn tất chu trình khép kín 1-1",
          en: "Closed-Loop 1-to-1 Traceability",
        },
        caption: {
          vi: "Mọi con số trên báo cáo PDF đều đối chiếu khớp 1-1 với tệp Excel xuất khẩu.",
          en: "Every figure in the PDF narrative traces 1-to-1 to the exportable Excel sheets.",
        },
        durationMs: 2600,
        waitTimeoutMs: 4000,
      },
    ],
  },
];

export function getAutoPlayStage(index: number): AutoPlayStage | undefined {
  return AUTO_PLAY_STAGES[index];
}
