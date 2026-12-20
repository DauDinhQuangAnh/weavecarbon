import type { AutoPlayStage } from "./types";

const TOP_SECTION_SELECTORS = [
  "main .animate-fade-up div.grid.grid-cols-2",
  "main .animate-fade-up div.grid.grid-cols-1",
  "main .animate-fade-up section:first-of-type",
  'main .animate-fade-up [data-slot="card"]:first-of-type',
  "main .animate-fade-up > div > div:first-child",
  "main .animate-fade-up",
] as const;

const DETAIL_VISUAL_SELECTORS = [
  "main .animate-fade-up .recharts-responsive-container",
  "main .animate-fade-up table",
  "main .animate-fade-up canvas",
  "main .animate-fade-up section:nth-of-type(2)",
  'main .animate-fade-up [data-slot="card"]:nth-of-type(2)',
  "main .animate-fade-up > div > div:nth-child(2)",
  "main .animate-fade-up form",
  "main .animate-fade-up",
] as const;

export const AUTO_PLAY_STAGES: readonly AutoPlayStage[] = [
  // 1. Tổng quan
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
        durationMs: 2200,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 2. Phát thải (Nhóm Carbon)
  {
    id: "emissions",
    index: 1,
    route: "/demo/emissions",
    title: {
      vi: "Phát thải theo Scope & nhịp vận hành",
      en: "Emissions by Scope & Operating Cadence",
    },
    summary: {
      vi: "Theo dõi cơ cấu phát thải Scope 1, Scope 2, Scope 3 và biến động theo từng kỳ.",
      en: "Track Scope 1, 2, and 3 inventory shares and period-over-period trends.",
    },
    actions: [
      {
        id: "emissions-spotlight-kpis",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Tổng hợp phát thải Scope 1, 2 & 3",
          en: "Scope 1, 2 & 3 Inventory Summary",
        },
        caption: {
          vi: "Hiển thị tổng phát thải trực tiếp, điện năng mua vào và chuỗi cung ứng theo kỳ kiểm kê.",
          en: "Summarizes direct, purchased energy, and value-chain emissions for the active period.",
        },
        durationMs: 2100,
        waitTimeoutMs: 5000,
      },
      {
        id: "emissions-spotlight-breakdown",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Biểu đồ xu hướng & cơ cấu nguồn thải",
          en: "Emission Trends & Source Breakdown",
        },
        caption: {
          vi: "Giúp nhận diện nguồn phát thải chiếm tỷ trọng lớn nhất và biến động theo từng tháng.",
          en: "Highlights top emission sources and monthly variations across operations.",
        },
        durationMs: 2200,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 3. Sản phẩm (Nhóm Carbon)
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
        durationMs: 1800,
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
        durationMs: 1500,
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
        durationMs: 1200,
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
        durationMs: 2400,
        waitTimeoutMs: 5000,
      },
    ],
  },

  // 4. Quy trình (Nhóm Carbon)
  {
    id: "processes",
    index: 3,
    route: "/demo/processes",
    title: {
      vi: "Quy trình sản xuất & công đoạn",
      en: "Production Processes & Stages",
    },
    summary: {
      vi: "Theo dõi đầu vào nguyên liệu, năng lượng tiêu thụ và phát thải trên từng công đoạn sản xuất.",
      en: "Inspect material inputs, energy intensity, and emissions at each manufacturing stage.",
    },
    actions: [
      {
        id: "processes-spotlight-summary",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Sơ đồ công đoạn & năng lượng đầu vào",
          en: "Process Stages & Energy Inputs",
        },
        caption: {
          vi: "Thống kê định mức điện, nhiệt và nguyên liệu trên từng bước chế biến trong nhà máy.",
          en: "Tracks electricity, heat, and raw material consumption per manufacturing step.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "processes-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Bảng chi tiết phát thải từng công đoạn",
          en: "Stage-by-Stage Emission Ledger",
        },
        caption: {
          vi: "Giúp xác định công đoạn tiêu tốn nhiều năng lượng nhất để ưu tiên tối ưu hóa.",
          en: "Pinpoints the most energy-intensive process steps for targeted optimization.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 5. Cơ sở sản xuất (Nhóm Carbon)
  {
    id: "facilities",
    index: 4,
    route: "/demo/facilities",
    title: {
      vi: "Cơ sở sản xuất & nhà máy",
      en: "Manufacturing Facilities",
    },
    summary: {
      vi: "Quản lý phát thải, độ đầy đủ dữ liệu và ranh giới kiểm kê theo từng nhà máy.",
      en: "Manage facility-level emissions, reporting boundaries, and data completeness.",
    },
    actions: [
      {
        id: "facilities-spotlight-summary",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Danh mục nhà máy & ranh giới kiểm kê",
          en: "Facility Portfolio & Boundaries",
        },
        caption: {
          vi: "Hiển thị tổng quan các cơ sở vận hành, mức phát thải và độ đầy đủ số liệu từng điểm.",
          en: "Displays all operating sites, total emissions, and site-level data completeness.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "facilities-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "So sánh hiệu suất giữa các cơ sở",
          en: "Cross-Facility Performance View",
        },
        caption: {
          vi: "Đối chiếu cường độ phát thải giữa các xưởng để phát hiện điểm cần cải thiện.",
          en: "Compares emission intensity across plants to identify improvement priorities.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 6. Tính carbon (Nhóm Carbon)
  {
    id: "carbon-calculator",
    index: 5,
    route: "/demo/carbon-calculator",
    title: {
      vi: "Máy tính phát thải CO₂e nhanh",
      en: "Quick Carbon Calculator",
    },
    summary: {
      vi: "Ước tính nhanh phát thải CO₂e theo vật liệu, quy trình sản xuất và chặng vận chuyển.",
      en: "Estimate product CO₂e instantly across materials, production, and transport.",
    },
    actions: [
      {
        id: "calculator-spotlight-inputs",
        type: "spotlight",
        selectors: [
          "main .animate-fade-up form",
          ...TOP_SECTION_SELECTORS,
        ],
        label: {
          vi: "Bảng nhập thông số vật liệu & vận chuyển",
          en: "Material & Transport Parameter Form",
        },
        caption: {
          vi: "Cho phép chọn nhanh loại vật liệu, khối lượng, năng lượng sản xuất và tuyến vận tải.",
          en: "Select material mix, weight, manufacturing energy, and shipping routes in seconds.",
        },
        durationMs: 2100,
        waitTimeoutMs: 5000,
      },
      {
        id: "calculator-spotlight-output",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Kết quả ước tính CO₂e tức thì",
          en: "Instant CO₂e Breakdown Output",
        },
        caption: {
          vi: "Tính ngay tổng phát thải và tỷ trọng từng thành phần để hỗ trợ báo giá xuất khẩu.",
          en: "Calculates total CO₂e and component shares live to support export quotes.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 7. Vận hành carbon (Nhóm Carbon)
  {
    id: "carbon-operations",
    index: 6,
    route: "/demo/carbon-operations",
    title: {
      vi: "Vận hành carbon & luồng dữ liệu",
      en: "Carbon Operations Hub",
    },
    summary: {
      vi: "Giám sát trạng thái các năng lực lõi từ thu thập số liệu đến tính toán và báo cáo.",
      en: "Monitor core carbon accounting pipelines from data collection to reporting.",
    },
    actions: [
      {
        id: "carbon-ops-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Trạng thái năng lực vận hành carbon",
          en: "Core Carbon Operations Status",
        },
        caption: {
          vi: "Theo dõi tiến độ đồng bộ dữ liệu, tính toán hệ số và trạng thái chốt kỳ kiểm kê.",
          en: "Tracks data ingestion progress, emission factor updates, and period close readiness.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "carbon-ops-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Luồng kiểm soát dữ liệu toàn doanh nghiệp",
          en: "End-to-End Carbon Data Pipeline",
        },
        caption: {
          vi: "Kết nối xuyên suốt giữa dữ liệu hoạt động, chứng từ, tính toán và phát hành báo cáo.",
          en: "Connects activity logs, evidence, calculations, and reporting into one traceable flow.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 8. Industry Packs (Nhóm Carbon)
  {
    id: "industry-packs",
    index: 7,
    route: "/demo/industry-packs",
    title: {
      vi: "Gói tiêu chuẩn ngành (Industry Packs)",
      en: "Industry Packs & Emission Factors",
    },
    summary: {
      vi: "Bộ taxonomy, trường dữ liệu và hệ số phát thải chuẩn hóa riêng cho từng ngành sản xuất.",
      en: "Pre-built sector taxonomies, field mappings, and localized emission factors.",
    },
    actions: [
      {
        id: "industry-packs-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Thư viện gói tiêu chuẩn theo ngành",
          en: "Sector-Specific Pack Library",
        },
        caption: {
          vi: "Sẵn sàng cho Dệt may, Xi măng, Thép, Nhôm, Nông sản với hệ số phát thải chuẩn quốc tế.",
          en: "Covers Textiles, Cement, Steel, Aluminum, and Agri with standard emission factors.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "industry-packs-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Ánh xạ trường dữ liệu & hệ số ngành",
          en: "Field Mapping & Factor Catalog",
        },
        caption: {
          vi: "Chuẩn hóa đơn vị đo và công thức tính ngay từ đầu, rút ngắn thời gian triển khai.",
          en: "Standardizes units and calculation formulas out of the box for rapid onboarding.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 9. Dữ liệu hoạt động (Nhóm Dữ liệu — Deep interactive AI OCR flow)
  {
    id: "activity-data",
    index: 8,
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
        durationMs: 1900,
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
        durationMs: 1500,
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
        durationMs: 1600,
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
        durationMs: 2400,
        waitTimeoutMs: 5000,
      },
    ],
  },

  // 10. Chứng từ (Nhóm Dữ liệu)
  {
    id: "evidence",
    index: 9,
    route: "/demo/evidence",
    title: {
      vi: "Kho chứng từ & nâng cấp độ tin cậy",
      en: "Evidence Vault & Reliability",
    },
    summary: {
      vi: "Lưu trữ tập trung hóa đơn, chứng nhận nguồn gốc và gắn liên kết trực tiếp với dữ liệu carbon.",
      en: "Centralize invoices, certificates, and primary proof linked directly to emissions.",
    },
    actions: [
      {
        id: "evidence-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Tổng quan chứng từ đã đính kèm",
          en: "Attached Evidence Overview",
        },
        caption: {
          vi: "Theo dõi số chứng từ đã xác thực và mức nâng cấp độ tin cậy dữ liệu kiểm kê.",
          en: "Tracks verified primary documents and how they strengthen inventory confidence.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "evidence-spotlight-list",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Danh sách hồ sơ chứng từ gốc",
          en: "Primary Document Repository",
        },
        caption: {
          vi: "Tra cứu nhanh hóa đơn điện, phiếu nhiên liệu và chứng chỉ để phục vụ kiểm toán.",
          en: "Search electricity bills, fuel logs, and supplier certificates ready for audit.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 11. Đồ thị bằng chứng (Nhóm Dữ liệu)
  {
    id: "evidence-graph",
    index: 10,
    route: "/demo/evidence-graph",
    title: {
      vi: "Đồ thị truy vết bằng chứng",
      en: "Evidence Lineage Graph",
    },
    summary: {
      vi: "Truy vết minh bạch chuỗi Hoạt động → Bằng chứng → Hệ số phát thải → Kết quả CO₂e.",
      en: "Trace every figure end-to-end: Activity → Evidence → Emission Factor → Result.",
    },
    actions: [
      {
        id: "evidence-graph-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Chuỗi truy vết dữ liệu kiểm toán",
          en: "Audit-Grade Lineage Chain",
        },
        caption: {
          vi: "Chứng minh nguồn gốc từng con số phát thải từ chứng từ đầu vào tới hệ số áp dụng.",
          en: "Proves the provenance of every CO₂e figure from source bill to emission factor.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "evidence-graph-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Sơ đồ liên kết bằng chứng & kết quả",
          en: "Interactive Evidence-to-Result Graph",
        },
        caption: {
          vi: "Kiểm toán viên có thể lần ngược ngay bản ghi còn thiếu chứng từ để yêu cầu bổ sung.",
          en: "Helps auditors spot unverified links instantly and request missing documentation.",
        },
        durationMs: 2200,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 12. Chất lượng dữ liệu (Nhóm Dữ liệu)
  {
    id: "data-quality",
    index: 11,
    route: "/demo/data-quality",
    title: {
      vi: "Chất lượng dữ liệu & DQL",
      en: "Data Quality & DQL Governance",
    },
    summary: {
      vi: "Đánh giá điểm chất lượng dữ liệu (DQL), tỷ lệ dữ liệu sơ cấp và phát hiện khoảng trống.",
      en: "Monitor Data Quality Levels (DQL), primary data share, and missing evidence gaps.",
    },
    actions: [
      {
        id: "data-quality-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Chỉ số chất lượng dữ liệu (DQL)",
          en: "Data Quality Level (DQL) Score",
        },
        caption: {
          vi: "Đo tỷ lệ dữ liệu đo trực tiếp so với ước tính để nâng chuẩn sẵn sàng kiểm toán.",
          en: "Measures primary measured data versus proxy estimates to raise audit readiness.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "data-quality-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Danh sách khoảng trống cần bổ sung",
          en: "Prioritized Data Gap Checklist",
        },
        caption: {
          vi: "Chỉ rõ mục nào thiếu chứng từ hoặc đang dùng hệ số thứ cấp để xử lý trước kỳ báo cáo.",
          en: "Flags missing bills or secondary factors so teams resolve gaps before filing.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 13. Audit Trail (Nhóm Dữ liệu)
  {
    id: "audit-trail",
    index: 12,
    route: "/demo/audit-trail",
    title: {
      vi: "Nhật ký kiểm toán (Audit Trail)",
      en: "Immutable Audit Trail",
    },
    summary: {
      vi: "Ghi nhận toàn bộ lịch sử chỉnh sửa, người thực hiện và thời điểm cập nhật số liệu.",
      en: "Chronological record of every data edit, approval, and calculation revision.",
    },
    actions: [
      {
        id: "audit-trail-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Bộ lọc lịch sử thay đổi hệ thống",
          en: "Audit Activity Filters",
        },
        caption: {
          vi: "Tra cứu theo người dùng, loại thao tác và mốc thời gian cho kiểm soát nội bộ.",
          en: "Filter logs by actor, action type, and timestamp for transparent governance.",
        },
        durationMs: 1900,
        waitTimeoutMs: 5000,
      },
      {
        id: "audit-trail-spotlight-table",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Dòng thời gian thay đổi số liệu",
          en: "Chronological Change Log",
        },
        caption: {
          vi: "Mọi cập nhật bản ghi carbon đều được lưu vết đầy đủ, không thể sửa xóa âm thầm.",
          en: "Every inventory update is timestamped and preserved for external assurance.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 14. Hộp thư công việc (Nhóm Dữ liệu)
  {
    id: "inbox",
    index: 13,
    route: "/demo/inbox",
    title: {
      vi: "Hộp thư công việc & phê duyệt",
      en: "Action Inbox & Approvals",
    },
    summary: {
      vi: "Tập trung các đầu việc cần duyệt, bổ sung chứng từ và rà soát bất thường.",
      en: "Central queue for pending approvals, missing evidence tasks, and anomaly reviews.",
    },
    actions: [
      {
        id: "inbox-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Tổng hợp việc cần xử lý ngay",
          en: "Pending Review Summary",
        },
        caption: {
          vi: "Phân loại các yêu cầu chờ duyệt, nhắc bổ sung số liệu và cảnh báo bất thường.",
          en: "Groups pending sign-offs, data requests, and anomaly alerts in one queue.",
        },
        durationMs: 1900,
        waitTimeoutMs: 5000,
      },
      {
        id: "inbox-spotlight-list",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Danh sách nhiệm vụ rà soát",
          en: "Prioritized Task Queue",
        },
        caption: {
          vi: "Phân công rõ người phụ trách và hạn xử lý để không bỏ sót chứng từ trước kỳ báo cáo.",
          en: "Assigns owners and due dates so no evidence task slips before submission.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 15. Nhà cung ứng (Nhóm Chuỗi cung ứng — Deep interactive ESG screening)
  {
    id: "suppliers",
    index: 14,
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
        durationMs: 1800,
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
        durationMs: 2500,
        waitTimeoutMs: 4000,
      },
      {
        id: "suppliers-close-esg-dialog",
        type: "click",
        selectors: ['[data-demo-target="suppliers-esg-dialog-close"]'],
        label: {
          vi: "Tiếp tục sang bản đồ Logistics",
          en: "Continue to Logistics Map",
        },
        caption: {
          vi: "Đóng hộp thoại sàng lọc để xem phát thải vận chuyển lô hàng quốc tế.",
          en: "Closes the inspector before viewing global shipment emissions.",
        },
        durationMs: 1000,
        waitTimeoutMs: 3000,
        optional: true,
      },
    ],
  },

  // 16. Logistics (Nhóm Chuỗi cung ứng)
  {
    id: "logistics",
    index: 15,
    route: "/demo/logistics",
    title: {
      vi: "Logistics & Bản đồ vận chuyển",
      en: "Global Logistics & Shipment Map",
    },
    summary: {
      vi: "Theo dõi các lô hàng xuất khẩu trên bản đồ và tính phát thải theo phương thức vận tải.",
      en: "Visualize export shipments on the map and quantify emissions by transport mode.",
    },
    actions: [
      {
        id: "logistics-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Chỉ số vận chuyển & phát thải logistics",
          en: "Logistics Emissions Summary",
        },
        caption: {
          vi: "Thống kê tổng số lô hàng, quãng đường vận tải và lượng CO₂e phát sinh khi giao hàng.",
          en: "Summarizes active shipments, total distance, and freight carbon footprint.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "logistics-spotlight-map",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Bản đồ tuyến đường & danh sách lô hàng",
          en: "Route Map & Shipment Ledger",
        },
        caption: {
          vi: "Hiển thị trực quan tuyến biển, đường bộ, hàng không để tối ưu phương thức vận tải xanh.",
          en: "Maps sea, road, and air legs to help shift freight toward lower-carbon modes.",
        },
        durationMs: 2200,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 17. Điểm nóng phát thải (Nhóm Phân tích)
  {
    id: "hotspots",
    index: 16,
    route: "/demo/hotspots",
    title: {
      vi: "Điểm nóng phát thải (Hotspots)",
      en: "Emissions Hotspots Analysis",
    },
    summary: {
      vi: "Xác định nhanh các cơ sở, hạng mục và sản phẩm đóng góp phát thải lớn nhất.",
      en: "Identify the highest-impact facilities, categories, and SKUs driving emissions.",
    },
    actions: [
      {
        id: "hotspots-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Xếp hạng nguồn phát thải lớn nhất",
          en: "Top Carbon Hotspot Ranking",
        },
        caption: {
          vi: "Khoanh vùng 20% nguồn gây ra phần lớn lượng CO₂e để tập trung ngân sách giảm thải.",
          en: "Highlights the small set of sources driving most CO₂e for high-ROI reduction.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "hotspots-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Biểu đồ phân bổ điểm nóng theo hạng mục",
          en: "Category Hotspot Breakdown",
        },
        caption: {
          vi: "Trực quan hóa tỷ trọng phát thải giữa điện năng, nhiên liệu và nguyên liệu đầu vào.",
          en: "Visualizes emission shares across electricity, fuels, and purchased materials.",
        },
        durationMs: 2200,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 18. Rủi ro khí hậu (Nhóm Phân tích)
  {
    id: "climate-risk",
    index: 17,
    route: "/demo/climate-risk",
    title: {
      vi: "Rủi ro khí hậu vật lý",
      en: "Physical Climate Risk Exposure",
    },
    summary: {
      vi: "Đánh giá mức độ phơi nhiễm thiên tai, nắng nóng và ngập lụt tại nhà máy và nhà cung cấp.",
      en: "Assess heat, flood, and extreme weather exposure across facilities and suppliers.",
    },
    actions: [
      {
        id: "climate-risk-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Tổng quan mức phơi nhiễm khí hậu",
          en: "Climate Risk Exposure Overview",
        },
        caption: {
          vi: "Cảnh báo mức độ rủi ro vật lý theo vị trí địa lý của nhà máy và vùng nguyên liệu.",
          en: "Flags physical hazard levels across plant locations and key sourcing regions.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "climate-risk-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Ma trận rủi ro theo cơ sở & kịch bản",
          en: "Facility Risk & Scenario Matrix",
        },
        caption: {
          vi: "Hỗ trợ lập kế hoạch thích ứng khí hậu và đáp ứng công bố thông tin theo TCFD / ISSB.",
          en: "Supports climate adaptation planning and TCFD / ISSB disclosure readiness.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 19. Carbon Việt Nam (Nhóm Sẵn sàng)
  {
    id: "vietnam-carbon",
    index: 18,
    route: "/demo/vietnam-carbon",
    title: {
      vi: "Carbon Việt Nam & MRV (NĐ 06)",
      en: "Vietnam Carbon & Decree 06 MRV",
    },
    summary: {
      vi: "Kiểm kê khí nhà kính và báo cáo MRV tuân thủ Nghị định 06/2022/NĐ-CP tại Việt Nam.",
      en: "National GHG inventory and MRV workflow aligned with Vietnam Decree 06/2022.",
    },
    actions: [
      {
        id: "vietnam-carbon-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Trạng thái tuân thủ Nghị định 06/2022",
          en: "Vietnam Decree 06 Compliance Status",
        },
        caption: {
          vi: "Theo dõi nghĩa vụ kiểm kê KNK cấp cơ sở, mốc nộp báo cáo và hạn ngạch quốc gia.",
          en: "Tracks facility GHG reporting obligations, statutory deadlines, and quotas.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "vietnam-carbon-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Biểu mẫu kiểm kê & lộ trình MRV nội địa",
          en: "Domestic MRV Templates & Roadmap",
        },
        caption: {
          vi: "Chuẩn hóa số liệu theo biểu mẫu Bộ TN&MT giúp doanh nghiệp nộp báo cáo đúng hạn.",
          en: "Structures data to MONRE templates so companies file accurate domestic reports.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 20. Tuân thủ (Nhóm Sẵn sàng)
  {
    id: "compliance",
    index: 19,
    route: "/demo/compliance",
    title: {
      vi: "Ma trận tuân thủ thị trường",
      en: "Regulatory Compliance Matrix",
    },
    summary: {
      vi: "Đối chiếu mức đáp ứng đồng thời theo EU CBAM, CSRD, ISO 14064 và quy định trong nước.",
      en: "Map readiness simultaneously across EU CBAM, CSRD, ISO 14064, and domestic rules.",
    },
    actions: [
      {
        id: "compliance-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Tổng quan mức độ đáp ứng tiêu chuẩn",
          en: "Multi-Framework Readiness Score",
        },
        caption: {
          vi: "Hiển thị phần trăm hoàn thiện hồ sơ cho từng khung pháp lý quốc tế và nội địa.",
          en: "Shows completion rates across each international and local reporting framework.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "compliance-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Ma trận hạng mục cần hoàn tất",
          en: "Framework Requirement Matrix",
        },
        caption: {
          vi: "Chỉ rõ yêu cầu nào đã đạt và điểm nào cần bổ sung trước khi xuất khẩu sang EU.",
          en: "Pinpoints satisfied criteria and open actions before exporting to regulated markets.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 21. Xác minh (Nhóm Sẵn sàng)
  {
    id: "verification",
    index: 20,
    route: "/demo/verification",
    title: {
      vi: "Xác minh & Chuẩn bị kiểm toán",
      en: "Third-Party Verification Readiness",
    },
    summary: {
      vi: "Rà soát hồ sơ bằng chứng và chốt bộ dữ liệu sẵn sàng cho đơn vị thẩm định độc lập.",
      en: "Review evidence packages and prepare audit-ready dossiers for independent verifiers.",
    },
    actions: [
      {
        id: "verification-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Chỉ số sẵn sàng thẩm định độc lập",
          en: "Assurance Readiness Dashboard",
        },
        caption: {
          vi: "Tổng hợp số bản ghi đã rà soát nội bộ và hồ sơ còn chờ bổ sung trước khi thẩm định.",
          en: "Tracks internally reviewed records and open evidence items before verification.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "verification-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Bảng đối soát hồ sơ kiểm toán",
          en: "Verifier Review Checklist",
        },
        caption: {
          vi: "Đóng gói bằng chứng minh bạch giúp rút ngắn thời gian làm việc với đơn vị xác minh.",
          en: "Packages traceable evidence cleanly to cut external verification turnaround time.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 22. Xuất khẩu (Nhóm Sẵn sàng)
  {
    id: "export",
    index: 21,
    route: "/demo/export",
    title: {
      vi: "Xuất khẩu & Gói tuân thủ CBAM",
      en: "Export Compliance & CBAM Packs",
    },
    summary: {
      vi: "Tạo nhanh gói dữ liệu phát thải nhúng phục vụ hải quan và đối tác nhập khẩu EU/US.",
      en: "Build embedded-emissions compliance packs for customs and EU/US buyers.",
    },
    actions: [
      {
        id: "export-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Trung tâm xuất khẩu & hồ sơ thị trường",
          en: "Export Compliance Center",
        },
        caption: {
          vi: "Kiểm tra nhanh sản phẩm đủ điều kiện xuất khẩu và các thị trường yêu cầu khai báo carbon.",
          en: "Checks export-ready SKUs and target markets requiring carbon disclosures.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "export-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Gói dữ liệu xuất khẩu & chứng từ CBAM",
          en: "CBAM & Buyer Data Packages",
        },
        caption: {
          vi: "Tạo bộ hồ sơ phát thải chuẩn định dạng để gửi trực tiếp cho đối tác nhập khẩu.",
          en: "Generates standardized emissions packs ready to share with overseas buyers.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 23. Giảm phát thải & hạn ngạch (Nhóm Sẵn sàng — Deep interactive What-If live sliders)
  {
    id: "mitigation-operations",
    index: 22,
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
        selectors: ['[data-demo-target="mitigation-overview"]', "main h1"],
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
        durationMs: 1400,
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
        durationMs: 1600,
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
        durationMs: 1600,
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
        durationMs: 2500,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 24. WeaveNode (Nhóm Dữ liệu kết nối)
  {
    id: "connected-data",
    index: 23,
    route: "/demo/connected-data",
    title: {
      vi: "WeaveNode · Dữ liệu đo tự động IoT",
      en: "WeaveNode · Connected IoT Telemetry",
    },
    summary: {
      vi: "Kết nối công tơ điện thông minh, cảm biến telemetry và tự động đối soát hóa đơn.",
      en: "Connect smart meters and telemetry feeds for continuous automated reconciliation.",
    },
    actions: [
      {
        id: "weavenode-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Trạng thái thiết bị đo WeaveNode",
          en: "WeaveNode Meter Telemetry Status",
        },
        caption: {
          vi: "Hiển thị công tơ đang kết nối trực tuyến, tần suất lấy mẫu và độ khớp số liệu điện năng.",
          en: "Displays online meters, live sampling cadence, and automated utility match rates.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "weavenode-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Biểu đồ telemetry & đối soát công tơ",
          en: "Live Telemetry & Meter Reconciliation",
        },
        caption: {
          vi: "Tự động thu thập kWh theo thời gian thực để nâng chất lượng dữ liệu lên cấp sơ cấp.",
          en: "Streams real-time kWh readings to elevate inventory data to primary measured tier.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 25. Báo cáo (Nhóm Báo cáo)
  {
    id: "reports",
    index: 24,
    route: "/demo/reports",
    title: {
      vi: "Báo cáo phân tích & xu hướng giảm thải",
      en: "Emissions Analytics & Reports",
    },
    summary: {
      vi: "Phân tích hiệu quả giảm carbon theo kỳ, cơ cấu Scope và tiến độ mục tiêu doanh nghiệp.",
      en: "Analyze emission reductions over time, Scope mix, and corporate target progress.",
    },
    actions: [
      {
        id: "reports-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Bảng chỉ số hiệu quả giảm carbon",
          en: "Carbon Reduction Performance KPIs",
        },
        caption: {
          vi: "So sánh kết quả phát thải thực tế với kỳ gốc và mục tiêu giảm thải hàng năm.",
          en: "Compares actual emissions against baseline and annual decarbonization targets.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "reports-spotlight-charts",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Biểu đồ phân tích báo cáo quản trị",
          en: "Executive Reporting Analytics",
        },
        caption: {
          vi: "Trực quan hóa xu hướng phát thải theo cơ sở và danh mục để trình ban lãnh đạo.",
          en: "Visualizes trends by facility and category for board-level sustainability reviews.",
        },
        durationMs: 2100,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 26. Trình tạo Báo cáo AI (Deep interactive 6-step scan + PDF/Excel preview)
  {
    id: "report-builder",
    index: 25,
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
        durationMs: 1700,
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
        durationMs: 2200,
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
        durationMs: 1700,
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
        durationMs: 1600,
        waitTimeoutMs: 4000,
      },
      {
        id: "report-spotlight-xlsx-preview",
        type: "spotlight",
        selectors: ['[data-demo-target="report-preview-dialog"]', '[role="dialog"]'],
        label: {
          vi: "Đối chiếu 1-1 giữa PDF & Excel",
          en: "1-to-1 PDF & Excel Traceability",
        },
        caption: {
          vi: "Mọi con số trên báo cáo PDF đều đối chiếu khớp 1-1 với tệp Excel xuất khẩu.",
          en: "Every figure in the PDF narrative traces 1-to-1 to the exportable Excel sheets.",
        },
        durationMs: 2400,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 27. Gói dịch vụ
  {
    id: "billing",
    index: 26,
    route: "/demo/billing",
    title: {
      vi: "Gói dịch vụ & Năng lực hệ thống",
      en: "Subscription Plans & Billing",
    },
    summary: {
      vi: "Quản lý gói đăng ký doanh nghiệp, hạn mức sử dụng và lịch sử thanh toán.",
      en: "Manage enterprise subscription tier, seat allowances, and billing history.",
    },
    actions: [
      {
        id: "billing-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Thông tin gói doanh nghiệp hiện tại",
          en: "Active Enterprise Plan Overview",
        },
        caption: {
          vi: "Hiển thị gói đang sử dụng, hạn mức cơ sở, SKU và quyền truy cập mô-đun nâng cao.",
          en: "Shows active tier, facility/SKU limits, and unlocked compliance modules.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "billing-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "So sánh gói & nâng cấp linh hoạt",
          en: "Plan Comparison & Upgrades",
        },
        caption: {
          vi: "Cho phép mở rộng nhanh theo quy mô nhà máy và yêu cầu báo cáo CBAM / ESG.",
          en: "Scales seamlessly as facility count and CBAM / ESG reporting needs grow.",
        },
        durationMs: 2000,
        waitTimeoutMs: 4000,
      },
    ],
  },

  // 28. Cài đặt
  {
    id: "settings",
    index: 27,
    route: "/demo/settings",
    title: {
      vi: "Cài đặt hệ thống & Phân quyền",
      en: "Workspace Settings & Security",
    },
    summary: {
      vi: "Cấu hình hồ sơ doanh nghiệp, phân quyền người dùng, thông báo và bảo mật.",
      en: "Configure company profile, user roles, notifications, and enterprise security.",
    },
    actions: [
      {
        id: "settings-spotlight-top",
        type: "spotlight",
        selectors: TOP_SECTION_SELECTORS,
        label: {
          vi: "Quản trị cấu hình & phân quyền",
          en: "Workspace Configuration & Roles",
        },
        caption: {
          vi: "Quản lý thông tin doanh nghiệp, vai trò thành viên và chính sách bảo mật dữ liệu.",
          en: "Manages company metadata, role-based access control, and security policies.",
        },
        durationMs: 2000,
        waitTimeoutMs: 5000,
      },
      {
        id: "settings-spotlight-detail",
        type: "spotlight",
        selectors: DETAIL_VISUAL_SELECTORS,
        label: {
          vi: "Hoàn tất vòng trình diễn toàn nền tảng",
          en: "Full Platform Tour Complete",
        },
        caption: {
          vi: "Đã đi trọn bộ 28 màn hình WeaveCarbon — hệ thống tự quay lại Tổng quan để lặp tiếp.",
          en: "Completed all 28 WeaveCarbon screens — looping smoothly back to Overview.",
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
