# 02 — Đặc tả Nghiệp vụ Từng Chức năng (Functional Specification Catalog)

> Tài liệu mô tả rõ ràng **mục đích, đối tượng sử dụng, đầu vào, cơ chế xử lý, đầu ra, nguồn AI/tất định và ranh giới pháp lý** cho từng phân hệ sau khi tinh gọn.

---

## Phân hệ 1 — Tổng quan & Điều hướng thông minh (`/overview`, `CommandPalette`)

* **Mục tiêu nghiệp vụ:** Cung cấp một màn hình khởi đầu duy nhất giúp quản lý nắm ngay tình hình phát thải, chất lượng dữ liệu và 3 việc cần xử lý tiếp theo mà không bị ngợp bởi số liệu ngoài phạm vi doanh nghiệp.
* **Người dùng:** Giám đốc nhà máy, Phụ trách ESG, Quản lý xuất khẩu.
* **Đầu vào:** Dữ liệu tổng hợp từ `/api/dashboard/overview`, `industrialCore`, `corporateGhgInventories`, `evidence`, `proactiveAlerts`.
* **Xử lý theo Mode:**
  * **Mode A (`product_export`):** Hiển thị KPI danh mục SKU, biểu đồ phát thải theo sản phẩm/tháng, mức sẵn sàng thị trường xuất khẩu, gợi ý tối ưu từ BE và thao tác nhanh (Thêm sản phẩm, Theo dõi Logistics, Tạo Báo cáo AI).
  * **Mode B (`industrial_mrv`):** Hiển thị KPI Kiểm kê nhà máy (tổng tCO₂e Scope 1–2–3, số cơ sở, độ đầy đủ chứng từ, cảnh báo dữ liệu) và biểu đồ danh mục công nghiệp.
  * **Mode AB (`hybrid`):** Cho phép chuyển nhanh giữa góc nhìn **Sản phẩm & Xuất khẩu** và **Nhà máy & Công nghiệp** bằng thanh chuyển tab gọn thay vì xếp chồng 2 dashboard dài cùng lúc.
* **Tìm nhanh (`Ctrl+K`):** Tìm kiếm trực tiếp trang hợp lệ theo Mode, mã báo cáo `BC-01..BC-15`, sản phẩm, nhà cung cấp và lô hàng qua `/api/ai-reports/workspace/search`.

---

## Phân hệ 2 — Danh mục gốc: Cơ sở & Quy trình (`/facilities`) và Sản phẩm (`/products`)

### 2.1 Cơ sở & Quy trình (`/facilities`, hợp nhất `/processes`)
* **Áp dụng:** Mode B, Mode AB.
* **Đầu vào:** Mã tham chiếu cơ sở/quy trình, tên, quốc gia, múi giờ, ghi chú ranh giới tổ chức (ISO 14064-1), loại quy trình sản xuất theo công đoạn/ngành.
* **Xử lý:** Lưu dạng **bản ghi phiên bản bất biến (immutable revision)** trong bảng `industrial_facilities` và `industrial_processes` — tạo cùng mã tham chiếu sẽ sinh revision mới mà không ghi đè lịch sử kiểm toán.
* **Hợp nhất UX:** Trang `/facilities` có 2 tab ngay trên đầu trang: **Cơ sở sản xuất** và **Quy trình sản xuất** (route `/processes` vẫn hoạt động và tự mở tab Quy trình). Tab **Phân bổ đa cấp** (tách từ `/carbon-operations`) cho phép cấu hình quy tắc phân bổ phát thải từ Cơ sở → Quy trình → Sản phẩm (`dynamicAllocation`).
* **Đầu ra:** Danh sách cơ sở/quy trình chuẩn hóa kèm số lượng hoạt động liên kết và xuất CSV.

### 2.2 Sản phẩm & Đánh giá PCF (`/products`, `/summary/[slug]`, `/passport`)
* **Áp dụng:** Mode A, Mode AB.
* **Đầu vào:** Thông tin SKU, khối lượng đơn vị, sản lượng lô, bảng nguyên vật liệu (BOM), phụ liệu, công đoạn sản xuất, nguồn năng lượng, thị trường đích và chặng vận chuyển; hỗ trợ nhập hàng loạt từ Excel (`BulkUploadModal`).
* **Xử lý:** Tính dấu chân carbon sản phẩm (Cradle-to-Gate + Gate-to-Market) bằng engine tất định (`lib/carbon/` & BE authoritative snapshots) dựa trên `factorRegistry` (DEFRA, IEA, IPCC, hệ số lưới điện VN), kèm phân tích độ không đảm bảo (p5–p95) và mức chất lượng dữ liệu.
* **Đầu ra:** Hồ sơ carbon SKU, quản lý lô sản xuất (`BatchManagementModal`), trang chi tiết `/summary/[slug]` và liên kết/mã QR công khai `/passport?id=...` (chỉ hiển thị công bố môi trường đã qua kiểm soát R18).
* **Lưu ý dọn dẹp:** Đánh giá sản phẩm (`/assessment`) mở trực tiếp dưới dạng quy trình từ `/products`; công cụ ước tính nhanh (`/carbon-calculator`) không chiếm mục menu chính mà dùng làm tiện ích phụ/công khai tại `/calculator`.

---

## Phân hệ 3 — Thu thập Dữ liệu Hoạt động & Kho Chứng từ (`/activity-data`, `/evidence`)

### 3.1 Dữ liệu hoạt động (`/activity-data`)
* **Áp dụng:** Mode B, Mode AB (Mode A dùng bản gọn cho điện/nhiên liệu nhà xưởng).
* **Tổ chức giao diện 3 tab thống nhất (thay thế kiểu xếp dọc cũ):**
  1. **Sổ cái hoạt động:** Danh sách bản ghi điện, nhiên liệu, hơi, nguyên liệu, vận tải gắn cơ sở/quy trình, cấp chất lượng `L1–L5`, mã băm `source_sha256` và cảnh báo bất thường thống kê (2.5σ / thiếu chứng từ — hiển thị trung thực là *Kiểm tra quy tắc thống kê*, không gắn mác AI giả).
  2. **Quét hóa đơn OCR (AI thật + Human-in-the-Loop):** Tải hóa đơn EVN/nhiên liệu → AI bóc tách trường dữ liệu → lưu bản nháp (`047/052`) → **bắt buộc người quản trị đối chiếu và ký xác nhận** trước khi đẩy vào sổ cái chính thức.
  3. **Nhập hàng loạt Excel/CSV (Smart Import):** Kiểm tra khô (dry-run), xuất file dòng lỗi, nạp lặp an toàn (idempotent) cho 5 nhóm dữ liệu (hóa đơn điện, nhiên liệu, hoạt động KNK, nhà cung cấp, lô hàng).
* **Tab nâng cao (Profile Add-on):** Liên kết sang **Chất lượng dữ liệu & Hệ số phát thải** (`/data-quality` — chấm DQL 5 chiều và quy trình đề xuất/duyệt hệ số tùy chỉnh).

### 3.2 Kho chứng từ (`/evidence`)
* **Áp dụng:** Tất cả Mode.
* **Đầu vào:** File PDF/ảnh hóa đơn điện, phiếu nhiên liệu, vận đơn, chứng chỉ vật liệu, tài liệu hệ số phát thải.
* **Xử lý:** Tính SHA-256 checksum tệp gốc, hỗ trợ OCR bóc tách hóa đơn điện/nhiên liệu, kiểm duyệt khóa bất biến (`locked` / `third_party_verified`), và quy trình đề xuất thăng hạng hoạt động có kiểm soát (G2-14).
* **Đầu ra:** Kho chứng từ có thể tái sử dụng để liên kết vào hoạt động, sản phẩm, kiểm kê KNK và Audit Pack ZIP.

---

## Phân hệ 4 — Chuỗi cung ứng & Logistics (`/suppliers`, `/supplier-portal/[token]`, `/logistics`)

### 4.1 Nhà cung ứng & Cổng Magic-Link (`/suppliers`)
* **Áp dụng:** Tất cả Mode.
* **Tổ chức giao diện 3 tab rõ ràng:**
  1. **Cổng Magic-Link Scope 3 (Ưu tiên chính):** Tạo liên kết dùng 1 lần có thời hạn (`/supplier-portal/[token]`) gửi cho nhà cung cấp nhập trực tiếp dữ liệu điện/nhiên liệu/phát thải mà **không cần tạo tài khoản**. Quản trị viên duyệt để ghi nhận vào dữ liệu Scope 3 (phục vụ `BC-11`).
  2. **Danh sách yêu cầu & Nhà cung ứng:** Quản lý hồ sơ nhà cung cấp, chứng từ và bộ câu hỏi thu thập dữ liệu Scope 3 chuẩn hóa (gỡ bỏ thuật toán chấm điểm ESG bằng từ khóa cứng ở FE).
  3. **Mạng lưới & Mức trọng yếu (Nâng cao / Enterprise):** Quản trị điểm cung ứng và ma trận trọng yếu carbon–khí hậu–phụ thuộc kinh doanh (G2-11).

### 4.2 Logistics & Vận chuyển (`/logistics`)
* **Áp dụng:** Mode A, Mode AB.
* **Đầu vào:** Lô hàng xuất khẩu/vận chuyển, điểm đi/đến, phương thức (đường bộ, biển, hàng không, sắt), khối lượng, khoảng cách.
* **Xử lý:** Định tuyến thực tế, tính phát thải vận chuyển theo hệ số DEFRA, hiển thị bản đồ MapLibre và mã QR theo dõi.
* **Hợp nhất:** Làm đầu mối duy nhất cho Logistics (không tách rời `/transport` và `/track-shipment` lên menu chính).

---

## Phân hệ 5 — Phân tích Phát thải & Giảm phát thải (`/emissions`, `/mitigation-operations`)

### 5.1 Phát thải & Điểm nóng (`/emissions`, hợp nhất `/hotspots`)
* **Áp dụng:** Mode B, Mode AB.
* **Đầu vào:** Các snapshot kiểm kê doanh nghiệp (`corporateGhgInventories`) có mã băm SHA-256 và phiên bản rõ ràng.
* **Xử lý:** Hiển thị thống nhất 4 tab trên cùng 1 trang: **Cơ cấu Scope 1–2–3** · **Diễn biến theo tháng** · **Cường độ phát thải** · **Điểm nóng Pareto (Top nguồn phát thải)**. Không cộng trộn Scope 3 vào tổng Scope 1 + 2; không cộng trùng các kỳ hoặc revision.
* **Làm sạch:** Gỡ bỏ các khối tư vấn/benchmark/MACC hardcode giả lập ở FE; hướng dẫn người dùng sang **Mô phỏng What-If (BE thật)** hoặc **Báo cáo AI (`BC-01`/`BC-07`)** để nhận phân tích dựa trên số liệu thật.

### 5.2 Giảm phát thải & Mô phỏng What-If (`/mitigation-operations`)
* **Áp dụng:** Mode B, Mode AB.
* **Tổ chức giao diện:**
  * **Tab 1 — Mô phỏng What-If & Sáng kiến giảm phát thải (Core):** Kéo 4 đòn bẩy khử carbon (điện mặt trời/PPA, sợi tái chế, chuyển tải biển/sắt, lò hơi sinh khối) gọi engine BE thật (`/api/ai-reports/simulations/what-if`), có cảnh báo rõ *kịch bản giả định không sửa sổ kiểm kê*, lưu thành sáng kiến & kịch bản (`KB-xx`).
  * **Tab 2 — Hạn ngạch & Tín chỉ carbon (Pilot Flag):** Chỉ hiển thị khi bật cờ `quotaAllowances` cho cơ sở thuộc diện phân bổ hạn ngạch (G2-04).

---

## Phân hệ 6 — Tuân thủ & Xuất khẩu (`/vietnam-carbon`, `/export`)

### 6.1 Carbon Việt Nam / VN MRV (`/vietnam-carbon`)
* **Áp dụng:** Mode B, Mode AB.
* **Nghiệp vụ:** Đánh giá nghĩa vụ kiểm kê theo NĐ 06/2022/NĐ-CP & QĐ 13/2024/QĐ-TTg / QĐ 42/2026/QĐ-TTg, lập kế hoạch đo đạc giám sát, liên kết snapshot kiểm kê KNK và rà soát rào cản trước khi xuất hồ sơ Mẫu 06 (phối hợp với Báo cáo AI `BC-02`).

### 6.2 Xuất khẩu & Tuân thủ thị trường (`/export`)
* **Áp dụng:** Mode A, Mode AB.
* **Phân tách 2 tầng rõ ràng:**
  * **Tầng mặc định (Core Export Carbon):** Mức sẵn sàng theo thị trường đích (EU, US, JP, KR), sàng lọc quy định áp dụng theo mã HS/CN (`R20`), quản lý chứng từ carbon theo thị trường, nghiên cứu PCF (`R12`) và xuất gói báo cáo xuất khẩu.
  * **Tầng mở rộng (Pilot Flag `extendedExportDocs`):** Bộ hồ sơ chứng từ thương mại & hải quan chuyên sâu `R01–R11`, `R17`, `R18` (Commercial Invoice, Packing List, Carrier Docs, VNACCS, EUCDM, ICS2, EVFTA, Textile Fibre Label, GPSR, REACH SVHC, EPR, Green Claims). Mặc định thu gọn/ẩn kèm ghi chú trạng thái Pilot và hướng dẫn bật tại Cài đặt để không làm quá tải người dùng SME.

---

## Phân hệ 7 — Trung tâm Báo cáo (`/report-builder`, `/reports`, `/reports/registry`)

* **Tab 1 — Báo cáo AI (`BC-01..BC-15`, `/report-builder` — Core chính):**
  * Cơ chế chuẩn 2 tệp: **XLSX số liệu do hệ thống tính** + **PDF đánh giá & đề xuất do Gemini AI diễn giải theo bộ câu hỏi cố định**, qua bộ lọc `guard.js` chống bịa số và cấm tuyên bố pháp lý/chứng nhận.
  * Tự động **lọc ưu tiên theo Workspace Mode** (vẫn có nút "Xem tất cả 15 mẫu" nếu cần).
  * Hỗ trợ xem trước trực tiếp (PDF + XLSX), so sánh 2 kỳ, đặt lịch tự động tháng/quý, và tạo **Link chia sẻ có PIN & Watermark** (`/share/ai-report/[token]`).
* **Tab 2 — Xuất dữ liệu thô & Hồ sơ đã lưu (`/reports`):**
  * Xuất dataset CSV/XLSX (không qua AI), bảng kiểm kê GHG doanh nghiệp, và sàng lọc sơ bộ CBAM (chỉ cho hàng thuộc Phụ lục I).
* **Tab 3 — Thư viện Pháp lý & Thị trường (`/reports/registry`):**
  * **Chỉ dùng làm thư viện tra cứu quy định và căn cứ pháp lý** — tuyệt đối không hiển thị số liệu mẫu tĩnh giả làm số liệu của doanh nghiệp thật.

---

## Phân hệ 8 — Kiểm toán, Xác minh & Cảnh báo (`/verification`, `/audit-trail`, `/audit`, `/inbox`)

* **Khu vực Kiểm toán & Xác minh (`/verification` — có thanh tab chuyển nhanh):**
  1. **Rà soát & Truy vết bằng chứng (`/verification`):** Truy vết hoạt động → cơ sở → quy trình → chứng từ SHA-256 → ghi nhận quyết định review có danh tính (bắt buộc chứng từ đã khóa mới được duyệt).
  2. **Nhật ký thay đổi (`/audit-trail`):** Lịch sử thao tác toàn hệ thống có lọc theo người dùng/đối tượng.
  3. **Gói bằng chứng kiểm toán (`/audit` — R14):** Đóng gói ZIP bất biến, kiểm tra độ phủ chứng từ theo từng dòng tính, tạo link chia sẻ có ký số cho bên xác minh độc lập.
* **Hộp thư cảnh báo chủ động (`/inbox`):**
  * Chạy hoàn toàn trên **Proactive Alerts API (BE thật)** quét chứng từ sắp hết hạn, yêu cầu NCC quá hạn, và cảnh báo thiết bị (khi bật WeaveNode). Không dùng trạng thái task cục bộ trên `localStorage`.

---

## Phân hệ 9 — Hệ thống, Bảo mật, Gói dịch vụ & Module Pilot (`/settings`, `/billing`, Pilot Flags)

* **Cài đặt (`/settings`):** Thông tin cá nhân, Thông tin công ty + **Cấu hình Chế độ vận hành (Mode A/B/AB), Ngành hàng & Công tắc Module thí điểm (Pilot)**, Quản lý thành viên (RBAC), Thông báo, Bảo mật Enterprise (TOTP MFA, OIDC validation, key/incident ledger — ẩn bớt phần nâng cao với gói thấp), Cấu hình AI (`/settings/ai`).
* **Gói dịch vụ (`/billing`):** Hiển thị hạn mức thực tế, trạng thái Trial/Starter/Pro/Enterprise và thanh toán VNPAY.
* **Module Pilot (tắt mặc định, bật bằng Feature Flag):**
  * **WeaveNode IoT (`/connected-data`):** Quản lý thiết bị ký Ed25519, phân cấp sub-meter, đối soát công tơ và bản cập nhật firmware có ký số.
  * **Rủi ro khí hậu (`/climate-risk`):** Sổ cái vị trí cơ sở & đánh giá hiểm họa khí hậu theo chuẩn TCFD/IFRS S2 (khi có nguồn dữ liệu khí hậu chính thức).
  * **Industry Packs Pilot (`/industry-packs`):** Biểu mẫu tính thí điểm chuyên ngành cho 7 nhóm công nghiệp.
