# 01 — Phạm vi Sản phẩm, Kiến trúc 2 Chế độ (Workspace Modes) & Phân tầng Tính năng

> **Tài liệu nguồn chuẩn (Single Source of Truth)** cho Product Owner, BA, Engineering, QA và Kinh doanh.
> **Ngày cập nhật:** 22/12/2026
> **Thay thế cho định vị cũ** trong `.claude/migration/00_PROJECT_CONTEXT.md` (chỉ mô tả thời trang + B2C) và hợp nhất với `BE/docs/INDUSTRIAL_PLATFORM_MASTER_TRACKER.md`, `BE/docs/EXPORT_REPORT_MASTER_TRACKER.md`, và `BE/docs/superpowers/specs/2026-12-04-ai-reports-design.md`.

---

## 1. Định vị sản phẩm thống nhất

**WeaveCarbon** là nền tảng **Quản trị Dữ liệu Carbon & Chuẩn bị Hồ sơ Tuân thủ B2B** chạy trên **một lõi dữ liệu chung có truy vết bằng chứng (Evidence-backed Ledger)**, phục vụ **2 bài toán thực tế cốt lõi** của doanh nghiệp Việt Nam và chuỗi cung ứng xuất khẩu:

1. **Chế độ A — Sản phẩm & Xuất khẩu (`product_export`):**
   * **Đối tượng:** Doanh nghiệp xuất khẩu, thương hiệu (Brand), đơn vị gia công/sản xuất theo mã hàng (SKU) bán sang thị trường EU, Mỹ, Nhật, Hàn… (dệt may, nông sản chế biến, vật liệu, hàng tiêu dùng).
   * **Bài toán giải quyết:** Tính dấu chân carbon sản phẩm (PCF tham chiếu ISO 14067), thu thập dữ liệu Scope 3 từ nhà cung cấp qua Magic-Link, quản lý phát thải vận chuyển/logistics, sàng lọc yêu cầu thị trường, đóng gói bằng chứng cho buyer và xuất Báo cáo AI (`BC-01`, `BC-04`, `BC-05`, `BC-09`, `BC-10`, `BC-11`, `BC-13`, `BC-14`).

2. **Chế độ B — Nhà máy & Kiểm kê KNK (`industrial_mrv`):**
   * **Đối tượng:** Nhà máy sản xuất công nghiệp, cơ sở thuộc danh mục kiểm kê khí nhà kính bắt buộc tại Việt Nam (NĐ 06/2022/NĐ-CP, QĐ 13/2024/QĐ-TTg, QĐ 42/2026/QĐ-TTg) hoặc chuẩn bị hồ sơ CBAM (thép, xi măng, nhôm, phân bón…).
   * **Bài toán giải quyết:** Quản lý ranh giới cơ sở và quy trình, thu thập hóa đơn điện/nhiên liệu/dữ liệu hoạt động (nhập tay, OCR hóa đơn có người duyệt, nhập Excel/CSV), kiểm kê Scope 1–2–3, phát hiện điểm nóng, mô phỏng kịch bản giảm phát thải What-If, chuẩn bị Mẫu 06 (VN MRV) và xuất Báo cáo AI (`BC-01`, `BC-02`, `BC-03`, `BC-07`, `BC-08`, `BC-09`, `BC-10`).

3. **Chế độ AB — Kết hợp (`hybrid`):**
   * **Đối tượng:** Doanh nghiệp sản xuất vừa vận hành nhà máy tại Việt Nam (cần kiểm kê KNK/VN MRV) vừa trực tiếp xuất khẩu sản phẩm (cần PCF, Logistics, CBAM/Buyer dossier).
   * **Giá trị cốt lõi:** **Nhập dữ liệu hoạt động và chứng từ 1 lần duy nhất**, tái sử dụng xuyên suốt cho cả kiểm kê nhà máy lẫn hồ sơ sản phẩm xuất khẩu.

---

## 2. Cơ chế kích hoạt từ Onboarding & Cài đặt

Ngay bước **Onboarding** (`/onboarding`), doanh nghiệp chọn:
1. **Loại hình doanh nghiệp** (`business_type`): Cửa hàng trực tuyến (`shop_online`), Thương hiệu (`brand`), Nhà máy sản xuất (`factory`).
2. **Chế độ vận hành (`workspace_mode`)**:
   * `product_export` (mặc định khi chọn `shop_online` hoặc `brand`)
   * `industrial_mrv` (mặc định khi chọn `factory` chỉ bán nội địa)
   * `hybrid` (mặc định khi chọn `factory` có xuất khẩu hoặc khi muốn dùng cả 2 luồng)
3. **Ngành hàng trọng tâm (`industry`)**: Dệt may & Da giày, Nông nghiệp & Nông sản, Thép, Xi măng, Nhôm, Vật liệu xây dựng, Hóa chất & Phân bón, Khai khoáng, hoặc Sản xuất tổng hợp.

Quản trị viên công ty có thể đổi lại **Chế độ vận hành**, **Ngành hàng**, và bật/tắt **Module thí điểm (Pilot)** bất cứ lúc nào tại **Cài đặt → Hệ thống** (`/settings`).

---

## 3. Phân tầng tính năng (3 lớp rõ ràng)

Để giữ giao diện gọn, dễ dùng trong thực tế mà **không làm mất hạ tầng Backend đã đầu tư**, mọi chức năng được chia đúng 3 tầng:

| Tầng | Định nghĩa | Hiển thị trên Sidebar | Ví dụ |
|---|---|---|---|
| **Tầng 1 — Core Production** | Dùng ngay hằng ngày, có dữ liệu thật từ BE/DB, không yêu cầu phần cứng/thí điểm ngoài | **Luôn hiện** (lọc theo Mode A / B / AB), tổng cộng **7–9 mục chính** | Tổng quan, Cơ sở & Quy trình, Sản phẩm, Dữ liệu hoạt động & Chứng từ, Nhà cung ứng, Logistics, Phát thải & Giảm phát thải, Carbon VN / Xuất khẩu, Báo cáo AI, Kiểm toán, Cài đặt, Gói dịch vụ |
| **Tầng 2 — Profile Add-on** | Tính năng chuyên sâu trong các tab phụ, chỉ hiện khi đúng Mode hoặc ngành | **Nằm trong tab con**, không tạo mục menu rời | Phân bổ đa cấp (Dynamic Allocation), Đánh giá chất lượng DQL & Đề xuất hệ số, Gói bằng chứng ZIP (`/audit`), Sàng lọc CBAM |
| **Tầng 3 — Pilot / Enterprise Flag** | Đã có khung phần mềm BE/DB (`Software Pilot Baseline`) nhưng chưa đủ điều kiện vận hành đại trà (phần cứng, dữ liệu khí hậu bản quyền, kết nối hải quan) | **Ẩn mặc định**, chỉ hiện khi bật Feature Flag trong **Cài đặt → Module thí điểm** | WeaveNode IoT (`/connected-data`), Rủi ro khí hậu GIS/CMIP6 (`/climate-risk`), Industry Packs Pilot (`/industry-packs`), Bộ chứng từ XNK mở rộng `R01–R11/R17/R18` trong `/export`, Tab Hạn ngạch ETS trong `/mitigation-operations` |

### Phạm vi ngoài B2B (Out of Scope khỏi luồng chính)
* **Phân hệ B2C (`/b2c/*` — quyên góp quần áo & đổi voucher):** Không hiển thị trong hộp thoại bắt đầu và trang đăng nhập B2B mặc định; giữ route trực tiếp để không vỡ liên kết cũ cho đến khi tách thành sản phẩm cộng đồng độc lập.
* **Trang Demo nội bộ (`/demo-lab`):** Chỉ phục vụ chế độ trình diễn `/demo/*`, không hiển thị trong không gian làm việc của khách hàng thật.
* **Không tuyên bố vượt ranh giới pháp lý (Claim Safety):** WeaveCarbon là phần mềm thu thập, tính toán và chuẩn bị hồ sơ nội bộ có truy vết bằng chứng; không thay thế thẩm tra độc lập (ISO 14064-3), không tự nộp lên VNACCS/EUCDM/ICS2/CBAM Registry, và không tự cấp chứng nhận pháp lý.

---

## 4. Ma trận điều hướng theo Chế độ vận hành (Sidebar 7–9 mục)

| Nhóm / Mục menu | Route chính | Mode A (Sản phẩm & Xuất khẩu) | Mode B (Nhà máy & VN MRV) | Mode AB (Kết hợp) | Ghi chú hợp nhất |
|---|---|:---:|:---:|:---:|---|
| **Tổng quan** | `/overview` | ✓ | ✓ | ✓ | 1 dashboard gọn thay đổi theo Mode, bỏ xếp chồng 2 dashboard |
| **Sản phẩm (PCF)** | `/products` | ✓ | — | ✓ | Gộp đánh giá sản phẩm (`/assessment`), mã QR Passport (`/passport`), ước tính nhanh |
| **Cơ sở & Quy trình** | `/facilities` | — | ✓ | ✓ | Gộp `/facilities` + `/processes` thành 2 tab cùng 1 không gian |
| **Dữ liệu & Chứng từ** | `/activity-data`, `/evidence` | Chứng từ (bản gọn Hoạt động) | ✓ Đầy đủ | ✓ Đầy đủ | `/activity-data` chuyển sang 3 tab (Sổ cái · Quét OCR · Nhập Excel); DQL & Hệ số ở tab phụ |
| **Chuỗi cung ứng** | `/suppliers`, `/logistics` | ✓ NCC + Logistics | ✓ NCC | ✓ NCC + Logistics | `/suppliers` ưu tiên Magic-Link Portal; ẩn `/transport` & `/track-shipment` trùng |
| **Phát thải & Giảm phát thải** | `/emissions`, `/mitigation-operations` | — | ✓ | ✓ | Gộp `/emissions` + `/hotspots` vào 1 trang có tab; `/mitigation-operations` tách tab What-If vs Hạn ngạch (Pilot) |
| **Tuân thủ & Xuất khẩu** | `/vietnam-carbon`, `/export` | ✓ Xuất khẩu (Carbon & Thị trường) | ✓ Carbon Việt Nam (VN MRV) | ✓ Cả 2 | Bộ hồ sơ XNK sâu R01–R11 trong `/export` chỉ mở khi bật Pilot Flag |
| **Kiểm toán & Xác minh** | `/verification` | ✓ | ✓ | ✓ | Gộp Review/Lineage + Nhật ký (`/audit-trail`) + Gói ZIP (`/audit`) thành 1 cụm |
| **Báo cáo** | `/report-builder` · `/reports` | ✓ (lọc mã `BC` theo Mode) | ✓ (lọc mã `BC` theo Mode) | ✓ | Báo cáo AI `BC-01..15` làm tab chính; Xuất dữ liệu thô & Thư viện tham chiếu (không số liệu giả) làm tab phụ |
| **Hộp thư cảnh báo** | `/inbox` | ✓ | ✓ | ✓ | Chỉ dùng `ProactiveAlertsPanel` (lưu DB thật), bỏ danh sách lưu `localStorage` |
| **Gói dịch vụ & Cài đặt** | `/billing`, `/settings` | ✓ | ✓ | ✓ | `/settings` thêm thẻ cấu hình Mode, Ngành & Module Pilot |

---

## 5. Ma trận Gói dịch vụ (Đồng bộ với `lib/pricing/plans.ts`)

| Gói | Giá niêm yết | Mã BE | Đối tượng | Quyền tính năng thực tế |
|---|---|---|---|---|
| **Trial** | Miễn phí 14 ngày | `trial` | Dùng thử trải nghiệm | Nhập tối đa 5 SKU, nhập dữ liệu hoạt động & tính ước tính proxy; **khóa xuất báo cáo chính thức và hồ sơ xuất khẩu**. |
| **Starter** | 6.000.000 ₫/tháng | `standard` | 1 cơ sở / 20 SKU | Kiểm kê Scope 1–2, tải chứng từ & OCR có duyệt, bảng điều khiển năng lượng, xuất Báo cáo AI cơ bản & PDF/XLSX. |
| **Pro** | 8.000.000 ₫/tháng | `export` | Doanh nghiệp mở rộng / xuất khẩu | Không giới hạn SKU theo gói cơ bản, đa quy trình, PCF sản phẩm, Magic-Link nhà cung ứng, Logistics, hồ sơ tuân thủ thị trường & chia sẻ báo cáo có PIN. |
| **Enterprise** | Liên hệ | `enterprise` | Đa cơ sở / triển khai thí điểm sâu | Đa cơ sở, phân bổ đa cấp, Audit Pack & bảo mật SSO/OIDC/MFA nâng cao, mở khóa các **Module Pilot** (Industry Packs, WeaveNode IoT, Climate Risk, bộ XNK mở rộng) kèm hỗ trợ triển khai. |
