# 04 — Lộ trình Tinh gọn UX, Hợp nhất Màn hình & Dọn dẹp Kỹ thuật

> Ghi lại toàn bộ kiến trúc hợp nhất từ trạng thái cũ (27 mục menu, 40+ route chồng chéo) sang trạng thái chuẩn (7–9 mục menu theo Mode A/B/AB, tách tầng Pilot bằng Feature Flag, gỡ bỏ AI giả lập và số liệu hardcode).

---

## 1. Bản đồ ánh xạ từ 27 mục menu cũ → Menu mới gọn theo Mode

| Mục menu cũ | Trạng thái mới | Đích đến / Ghi chú |
|---|---|---|
| `/overview` | **Giữ & hợp nhất** | 1 trang Tổng quan thích ứng theo Mode A / B / AB (bỏ xếp chồng 2 dashboard). |
| `/emissions` + `/hotspots` | **Gộp thành 1 mục** | `/emissions` có đủ 4 tab (Cơ cấu Scope · Theo tháng · Cường độ · Điểm nóng Pareto). Route `/hotspots` vẫn hoạt động (mở sẵn tab Điểm nóng). |
| `/facilities` + `/processes` | **Gộp thành 1 mục** | `/facilities` có tab chuyển nhanh `Cơ sở sản xuất` · `Quy trình sản xuất` · `Phân bổ đa cấp`. Route `/processes` vẫn hoạt động. |
| `/products` | **Giữ Core** | Hiện ở Mode A và AB. Gộp luồng đánh giá sản phẩm (`/assessment`) và QR `/passport`. |
| `/carbon-calculator` | **Gỡ khỏi sidebar** | Đã có `/calculator` ngoài public; route `/carbon-calculator` vẫn truy cập trực tiếp được nếu cần. |
| `/carbon-operations` | **Gỡ khỏi sidebar** | Trùng 80% với Cơ sở/Quy trình/Hoạt động; gỡ bỏ khối What-If hardcode (`1450/1980`); phần Phân bổ đa cấp truy cập từ tab trong `/facilities`. |
| `/industry-packs` | **Chuyển sang Pilot Flag** | Ẩn mặc định; chỉ hiện khi bật `pilots.industryPacks` trong Cài đặt. |
| `/activity-data` | **Giữ & tổ chức thành Tab** | Chuyển từ xếp dọc 2 khối sang 3 tab (`Sổ cái hoạt động` · `Quét hóa đơn OCR` · `Nhập Excel/CSV`) + liên kết tab `Chất lượng & Hệ số`. |
| `/evidence` | **Giữ Core** | Kho chứng từ SHA-256 tập trung cho tất cả Mode. |
| `/evidence-graph` + `/verification` + `/audit-trail` + `/audit` | **Gộp thành 1 cụm "Kiểm toán & Xác minh"** | Mục menu chính `/verification` với thanh tab chuyển nhanh: `Rà soát & Truy vết` · `Nhật ký thay đổi (/audit-trail)` · `Gói bằng chứng ZIP (/audit)`. Gỡ `/evidence-graph` và `/audit-trail` khỏi mục rời trên sidebar (vẫn truy cập được qua tab/link). |
| `/data-quality` | **Gỡ khỏi mục rời → Tab phụ** | Truy cập từ thanh tab trong `/activity-data` (và vẫn giữ route `/data-quality`). |
| `/inbox` | **Giữ & làm sạch** | Chỉ dùng `ProactiveAlertsPanel` (lưu DB thật); bỏ danh sách task lưu `localStorage` của `InboxClient` trên trang chính. |
| `/suppliers` | **Giữ & tổ chức thành Tab** | 3 tab: `Cổng Magic-Link Scope 3` · `Yêu cầu & Danh sách NCC` · `Mạng lưới & Trọng yếu`. Gỡ bỏ sàng lọc ESG chấm điểm bằng từ khóa cứng ở FE. |
| `/logistics` | **Giữ Core (Mode A/AB)** | Mục duy nhất cho Logistics; không đưa `/transport` và `/track-shipment` lên menu. |
| `/climate-risk` | **Chuyển sang Pilot Flag** | Ẩn mặc định; chỉ hiện khi bật `pilots.climateRisk`. |
| `/vietnam-carbon` | **Giữ Core (Mode B/AB)** | Mục tuân thủ nội địa VN MRV / Mẫu 06. |
| `/compliance` | **Gỡ khỏi mục rời** | Tránh lộ `Capability Registry` nội bộ cho khách hàng; chuyển điểm sẵn sàng vào đầu khu vực Báo cáo/Xuất khẩu (route vẫn tồn tại cho kiểm toán nội bộ). |
| `/export` | **Giữ Core (Mode A/AB) + Tách tầng** | Mặc định tập trung vào Tuân thủ thị trường, Sàng lọc áp dụng & Carbon xuất khẩu; bộ hồ sơ XNK sâu `R01–R11/R17/R18` nằm sau cờ `pilots.extendedExportDocs`. |
| `/mitigation-operations` | **Giữ Core (Mode B/AB) + Tách tab** | Tab 1: Mô phỏng What-If (BE thật) & Sáng kiến; Tab 2: Hạn ngạch ETS (ẩn sau cờ `pilots.quotaAllowances`). |
| `/connected-data` (WeaveNode) | **Chuyển sang Pilot Flag** | Ẩn mặc định; chỉ hiện khi bật `pilots.weavenode`. |
| `/reports` + `/report-builder` + `/reports/registry` | **Gữ 1 mục "Báo cáo" dẫn thẳng vào `/report-builder`** | Báo cáo AI `BC-01..15` (lọc theo Mode) làm màn hình mặc định; `/reports` làm tab Xuất dữ liệu thô; `/reports/registry` bỏ số liệu mẫu tĩnh, chỉ làm thư viện tra cứu. |
| `/billing`, `/settings` | **Giữ Core** | `/settings` thêm khu vực cấu hình Mode, Ngành và Module Pilot. |
| `/b2c/*` | **Ẩn khỏi luồng B2B** | Gỡ nút B2C khỏi hộp thoại bắt đầu và trang đăng nhập mặc định; giữ route trực tiếp `/b2c` để không vỡ liên kết cũ. |

---

## 2. Dọn dẹp các điểm giả lập & đồng bộ Backend

1. **Gỡ bỏ What-If hardcode ở `CarbonOperationsClient.tsx`** (`baseScope1 = 1450`, `baseScope2 = 1980`) — thay bằng liên kết sang `WhatIfSimulatorPanel` (BE thật).
2. **Làm sạch nhãn "AI giả lập" trên FE:**
   * Trang `/activity-data`, `/evidence-graph`, `/verification`, `/data-quality`, `/suppliers`: đổi nhãn các kiểm tra rule-based thành *"Kiểm tra quy tắc tự động"* hoặc gỡ bỏ các hộp dự thảo/chấm điểm ESG hardcode bằng từ khóa chuỗi.
   * Trang `/reports/registry`: chỉ đọc danh mục quy định pháp lý, **không hiển thị số liệu demo tĩnh** (`getIndustrialPortfolio()`) cho tài khoản thật.
   * Trang `/inbox`: dùng duy nhất `ProactiveAlertsPanel` (DB thật), không lưu trạng thái xử lý vào `localStorage`.
3. **Sửa các đường dẫn sai/cũ trong BE `workspaceService.js`:**
   * Thay `/company-setup` → `/settings`, `/track-shipment` → `/logistics`, `/vn-mrv` → `/vietnam-carbon`, `/weavenode` → `/connected-data`, `/cbam-report` → `/reports`, `/data-gap` → `/activity-data`.
   * Lưu đồng bộ `workspaceProfile` (`mode`, `industry`, `pilots`) trong `company_guided_goals` (migration `063`) với fallback tương thích ngược.

---

## 3. Chính sách cập nhật Snapshot Bảo vệ (`protected-pages.snapshot.json`)

Theo quyết định phê duyệt ngày 22/12/2026 về việc **mở khóa có kiểm soát** để hợp nhất UX:
* Không xóa bất kỳ route/API Backend nào đang được test tự động bảo vệ.
* Mọi thay đổi trên các file thuộc danh sách bảo vệ trước đây (`/overview`, `/export`, `/reports`, `/evidence`, `/audit-trail`, `/billing`, `workspaceService.js`) phải vượt qua đầy đủ bộ kiểm tra:
  * `FE`: `npm run check` (`lint`, `typecheck`, `contract:check`, `network:check`, policy tests), `npm run test` (Vitest), và `npm run build` (Next.js production build).
  * `BE`: `npm run check:syntax`, `npm run lint`, và bộ test liên quan.
* Sau khi toàn bộ kiểm tra xanh, cập nhật lại hash mới trong `FE/docs/protected-pages.snapshot.json` kèm ghi chú mốc phát hành hợp nhất UX trong `FE/docs/operations/`.
