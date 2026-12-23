# TÀI LIỆU BÀN GIAO DỰ ÁN WEAVECARBON (PROJECT HANDOVER)

- **Ngày chốt bàn giao:** 23/12/2026
- **Trạng thái kho mã nguồn:** Cả 3 repository (`BE`, `FE`, `rag`) đều đang sạch (`clean working tree`), đồng bộ trên nhánh `main`.
- **Mục đích tài liệu:** Tổng hợp đầy đủ hiện trạng thực tế của toàn bộ hệ thống WeaveCarbon và lịch sử các phần đã cập nhật đến thời điểm bàn giao, giúp người tiếp nhận nắm trọn dự án nhanh chóng để tự vận hành hoặc tự định hướng phát triển tiếp theo.

---

## 1. Tổng quan Dự án & Định vị Hiện tại

**WeaveCarbon** là nền tảng **Quản trị Dữ liệu Carbon & Chuẩn bị Hồ sơ Tuân thủ B2B** chạy trên một lõi dữ liệu chung có truy vết bằng chứng (*Evidence-backed Ledger*), vận hành tại tên miền production `https://weavecarbon.com`.

Từ đợt hợp nhất ngày 22–23/12/2026, sản phẩm chạy theo kiến trúc **2 Chế độ vận hành (Workspace Modes)** + **1 Chế độ kết hợp**, cấu hình ngay tại `/onboarding` và thay đổi bất cứ lúc nào tại `/settings`:

1. **Mode A — Sản phẩm & Xuất khẩu (`product_export`):** Dành cho thương hiệu, nhà xuất khẩu theo SKU (PCF tham chiếu ISO 14067, QR Passport, Magic-Link nhà cung ứng Scope 3, Logistics, sàng lọc thị trường EU/US/JP/KR, Báo cáo AI).
2. **Mode B — Nhà máy & Kiểm kê KNK (`industrial_mrv`):** Dành cho nhà máy công nghiệp kiểm kê KNK tại Việt Nam (NĐ 06/2022/NĐ-CP, QĐ 13/2024/QĐ-TTg, QĐ 42/2026/QĐ-TTg, Mẫu 06 VN MRV, OCR hóa đơn có người duyệt, Scope 1–2–3, What-If, sàng lọc CBAM).
3. **Mode AB — Kết hợp (`hybrid`):** Nhập dữ liệu hoạt động & chứng từ 1 lần, tái sử dụng xuyên suốt cho cả kiểm kê nhà máy và hồ sơ sản phẩm xuất khẩu.

Ngoài ra, dự án có **3 tầng tính năng** rõ ràng:
- **Tầng 1 (Core Production):** Luôn hiển thị trên Sidebar (gọn còn **7–9 mục** tùy Mode).
- **Tầng 2 (Profile Add-on):** Nằm trong tab con (Phân bổ đa cấp, DQL 5 chiều & Hệ số, Audit Pack ZIP, Sàng lọc CBAM).
- **Tầng 3 (Pilot / Enterprise Flags):** Ẩn mặc định, chỉ mở khi bật công tắc trong **Cài đặt → Module thí điểm** (`weavenode`, `climateRisk`, `industryPacks`, `extendedExportDocs`, `quotaAllowances`).

> **Nguyên tắc pháp lý đang áp dụng (`Calculated ≠ Verified`):** WeaveCarbon là phần mềm hỗ trợ thu thập, tính toán và chuẩn bị hồ sơ nội bộ có truy vết chứng từ; không thay thế đơn vị thẩm tra độc lập (ISO 14064-3), không nộp trực tiếp lên VNACCS/EUCDM/ICS2/CBAM Registry và không cấp chứng nhận pháp lý.

---

## 2. Cấu trúc Workspace & Danh sách Repository

Thư mục gốc trên máy phát triển (`E:\weavecarbon\Weavecarbon`) gồm 3 Git repository độc lập và các thư mục tài liệu/phụ trợ:

| Thành phần | Đường dẫn cục bộ | Remote GitHub | Nhánh & Commit cuối (23/12/2026) | Tổng số commit |
|---|---|---|---|---|
| **Backend API (Node.js/Express)** | `FE vs BE/BE` | `https://github.com/DauDinhQuangAnh/BE_weavecarbon.git` | `main` (`8964ca8`) | 377 |
| **Frontend Web (Next.js 16)** | `FE vs BE/FE` | `https://github.com/DauDinhQuangAnh/weavecarbon.git` | `main` (`b76d795`) | 554 |
| **RAG & AI Service (FastAPI)** | `rag` | `https://github.com/DauDinhQuangAnh/API_RAG` | `main` (`db5766e`) | 52 |

### Các thư mục & tệp khác ở cấp workspace
- `docs/product/` — **Bộ tài liệu chuẩn hóa sản phẩm mới nhất (22/12/2026)**, nên đọc đầu tiên:
  - `01_PRODUCT_SCOPE_AND_MODES.md` — Phạm vi sản phẩm, 2 chế độ vận hành, phân tầng 3 lớp, ma trận gói giá.
  - `02_FUNCTIONAL_SPEC_CATALOG.md` — Đặc tả nghiệp vụ 9 phân hệ chức năng.
  - `03_FEATURE_MATURITY_MATRIX.md` — Bảng đánh giá độ sẵn sàng thực tế & quy tắc Claim Safety (27 hạng mục).
  - `04_UX_CONSOLIDATION_AND_CLEANUP_PLAN.md` — Bản đồ hợp nhất từ 27 mục menu cũ sang 7–9 mục mới và các điểm đã dọn dẹp.
- `tasks/` — Kế hoạch & checklist triển khai gần nhất (`plan.md`, `todo.md`, `doi-chieu-tep-bao-ve.md`).
- `env/` — Bản sao mẫu cấu hình môi trường local/server cũ (tham khảo; **không** commit vào Git).
- `FE vs BE/*.bundle`, `scratch/`, `scratch_screenshots/`, `create_cto_master_docx.py`, `create_weavenode_qa_doc.py`, `push-main.cmd`, `delete-branches.cmd`, `Weave Carbon.pdf` — Các tệp backup bundle, script tiện ích và tài liệu trình chiếu cũ phục vụ quá trình phát triển trước đây (không ảnh hưởng runtime của 3 repo).

---

## 3. Kiến trúc Hệ thống & Công nghệ (Tech Stack)

```
                         ┌──────────────────────────┐
   Browser / Client ───► │  Caddy 2 Reverse Proxy   │  (HTTPS, HSTS, Security Headers)
                         └─────┬──────────────┬─────┘
                               │              │
         /* (HTML/JS/Assets)   │              │  /api/*, /health, /ready, /version
                               ▼              ▼
                 ┌───────────────────┐  ┌───────────────────────────┐
                 │  Frontend (FE)    │  │  Backend API (BE)         │
                 │  Next.js 16.3.8   │  │  Node.js + Express 4      │
                 │  React 19 + TS 5  │  │  PostgreSQL (pg) + PDFKit │
                 │  Port 3000        │  │  ExcelJS + JSZip + Gemini │
                 └───────────────────┘  │  Port 4000 (local: 4100)  │
                                        └──────┬─────────────┬──────┘
                                               │             │ Internal HTTP
                                     SQL (pg)  │             │ (X-Internal-API-Key)
                                               ▼             ▼
                                     ┌───────────────┐ ┌─────────────────────────┐
                                     │ PostgreSQL 16 │ │ RAG Service (FastAPI)   │
                                     │ 63 migrations │ │ Python 3.12 + ChromaDB  │
                                     │ (data network)│ │ vietnamese-sbert +      │
                                     └───────────────┘ │ Gemini LLM (Port 8000)  │
                                                       └─────────────────────────┘
```

> **Lưu ý bảo mật mạng:** Dịch vụ `rag` và `db` nằm hoàn toàn trong mạng nội bộ Docker (`app` / `data`), **không** expose trực tiếp ra internet qua Caddy. Mọi luồng chat/RAG từ trình duyệt đều đi qua proxy có xác thực ở Backend (`/api/chat/*`, `/api/ai-config/rag/*`) kèm header `X-Internal-API-Key`.

### 3.1 Backend (`FE vs BE/BE`)
- **Runtime & Framework:** Node.js (CommonJS), Express `4.18.2`, PostgreSQL (`pg 8.11.3`), Pino logging, Helmet, CORS, Rate Limiting (`express-rate-limit`), Swagger/OpenAPI (`swagger-jsdoc` + `swagger-ui-express`, tự xuất `openapi/openapi.json` — **304 paths / 405 operations**).
- **Xử lý tệp & tài liệu:** `pdfkit` (xuất PDF), `exceljs` (xuất/đọc XLSX), `jszip` (đóng gói Audit Pack ZIP), `multer` (upload tệp), `nodemailer` (SMTP email), Gemini API (OCR hóa đơn + viết phân tích Báo cáo AI).
- **Kiến trúc mã nguồn:** Chia theo domain trong `src/modules/` (`assessments`, `auth`, `carbon`, `evidence`, `organizations`, `products`, `reports`, `shared`, `suppliers-compliance`) kết hợp các service chuyên sâu trong `src/services/` và **39 nhóm route** đăng ký tập trung tại `src/config/apiRoutes.js`:
  - **Lõi & Tài khoản:** `/api/auth`, `/api/dashboard`, `/api/account`, `/api/subscription`, `/api/company/members`, `/api/contact`, `/api/operations`, `/api/enterprise-security`.
  - **Sản phẩm, Logistics & Xuất khẩu:** `/api/products`, `/api/product-batches`, `/api/logistics`, `/api/passport`, `/api/export`, `/api/export/markets`, `/api/eu-textile-epr`.
  - **Chứng từ, Hóa đơn & Tính Carbon:** `/api/evidence`, `/api/electricity-invoices`, `/api/fuel-invoices`, `/api/carbon-calculations`, `/api/carbon-factors`, `/api/corporate-ghg-inventories`, `/api/suppliers`, `/api/data-gaps`, `/api/audit-trail`.
  - **Nền tảng Công nghiệp (G2):** `/api/industrial-core`, `/api/data-governance`, `/api/vn-mrv`, `/api/mitigation-operations`, `/api/industry-packs`, `/api/weavenode`, `/api/climate-risk`, `/api/dynamic-allocation`, `/api/supplier-network`.
  - **Báo cáo & AI:** `/api/reports`, `/api/ai-reports` (bao gồm cả sidecar intake OCR, supplier portal, smart import, what-if, schedules, alerts, share links, workspace search/profile), `/api/chat`, `/api/ai-config`.
  - **B2C (đã tách khỏi luồng B2B chính):** `/api/b2c`, `/api/b2c-admin`.
- **Cơ sở dữ liệu:** PostgreSQL 16 với **63 file SQL migration** (`migrations/001_runtime_schema_bootstrap.sql` → `063_workspace_profile.sql`), tự chạy khi khởi động qua `npm run migrate` hoặc `npm run start:prod`.
- **Kiểm thử:** Jest (`220` file test `*.test.js`, hơn `1.630` test case), kiểm tra cú pháp, kiểm tra biên module (`architecture:check`), kiểm tra OpenAPI đồng bộ (`openapi:check`, `openapi:stale`), ESLint.

### 3.2 Frontend (`FE vs BE/FE`)
- **Framework:** Next.js `16.3.8` (App Router), React `19.2.3`, TypeScript `5`, Tailwind CSS `4`, Radix UI, Lucide Icons, Motion, Recharts, MapLibre GL `6.9.0` (tự host worker), PDF.js (`pdfjs-dist`, tự host worker), ExcelJS / `@e965/xlsx`, jsPDF, `qrcode.react`, `cmdk` (Command Palette `Ctrl+K`), `next-intl` (song ngữ VI/EN), Zod.
- **Tổ chức mã nguồn:**
  - `app/(dashboard)/*` — Toàn bộ màn hình B2B sau đăng nhập (đã hợp nhất điều hướng theo Workspace Mode).
  - `app/demo/*` — Môi trường trình diễn độc lập hoàn toàn (cả B2B & `/demo/b2c`), dùng `sessionStorage` + bộ 15 mẫu PDF/XLSX tĩnh + Tour tự động 28 trang có con trỏ ảo & lời dẫn spotlight.
  - `app/share/ai-report/[token]`, `app/supplier-portal/[token]`, `app/passport`, `app/calculator`, `app/audit` — Các route công khai/chia sẻ có kiểm soát (không yêu cầu đăng nhập tài khoản chính).
  - `app/b2c/*` — Phân hệ B2C (quyên góp quần áo & đổi voucher), đã ẩn khỏi menu/đăng nhập B2B nhưng vẫn giữ route để không vỡ link cũ.
  - `lib/apiClient/` — Điểm đi HTTP duy nhất sang BE (bắt buộc bởi script `npm run network:check`).
  - `lib/api/backend.ts` — Kiểu TypeScript tự sinh từ OpenAPI snapshot của BE (`npm run contract:sync` / `contract:check`).
  - `lib/carbon/` — Engine tính toán dấu chân carbon tất định phía client khớp chuẩn với BE.
- **Kiểm thử & Kiểm soát chất lượng:** Vitest (`142` file test), ESLint, TypeScript `tsc --noEmit`, `contract:check`, `network:check`, policy test cho performance / release evidence / pdfjs worker.

### 3.3 Dịch vụ RAG (`rag`)
- **Runtime & Framework:** Python `3.12`, FastAPI, Uvicorn, ChromaDB (lưu vector tại `db/`), local embedding tiếng Việt (`keepitreal/vietnamese-sbert`), hybrid/cross-encoder reranker (`itdainb/PhoRanker` tùy chọn), LLM Gemini (`gemini-2.5-flash` / `gemini-3.1-flash-lite-preview` kèm `GEMINI_FALLBACK_MODELS` khi gặp lỗi tạm thời/503).
- **Thành phần chính trong `API_RAG_NEW/`:**
  - `ingest_service.py` (đã tách mô-đun sang `ingest_extractors.py` + `ingest_chunking.py`) — Hỗ trợ PDF, DOCX, TXT, XLSX, Markdown.
  - `query_service.py`, `rag_pipeline.py`, `reranker.py`, `retrieval_quality.py`, `citations.py` — Truy xuất lai (vector + lexical), evidence guard chống trả lời không có căn cứ, trích dẫn ngược về chunk nguồn.
  - `extraction_service.py` — Bóc tách trường chứng từ & phân loại ảnh quyên góp.
  - `recommendation_service.py` — Gợi ý tối ưu theo công ty & sản phẩm từ kho tri thức.
  - `concurrency.py`, `operations.py`, `security.py` — Giới hạn đồng thời (bounded slots), `/health`, `/ready`, `/metrics`, xác thực `X-Internal-API-Key`.
- **Kho tri thức tuân thủ tích hợp sẵn (`knowledge_base/` — 16 tài liệu Markdown + script nạp hàng loạt `scripts/ingest_knowledge_base.py`):**
  1. `01_vietnam_ghg_policy/` — NĐ 06/2022/NĐ-CP, QĐ 13/2024/QĐ-TTg, Thông tư hướng dẫn MRV.
  2. `02_eu_cbam_regulations/` — Tổng quan CBAM, công thức $SEE_g$, mã hàng CN/HS, báo cáo quý & khấu trừ giá carbon.
  3. `03_emission_factors/` — Hệ số lưới điện VN, nhiên liệu đốt (IPCC 2006), vận tải Scope 3 (DEFRA/GLEC).
  4. `04_ghg_protocol_iso14064/` — GHG Protocol Scope 1–2–3, 5 nguyên tắc ISO 14064-1, quy tắc phân bổ đa tầng.
  5. `05_industry_guidelines/` — Cẩm nang ngành Thép, Xi măng, Dệt may.
- **Đánh giá & Kiểm thử:** `pytest` (`10` file test) và bộ benchmark không tốn phí (`evaluation/runner.py`) chạy kiểm thử hồi quy chất lượng truy xuất trên `memory`, `chroma`, và `pgvector` (có `evaluation/compose.yml`).

---

## 4. Lịch sử Các Phần Đã Được Cập Nhật (02/2026 – 23/12/2026)

Toàn bộ những gì dự án đã xây dựng và cập nhật đến thời điểm bàn giao gồm các chặng lớn sau:

### Chặng 1 — Nền tảng V1 & Kiểm toán Hóa đơn / Sản phẩm (02/2026 – 06/2026)
- Xây dựng hệ thống xác thực (Email verify, Google OAuth, JWT + Refresh Token session store `005`), phân quyền thành viên công ty (RBAC), quản lý gói dịch vụ & thanh toán VNPAY (`mock` / `sandbox` / `production`), và phân hệ B2C ban đầu (`003`).
- Xây dựng quản lý Sản phẩm SKU, BOM, Lô sản xuất (`batches`), tính dấu chân carbon sản phẩm (PCF), quản lý Logistics & bản đồ MapLibre, QR Passport công khai.
- Xây dựng Kho chứng từ có SHA-256 (`006`), hóa đơn điện & nhiên liệu (`008`), sổ tính carbon & snapshot bất biến (`009`, `013`), Factor Registry (`014`), yêu cầu nhà cung ứng, khoảng trống dữ liệu và nhật ký Audit Trail (`007`), hàng đợi background jobs (`016`).

### Chặng 2 — Luồng Xuất khẩu & Tuân thủ Quốc tế R01–R20 (07/2026 – 09/2026)
- Tái cấu trúc nợ kỹ thuật lớn trên cả BE và FE (tách god services/files, chuẩn hóa ESLint, OpenAPI, test suite, network/contract checks).
- Triển khai chuỗi migration `017`–`037` cho toàn bộ khung hồ sơ xuất khẩu & tuân thủ:
  - Hồ sơ lô hàng xuất khẩu, hóa đơn thương mại, phiếu đóng gói phân cấp container, quy trình duyệt nghiệp vụ (`017`, `018`, `021`, `022`).
  - **Audit Pack ZIP bất biến (`R14`)** có ký số chia sẻ & rà soát độ phủ chứng từ (`019`, `020`, `023`).
  - Bộ dữ liệu bàn giao vận tải & hải quan (Pilot): Carrier (`R03`), VNACCS (`R04`), EU Import (`R05`), ICS2 (`R06`), EVFTA xuất xứ (`R07`) (`024`–`029`).
  - Sàng lọc áp dụng quy định (`R20`), sổ đăng ký tuyên bố môi trường (`R18`), nhãn sợi dệt may (`R08`), hồ sơ GPSR (`R10`), REACH SVHC (`R11`), hồ sơ nghiên cứu PCF (`R12`), **Kiểm kê KNK doanh nghiệp (`R13`)**, EU Textile EPR (`R17`) (`030`–`037`).
- Hiện đại hóa toàn bộ dịch vụ RAG (M1–M3): thêm internal API key, observability, readiness check, deterministic evaluation benchmark, immutable Docker delivery qua GHCR + Trivy scan + SBOM.

### Chặng 3 — Nền tảng Công nghiệp G2 (`G2-00` → `G2-14`) (09/2026 – 10/2026)
- Triển khai chuỗi migration `038`–`052` mở rộng WeaveCarbon thành hạ tầng dữ liệu carbon công nghiệp:
  - `G2-00..01` (`038`, `039`): Registry năng lực trung thực, mô hình Cơ sở / Quy trình / Điểm đo / Hoạt động dạng phiên bản bất biến, đồ thị truy vết chứng từ & quy trình review.
  - `G2-02` (`040`): Thang chất lượng dữ liệu DQL 5 chiều (`L1`–`L5`) & quy trình đề xuất/duyệt hệ số phát thải.
  - `G2-03` (`041`): Chuẩn bị kiểm kê KNK Việt Nam & Mẫu 06 (VN MRV).
  - `G2-04` (`042`): Sáng kiến giảm phát thải, kịch bản & sổ vị thế hạn ngạch/tín chỉ.
  - `G2-05 & G2-12` (`043`, `050`): Khung Pilot Industry Packs cho 7 ngành (Thép, Xi măng, Dệt may, Nhôm, Vật liệu xây dựng, Phân bón/Hóa chất, Khai khoáng).
  - `G2-06 & G2-10` (`044`, `048`): Khung Pilot WeaveNode IoT (đăng ký thiết bị Ed25519, gói dữ liệu ký số, đối soát đồng hồ tổng/nhánh, lịch sử cập nhật firmware ký số).
  - `G2-07 & G2-11` (`045`, `049`): Khung Pilot Sàng lọc rủi ro khí hậu (TCFD/IFRS S2) và Mạng lưới nhà cung ứng + Ma trận trọng yếu carbon–khí hậu–phụ thuộc.
  - `G2-08` (`046`): Phân bổ đa cấp động (Cơ sở → Quy trình → Lô → Sản phẩm).
  - `G2-09 & G2-14` (`047`, `052`): Bóc tách AI/OCR bắt buộc con người xác nhận trường và bước thăng hạng có kiểm soát sang sổ hoạt động chính thức.
  - `G2-13` (`051`): Bảo mật Enterprise (TOTP MFA, MFA-bound session, kiểm định cấu hình OIDC, sổ khóa/sự cố/chấp nhận phát hành).

### Chặng 4 — Kho tri thức RAG, Tối ưu Mobile & Dọn dẹp Kiến trúc (11/2026 – 04/12/2026)
- Nạp 16 tài liệu quy chuẩn pháp lý & kỹ thuật vào `rag/knowledge_base/`, bổ sung cơ chế `GEMINI_FALLBACK_MODELS`, xử lý retry lỗi 503, sửa bảo mật `nltk 3.10.4`, tách nhỏ `ingest_service.py` (1005 → 372 dòng) và dọn module chết.
- Tái cấu trúc sâu FE & BE: tách gọn các file lớn (`exportShipmentService`, `reports/service`, `evidence/aiExtractor`, `routeSuggestionEngine`, `productsQueries`, `exportComplianceApi`, `logisticsApi`), dọn sạch 83 cảnh báo lint, tối ưu giao diện Mobile (card view cho bảng rộng, Weavey FAB gọn, drawer mượt).
- Nâng cấp chế độ Demo (`/demo/*`): nhúng 12 mẫu PDF thực tế, cô lập hoàn toàn `/demo/b2c` khỏi DB production, dùng `sessionStorage` + nút Reset Demo.

### Chặng 5 — Hệ thống Báo cáo AI Toàn diện (`BC-01` → `BC-15`) & Gói Nâng cấp Waves A–D (05/12/2026 – 11/12/2026)
- **Đợt 1–4 Báo cáo AI (`056`):** Hoàn thiện trọn bộ **15 loại Báo cáo AI** theo mô hình chuẩn 2 tệp (**XLSX số liệu do hệ thống tính tất định** + **PDF đánh giá & đề xuất do Gemini diễn giải** qua bộ lọc `guard.js` chống bịa số và cấm tuyên bố pháp lý/chứng nhận):

| Mã | Nhóm | Tên báo cáo |
|---|---|---|
| `BC-01` | Định kỳ | Báo cáo carbon định kỳ (tháng/quý) |
| `BC-02` | Kiểm kê KNK | Kiểm kê khí nhà kính cấp cơ sở (rá soát sẵn sàng Mẫu 06) |
| `BC-03` | Kiểm kê KNK | Kiểm kê khí nhà kính cấp doanh nghiệp (GHG Protocol / ISO 14064-1) |
| `BC-04` | Sản phẩm & lô hàng | Dấu chân carbon sản phẩm (PCF — đơn lẻ hoặc danh mục) |
| `BC-05` | Sản phẩm & lô hàng | Carbon theo lô hàng (sản xuất + các chặng vận chuyển) |
| `BC-06` | Kiểm kê KNK | Hạn ngạch & MRV (dự phóng thừa/thiếu cuối kỳ) |
| `BC-07` | Định kỳ | Lộ trình giảm phát thải (tiến độ sáng kiến & bằng chứng) |
| `BC-08` | Thị trường & CBAM | Sàng lọc & phát thải nội hàm CBAM (chỉ hàng Phụ lục I; chặn mã CN dệt may) |
| `BC-09` | Đo lường & dữ liệu | Chất lượng dữ liệu L1–L5 & khoảng trống |
| `BC-10` | Đo lường & dữ liệu | Rà soát gói bằng chứng (cho Buyer / Bên xác minh) |
| `BC-11` | Chuỗi cung ứng | Nhà cung cấp & mức độ trọng yếu Scope 3 |
| `BC-12` | Chuỗi cung ứng | Sàng lọc rủi ro khí hậu vật lý |
| `BC-13` | Sản phẩm & lô hàng | Rà soát bộ hồ sơ lô hàng xuất khẩu (đối chiếu chéo) |
| `BC-14` | Thị trường & CBAM | Tuân thủ sản phẩm theo thị trường đích (EU) |
| `BC-15` | Đo lường & dữ liệu | Vận hành WeaveNode & đối soát đo lường |

- **Thiết kế lại PDF Executive Monograph + Màn hình quét & xem trước (09–11/12/2026):**
  - Thiết kế lại toàn bộ layout PDF báo cáo AI (trang bìa chuẩn logo, thẻ thông tin, ngắt chương, dải chất lượng A–D, bảng kiểm tra trước phát hành, nguồn pháp lý) và tái sinh đủ 15 cặp mẫu PDF/XLSX cho chế độ Demo.
  - Thêm hộp thoại quét dữ liệu 6 bước bám trạng thái thật từ server + hộp thoại xem trước PDF (dùng `pdfjs-dist` tự host) & Excel trực tiếp trên web trước khi tải.
- **Gói nâng cấp Waves A–D (`057`–`061`, hoàn thành 10/12/2026):**
  - **Wave A:** Hỗ trợ song ngữ **VI/EN** đầy đủ cho cả `15/15` báo cáo (kèm `BANNED_PHRASES_EN` trong `guard.js`), ngăn xem trước kèm deep-link tới từng `GAP`, và tính năng so sánh 2 kỳ báo cáo.
  - **Wave B:** Link chia sẻ báo cáo có kiểm soát (`/share/ai-report/[token]`, băm token SHA-256, mã PIN scrypt khóa sau 5 lần sai, watermark PDF, giới hạn lượt tải, thu hồi, log bất biến), lịch tự động sinh báo cáo định kỳ theo giờ Việt Nam (`Asia/Ho_Chi_Minh`), hệ thống cảnh báo chủ động (`/inbox`), Command Palette (`Ctrl+K`) tìm nhanh toàn workspace, và Guided Goal Workflows.
  - **Wave C:** Hub nhập liệu không ma sát trên `/activity-data` (OCR hóa đơn chia đôi màn hình + bắt buộc người duyệt, Smart Excel/CSV Import 5 biểu mẫu có dry-run + xuất file dòng lỗi + nạp lặp idempotent) và **Cổng Magic-Link Nhà cung cấp** (`/supplier-portal/[token]` song ngữ VI/EN không cần tài khoản + hàng đợi quản trị viên duyệt nâng cấp `L4`).
  - **Wave D:** **Bộ mô phỏng What-If giảm phát thải** (`/mitigation-operations`) 4 đòn bẩy tính bằng engine BE thật, có gắn cờ `isHypothetical: true` và nút lưu thành kịch bản `KB-SIM-...`.

### Chặng 6 — Demo Auto-play & Đợt Tinh gọn UX / Ổn định Dữ liệu Cuối cùng (20/12/2026 – 23/12/2026)
- **Demo Auto-play 28 trang (20/12/2026):** Thêm chế độ tự động trình diễn B2B lặp liên tục qua toàn bộ 28 trang với con trỏ ảo, hộp lời dẫn spotlight nổi, thanh điều khiển tự ẩn sau 7 giây và bộ chọn nhảy nhanh từng trang.
- **Ổn định ghi dữ liệu & RAG (22/12/2026):**
  - BE `7299d67` + `062_workspace_writes.sql` + FE `4566aee`: Lưu nguyên tử (atomic) cho luồng OCR đã duyệt, Smart Import và kịch bản giảm phát thải; thực thi thật các lịch chạy báo cáo tự động; bảo toàn đơn vị gốc của nhiên liệu trong sổ kiểm kê và xuất PDF; ổn định vòng đời state Dashboard.
  - RAG `909c578`, `db5766e`: Bắt buộc kiểm tra đủ mọi store khi chạy benchmark (kèm Docker đánh giá cô lập `evaluation/compose.yml`) và sửa lỗi đọc metadata chunk cũ không làm rơi vị trí bản ghi.
- **Hợp nhất UX 2 Chế độ Workspace & Pilot Flags (22–23/12/2026):**
  - BE `46fc335`, `8964ca8` (`063_workspace_profile.sql`) + FE `b76d795`:
    - Lưu bền vững `workspaceProfile` (`mode`: `product_export` / `industrial_mrv` / `hybrid`, `industry`, `pilots`) trong DB với fallback an toàn.
    - Tinh gọn Sidebar từ **27 mục** xuống **7–9 mục** theo Mode, hợp nhất các trang trùng lặp (`/facilities` + `/processes`, `/emissions` + `/hotspots`, cụm `/verification` + `/audit-trail` + `/audit`, `/report-builder` làm đầu mối Báo cáo), đưa các module thí điểm (`weavenode`, `climateRisk`, `industryPacks`, `extendedExportDocs`, `quotaAllowances`) sau công tắc Pilot Flag trong `/settings`.
    - Gỡ bỏ các thành phần giả lập/hardcode ở FE (khối What-If hardcode cũ, nhãn "AI giả lập" cho kiểm tra rule-based, số liệu mẫu tĩnh trên `/reports/registry`, task lưu `localStorage` ở `/inbox`, nút B2C trong luồng đăng nhập B2B).
    - Sửa các đường dẫn cũ trong `workspaceService.js` và cập nhật `expected-migration` trong `backend-deploy.yml` lên `063_workspace_profile.sql`.

---

## 5. Hiện trạng Mức độ Sẵn sàng Thực tế (As-Is)

Chi tiết từng hạng mục xem trong `docs/product/03_FEATURE_MATURITY_MATRIX.md`. Tóm tắt nhanh trạng thái hiện tại:

- **Sẵn sàng dùng ngay (`Production Ready` / hỗ trợ nội bộ):**
  - Xác thực, RBAC, MFA TOTP, quản lý gói & VNPAY, Onboarding & Workspace Mode (`product_export` / `industrial_mrv` / `hybrid`).
  - Quản lý Cơ sở & Quy trình phiên bản bất biến, Kho chứng từ SHA-256 & khóa bất biến, Dữ liệu hoạt động + OCR hóa đơn có người duyệt + Smart Excel Import.
  - Nhà cung ứng & Cổng Magic-Link Scope 3, Logistics & tính phát thải DEFRA + bản đồ MapLibre.
  - Trọn bộ **15 Báo cáo AI (`BC-01..15`)** song ngữ VI/EN (XLSX + PDF + Guard + Preview + Compare + Share PIN + Schedule), Trợ lý Weavey RAG, Hộp thư Cảnh báo chủ động, Command Palette (`Ctrl+K`), Môi trường Demo tự động 28 trang.
- **Hỗ trợ nội bộ — Cần lưu ý ranh giới pháp lý (`Internal Only`):**
  - Tính PCF sản phẩm, Kiểm kê KNK Scope 1–2–3 & Điểm nóng, Mô phỏng What-If, Chuẩn bị Mẫu 06 (VN MRV), Audit Trail & Audit Pack ZIP (`R14`), Sàng lọc thị trường & CBAM (`R20`/`R19`/`R12`), Quản trị DQL 5 chiều & Hệ số. *(Đều chạy đầy đủ trên BE/DB/FE, nhưng không thay thế thẩm tra độc lập hoặc nộp trực tiếp cơ quan nhà nước/hải quan).*
- **Đã có khung phần mềm BE/DB, mặc định ẩn sau Pilot Flag (`Pilot Only`):**
  - WeaveNode IoT (`/connected-data`), Rủi ro khí hậu GIS/CMIP6 (`/climate-risk`), Industry Packs 7 ngành (`/industry-packs`), Bộ chứng từ thương mại & hải quan mở rộng `R01–R11/R17/R18` (`/export`), Tab Hạn ngạch ETS (`/mitigation-operations`), Mạng lưới trọng yếu NCC (`G2-11`), Phân bổ đa cấp (`G2-08`).
- **Ngoài phạm vi B2B / Bị chặn bởi khung pháp lý (`Out of Scope` / `Blocked`):**
  - Phân hệ B2C (`/b2c/*`) đã ẩn khỏi luồng đăng ký/đăng nhập B2B nhưng vẫn còn code & route trực tiếp.
  - EU ESPR Digital Product Passport (`R16`), PEF (`R15`), Nhãn giày dép (`R09`) chưa ban hành đầy đủ luật hướng dẫn từ EU.

---

## 6. Hướng dẫn Chạy Local & Kiểm thử

### 6.1 Yêu cầu môi trường
- **Node.js** 20+ & **npm**
- **PostgreSQL** 16 (hoặc chạy qua Docker)
- **Python** 3.12 (cho dịch vụ `rag`)

### 6.2 Khởi chạy từng dịch vụ ở local

1. **PostgreSQL:** Tạo database `weavecarbon`, cấu hình `FE vs BE/BE/.env` dựa trên `FE vs BE/BE/.env.example`.
2. **Backend (`FE vs BE/BE`):**
   ```powershell
   cd "FE vs BE\BE"
   npm install
   npm run migrate
   npm run dev        # Mặc định chạy cổng 4100 (theo .env.example) hoặc 4000
   ```
   - Kiểm tra nhanh: `GET http://localhost:4100/health`, `/ready`, `/version`, và Swagger tại `/api-docs`.
3. **RAG Service (`rag`):**
   ```powershell
   cd rag
   python -m venv .venv
   .\.venv\Scripts\activate
   pip install -r requirements.txt
   # Tạo .env từ .env.example (đặt cùng RAG_INTERNAL_API_KEY với BE)
   uvicorn API_RAG_NEW.main:app --host 0.0.0.0 --port 8000
   ```
   - Nạp kho tri thức mẫu (khi cần khởi tạo mới ChromaDB): `python scripts/ingest_knowledge_base.py`.
4. **Frontend (`FE vs BE/FE`):**
   ```powershell
   cd "FE vs BE\FE"
   npm install
   # Tạo .env.local từ .env.example (NEXT_PUBLIC_API_BASE_URL=http://localhost:4100)
   npm run dev        # Tự chạy predev copy worker MapLibre & PDF.js, mở http://localhost:3000
   ```

### 6.3 Lệnh kiểm tra chất lượng chuẩn của từng repo

- **Backend (`FE vs BE/BE`):**
  - `npm run verify` — Kiểm tra syntax, OpenAPI, OpenAPI stale, biên module (`architecture:check`), ESLint.
  - `npm run verify:full` — Chạy toàn bộ `verify` + full Jest test suite.
  - `npm run openapi:export` — Xuất lại `openapi/openapi.json` khi thay đổi API.
- **Frontend (`FE vs BE/FE`):**
  - `npm run check` — ESLint, `tsc --noEmit`, `contract:check`, `network:check`, policy tests.
  - `npm run verify:full` — Toàn bộ `check` + Vitest (`npm run test`).
  - `npm run build` — Production build Next.js.
  - `npm run contract:sync` — Đồng bộ kiểu TypeScript `lib/api/backend.ts` sau khi BE đổi OpenAPI.
- **RAG (`rag`):**
  - `python -m pytest -q` — Toàn bộ unit/security/policy tests.
  - `python -m evaluation.runner --stores memory chroma --require-stores --check` — Benchmark chất lượng truy xuất không tốn phí API.

---

## 7. Cấu hình Môi trường & Hạ tầng Deploy Production (CI/CD + VPS)

### 7.1 Kiến trúc Production trên VPS
- **Thư mục triển khai trên VPS:** `/opt/weavecarbon/FE` (chứa `docker-compose.vps.yml`, `.env.vps`, thư mục `deploy/`), `/opt/weavecarbon/BE_weavecarbon` (hoặc `BE_Carbon-main`), `/opt/weavecarbon/rag`.
- **Docker Compose (`FE vs BE/FE/docker-compose.vps.yml`):** Chạy 5 container hardened (`read_only: true`, `no-new-privileges:true`, non-root user, log rotation):
  1. `db` (`postgres:16-alpine`) — mạng `data` nội bộ, volume `postgres_data`.
  2. `be` (`ghcr.io/daudinhquanganh/be_weavecarbon`) — cổng nội bộ `4000`, volume `be_uploads`.
  3. `rag` (`ghcr.io/daudinhquanganh/api_rag`) — cổng nội bộ `8000`, volume `rag_data`, `rag_cache`.
  4. `fe` (`ghcr.io/daudinhquanganh/weavecarbon`) — cổng nội bộ `3000`.
  5. `proxy` (`caddy:2-alpine`) — mở cổng `80`/`443`, tự cấp HTTPS, route `/api/*`, `/health`, `/ready`, `/version` vào `be:4000`, còn lại vào `fe:3000`.
- **Script vận hành trên VPS (`FE vs BE/FE/deploy/`):** `redeploy-vps.sh` (hỗ trợ `--backend-only`, `--frontend-only`, `--rag-only`), `backup-db-vps.sh`, `backup-state-vps.sh`, `restore-state-drill-vps.sh`, `capture-operational-snapshot-vps.sh`. Chi tiết xem `FE vs BE/FE/deploy/CI_CD.md` và `STAGING.md`.

### 7.2 Luồng CI/CD tự động (GitHub Actions)
1. **Backend:** Push `main` → `Backend CI` pass → `Backend Deploy VPS` build Docker image + Trivy scan + kiểm tra kích thước & non-root user + đẩy GHCR (`sha-<commit>`) → SSH lên VPS cập nhật `BE_IMAGE` và chạy `redeploy-vps.sh --backend-only` (tự rollback nếu lỗi) → chạy `verify-production-release.js` xác minh đúng `RELEASE_SHA`, đúng `highestMigration` (`063_workspace_profile.sql`) và `capabilityVersion` (`G2-INDUSTRIAL-CORE-2026.09.18.9`).
2. **Frontend:** Push `main` → `Frontend CI` pass → `Frontend Deploy VPS` build image với các biến `NEXT_PUBLIC_*` + Trivy scan + đẩy GHCR → SSH lên VPS cập nhật `FE_IMAGE` và chạy `redeploy-vps.sh --frontend-only` (tự rollback nếu lỗi).
3. **RAG:** Push `main` → `security` (Gitleaks + Trivy + SBOM) → `verify` (`pytest` + benchmark trên `memory`/`chroma`/`pgvector`) → `container` (build, đo cold-start & RAM, non-root check) → `publish` GHCR → SSH lên VPS cập nhật `RAG_IMAGE` và chạy `redeploy-vps.sh --rag-only`.

### 7.3 Danh mục Biến Môi trường & Secrets cần bàn giao riêng
> **Lưu ý:** Toàn bộ giá trị thật (mật khẩu DB, API key, SSH key, secret key) **không** được ghi trong tài liệu này. Khi bàn giao cần chuyển giao riêng qua kênh bảo mật: file `.env.vps` trên VPS, các file `.env` local (nếu cần), và cấu hình **GitHub Actions Secrets / Variables** của 3 repository.

- **GitHub Secrets (chung cho 3 repo):** `DEPLOY_HOST`, `DEPLOY_PORT`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, (tùy chọn `GHCR_USERNAME`, `GHCR_TOKEN`, `NEXT_PUBLIC_MAPBOX_TOKEN`).
- **Biến lõi trên VPS (`.env.vps`):**
  - *Hệ thống & Domain:* `APP_DOMAIN`, `APP_PUBLIC_URL`, `FRONTEND_URLS`, `CORS_ORIGIN`, `AUTH_COOKIE_DOMAIN`, `TZ`.
  - *Database:* `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`.
  - *Bảo mật & Auth:* `JWT_SECRET`, `JWT_REFRESH_SECRET`, `MFA_ENCRYPTION_KEY` (bắt buộc đúng 64 ký tự hex hoặc base64 32 byte, deploy sẽ chặn nếu sai), `ANALYTICS_HMAC_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
  - *Email SMTP:* `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM`.
  - *Thanh toán VNPAY:* `VNPAY_MODE`, `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_PAY_URL`, `VNPAY_QUERYDR_URL`.
  - *AI & RAG nội bộ:* `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`, `RAG_INTERNAL_API_KEY` (tối thiểu 32 ký tự, giống nhau giữa `be` và `rag`), `RAG_REQUIRE_INTERNAL_API_KEY=true`, `HF_TOKEN` (tùy chọn tải model HuggingFace).
  - *Frontend build-time vars (GitHub Variables):* `NEXT_PUBLIC_API_BASE_URL` (`/api` trên prod), `NEXT_PUBLIC_WEAVEY_API_URL`, `NEXT_PUBLIC_RAG_API_BASE_URL`, `NEXT_PUBLIC_RAG_COLLECTION`, `NEXT_PUBLIC_MAPBOX_TOKEN`, `NEXT_PUBLIC_AUTH_DISABLED=0`.

---

## 8. Những Điểm Cần Lưu Ý Khi Tiếp Quản (Gotchas & Ghi chú Vận hành)

1. **Cơ chế Kiểm tra File Bảo vệ (`protected-pages.snapshot.json`):**
   - Trong FE có script `scripts/check-protected-pages.mjs` và danh sách hash SHA-256 tại `FE vs BE/FE/docs/protected-pages.snapshot.json` dùng để tránh sửa ngoài ý muốn các trang/service cốt lõi. Nếu sau này có sửa các tệp trong danh sách này và đã chạy qua đầy đủ bộ kiểm thử, cần cập nhật lại snapshot tương ứng (xem tiền lệ ghi trong `tasks/doi-chieu-tep-bao-ve.md` và `docs/product/04_UX_CONSOLIDATION_AND_CLEANUP_PLAN.md`).
2. **Kiểm tra Migration mới nhất trong Deploy BE:**
   - File `FE vs BE/BE/.github/workflows/backend-deploy.yml` có bước xác minh `--expected-migration "063_workspace_profile.sql"`. **Mỗi khi thêm file migration SQL mới (ví dụ `064_...`), bắt buộc phải cập nhật tên file mới đó trong `backend-deploy.yml`**, nếu không bước verify sau deploy sẽ báo lỗi.
3. **Đồng bộ OpenAPI Contract giữa BE và FE:**
   - Khi thêm/sửa endpoint trên BE, chạy `npm run openapi:export` ở BE, sau đó chạy `npm run contract:sync` ở FE để cập nhật `lib/api/backend.ts` và vượt qua `npm run contract:check`.
4. **Bộ lọc Chống bịa số Báo cáo AI (`guard.js`):**
   - File `FE vs BE/BE/src/modules/reports/ai/guard.js` kiểm tra chặt mọi câu trả lời của Gemini (tiếng Việt & tiếng Anh) so với số liệu XLSX và cấm các cụm từ tuyên bố đạt chuẩn/pháp lý. Nếu sửa prompt hoặc thêm mẫu báo cáo, chạy `tests/modules/reports/ai/` để bảo đảm không làm yếu cơ chế này.
5. **Tài liệu cũ trong repo:**
   - Hai tệp `FE vs BE/BE/CLAUDE.md` và `FE vs BE/FE/CLAUDE.md` là ghi chú bàn giao nội bộ từ đợt refactor tháng 07/2026 (đã xong từ lâu), chỉ mang tính tham khảo lịch sử.
   - Tài liệu chuẩn nhất để tra cứu hiện trạng sản phẩm nằm tại `docs/product/01..04`.
6. **Git Stash cũ ở máy local:**
   - Repository `rag` trên máy hiện tại có 1 stash cũ từ 02/04/2026 (`stash@{0}: On main: wip-pre-sync-2026-04-02`), không ảnh hưởng nhánh `main`.
7. **Quyền truy cập cần chuyển giao ngoài mã nguồn:**
   - Tài khoản quản trị GitHub (3 repo + GHCR packages), quyền SSH vào VPS production, quản trị DNS tên miền `weavecarbon.com`, tài khoản Google Cloud / Gemini API Key, Google OAuth Console, tài khoản SMTP email, tài khoản Merchant VNPAY, và tài khoản Mapbox (nếu đang dùng token riêng).
