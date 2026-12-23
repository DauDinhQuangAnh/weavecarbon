# 03 — Bảng Đánh giá Mức độ Sẵn sàng Thực tế (Feature Maturity & Claim Safety Matrix)

> **Mục đích:** Cung cấp **một sự thật duy nhất** cho đội kỹ thuật, kiểm thử, kinh doanh và ban lãnh đạo. Tuyệt đối không quảng cáo hoặc cam kết tính năng ở nhóm `Pilot Only` hoặc `Blocked` như sản phẩm `Production Ready`.
> **Ngày rà soát:** 22/12/2026 (Hợp nhất trạng thái của V1 + R01–R20 + G2-00..14 + Wave 1–4).

---

## Quy ước 4 cấp độ sẵn sàng

| Nhãn | Ý nghĩa | Quy tắc hiển thị & truyền thông |
|---|---|---|
| **Production Ready** | Đã có DB, API, UI hoàn chỉnh, test tự động pass, doanh nghiệp có thể sử dụng ngay trong vận hành thực tế (trong giới hạn phần mềm hỗ trợ nội bộ). | Hiển thị mặc định theo Workspace Mode. |
| **Internal Only** | Hữu ích để lập nháp, tự rà soát, chuẩn bị trước kiểm toán; **không phải** chứng thư pháp lý, tờ khai hải quan hay báo cáo đã thẩm tra độc lập. | Hiển thị kèm tuyên bố Claim Safety rõ ràng (`Calculated ≠ Verified`). |
| **Pilot Only (Feature Flag)** | Đã có khung phần mềm BE/DB (`Software Pilot Baseline`) nhưng còn thiếu điều kiện ngoài phần mềm (phần cứng thực tế, dữ liệu khí hậu bản quyền, phê duyệt chuyên gia ngành, kết nối broker/hải quan). | **Ẩn mặc định**; chỉ bật bằng công tắc Pilot cho khách hàng thí điểm có thỏa thuận rõ. |
| **Blocked / Out of Scope** | Chưa đủ khung pháp lý (EU delegated acts chưa ban hành) hoặc nằm ngoài định vị B2B. | Không đưa vào lộ trình bán hàng B2B hiện tại. |

---

## Bảng tổng hợp toàn hệ thống

| # | Phân hệ / Tính năng | Route / API | Mức BE & DB | Trạng thái hiện tại | Rào cản / Giới hạn còn lại |
|---|---|---|---|---|---|
| 1 | Xác thực, RBAC, MFA TOTP | `/auth/*`, `/api/auth`, `005/051` | Đầy đủ | **Production Ready** | External IdP SSO/OIDC và pentest độc lập thuộc cổng chấp nhận Enterprise. |
| 2 | Quản lý gói & thanh toán VNPAY | `/billing`, `/api/subscription` | Đầy đủ | **Production Ready** | Cần rà soát lại quyền entitlement tự động khi nâng cấp gói Enterprise. |
| 3 | Onboarding & Workspace Mode | `/onboarding`, `/settings` | Đầy đủ | **Production Ready** | Cho phép chuyển Mode A/B/AB và bật/tắt Pilot Flags theo công ty. |
| 4 | Sản phẩm SKU, BOM, Batch & PCF ước tính | `/products`, `/api/products`, `/api/product-batches` | Đầy đủ | **Internal Only** | PCF từng phần (Cradle-to-Gate + vận chuyển); cần thẩm tra bên thứ 3 (ISO 14067) trước công bố so sánh. |
| 5 | Cơ sở, Quy trình & Revision bất biến | `/facilities`, `/api/industrial-core` (`038`) | Đầy đủ | **Production Ready** | Cần thí điểm end-to-end 1 nhà máy thực tế tái sử dụng cùng sổ cái sang xuất khẩu. |
| 6 | Dữ liệu hoạt động, OCR có duyệt & Smart Import | `/activity-data`, `/api/ai-reports/intake`, `/smart-import` (`047/052/060`) | Đầy đủ | **Production Ready** | OCR không tự động ghi sổ, bắt buộc con người xác nhận; cần đánh giá độ chính xác trên tập hóa đơn thực đa nhà cung cấp. |
| 7 | Kho chứng từ SHA-256 & Khóa bất biến | `/evidence`, `/api/evidence` (`006/012`) | Đầy đủ | **Production Ready** | Khóa chứng từ nội bộ không thay thế xác minh hiện trường của bên thứ ba. |
| 8 | Nhà cung cấp & Cổng Magic-Link Scope 3 | `/suppliers`, `/supplier-portal/[token]` (`059`) | Đầy đủ | **Production Ready** | Dữ liệu NCC gửi qua Magic-Link cần quản trị viên duyệt trước khi tính vào báo cáo. |
| 9 | Mạng lưới NCC & Ma trận trọng yếu (G2-11) | `/suppliers` (tab nâng cao), `/api/supplier-network` (`049`) | Khung BE đủ | **Pilot Only** | Phụ thuộc dữ liệu NCC thực và đánh giá chuyên gia khí hậu. |
| 10 | Logistics & tính phát thải chặng vận chuyển | `/logistics`, `/api/logistics` (`055`) | Đầy đủ | **Production Ready** | Dùng hệ số DEFRA; không thay thế vận đơn chính thức của hãng tàu. |
| 11 | Kiểm kê phát thải Scope 1–2–3 & Điểm nóng | `/emissions`, `/api/corporate-ghg-inventories` (`036`) | Đầy đủ | **Internal Only** | Không cộng trộn Scope 3 vào Scope 1+2; cần bên xác minh độc lập (L5) để công bố chính thức. |
| 12 | Mô phỏng What-If & Sáng kiến giảm phát thải | `/mitigation-operations`, `/api/ai-reports/simulations` (`042/061`) | Đầy đủ | **Internal Only** | Kịch bản giả định phục vụ hoạch định; không thay đổi số liệu kiểm kê chính thức. |
| 13 | Hạn ngạch & Tín chỉ carbon (VN ETS) | `/mitigation-operations` (tab Hạn ngạch, `042`) | Khung BE đủ | **Pilot Only** | Không kết nối sàn/sổ đăng ký quốc gia; không xác lập quyền sở hữu hay giao dịch hạn ngạch. |
| 14 | Chuẩn bị Kiểm kê Việt Nam & Mẫu 06 (VN MRV) | `/vietnam-carbon`, `/api/vn-mrv` (`041`) | Đầy đủ | **Internal Only** | Phần mềm hỗ trợ chuẩn bị hồ sơ & rà soát thiếu sót; doanh nghiệp tự nộp qua kênh cơ quan quản lý và thẩm định độc lập. |
| 15 | Báo cáo AI (`BC-01..BC-15`, XLSX + PDF + Guard + Share PIN + Schedule) | `/report-builder`, `/api/ai-reports` (`056–058`) | Đầy đủ | **Production Ready (Internal Support)** | AI chỉ diễn giải số từ XLSX qua Guard lọc từ cấm; PDF là bản phân tích đi kèm, không thay mẫu pháp lý. |
| 16 | Trợ lý Weavey RAG | `WeaveyChat`, `/api/chat`, `rag/` | Đầy đủ | **Production Ready** | Câu trả lời mang tính tham khảo hướng dẫn, không phải tư vấn pháp lý chính thức. |
| 17 | Hộp thư Cảnh báo chủ động | `/inbox`, `/api/ai-reports/alerts` (`058`) | Đầy đủ | **Production Ready** | Tự động quét chứng từ sắp hết hạn, yêu cầu NCC quá hạn. |
| 18 | Xác minh nội bộ, Audit Trail & Audit Pack ZIP (R14) | `/verification`, `/audit-trail`, `/audit` (`019/020/023`) | Đầy đủ | **Internal Only** | Review nội bộ không phải thẩm tra ISO 14064-3; gói ZIP hỗ trợ gửi đơn vị kiểm toán độc lập. |
| 19 | Sàng lọc Tuân thủ thị trường & CBAM (R20 / R19 / R12) | `/export`, `/reports` (`030/035`) | Đầy đủ | **Internal Only** | Sàng lọc sơ bộ theo mã CN; hàng ngoài Phụ lục I (như dệt may CN 61/62) trả về `CBAM_NOT_APPLICABLE`. |
| 20 | Bộ chứng từ thương mại & hải quan XNK (`R01–R11`, `R17`, `R18`) | `/export` (Pilot Flag `extendedExportDocs`, `017–037`) | Khung BE sâu | **Pilot Only** | Chưa nộp trực tiếp lên VNACCS/EUCDM/ICS2; chưa hoàn tất thí điểm với broker/hải quan thực tế. |
| 21 | Phân bổ đa cấp (G2-08) | `/facilities` (tab Phân bổ), `/api/dynamic-allocation` (`046`) | Khung BE đủ | **Pilot Only / Add-on** | Cần kiểm chứng khả năng tái lập trên dữ liệu nhà máy đa sản phẩm thật. |
| 22 | Quản trị DQL 5 chiều & Đề xuất hệ số (G2-02) | `/data-quality`, `/api/data-governance` (`040`) | Đầy đủ | **Internal Only** | Dành cho chuyên viên ESG/kiểm toán; ẩn khỏi menu chính sang tab phụ của Dữ liệu. |
| 23 | Industry Packs 7 ngành (G2-05 / G2-12) | `/industry-packs`, `/api/industry-packs` (`043/050`) | Khung BE đủ | **Pilot Only** | Chưa có phê duyệt chuyên gia từng ngành và thí điểm cơ sở thực tế. |
| 24 | WeaveNode IoT Gateway & Telemetry (G2-06 / G2-10) | `/connected-data`, `/api/weavenode` (`044/048`) | Khung BE đủ | **Pilot Only** | Chưa có phần cứng sản xuất đại trà, kiểm thử hiện trường, mTLS/key custody thực tế. |
| 25 | Rủi ro khí hậu vật lý GIS / CMIP6 (G2-07) | `/climate-risk`, `/api/climate-risk` (`045`) | Khung BE đủ | **Pilot Only** | Chưa kết nối dữ liệu bản quyền ERA5-Land/CMIP6 và chưa có kiểm định chuyên gia khí hậu. |
| 26 | EU ESPR Digital Product Passport (R16), PEF (R15), Nhãn giày dép (R09) | `/passport` (chỉ QR thông tin đã kiểm soát R18) | Nguyên mẫu / Chưa có | **Blocked by Law / Deferred** | Chờ EU ban hành đạo luật ủy quyền chính thức cho từng nhóm hàng. |
| 27 | Ứng dụng B2C quyên góp quần áo & voucher | `/b2c/*`, `/api/b2c` | Có sẵn | **Out of Scope (B2B)** | Ẩn khỏi luồng đăng ký/demo B2B; giữ route trực tiếp để sau tách thành dự án riêng. |

---

## Quy tắc giao tiếp bắt buộc cho đội Sales / Pitching / CTO
1. **Khi trình bày về AI:** Nhấn mạnh **Báo cáo AI có Guard chống bịa số (`BC-01..15`)**, **OCR hóa đơn có con người duyệt**, và **Trợ lý Weavey RAG** — không quảng bá các bộ chấm điểm rule-based là AI.
2. **Khi trình bày về WeaveNode / Climate Risk / Hải quan R01–R11:** Luôn nói rõ là **"Nền tảng phần mềm đã sẵn sàng cho chương trình thí điểm Enterprise (Pilot)"**, không khẳng định đã vận hành thương mại đại trà hay đã kết nối trực tiếp cơ quan hải quan.
3. **Khi trình bày về kiểm kê & chứng nhận:** Luôn tuân thủ nguyên tắc **`Calculated ≠ Verified`** — WeaveCarbon giúp doanh nghiệp chuẩn bị dữ liệu sạch và truy vết được để sẵn sàng làm việc với bên thẩm tra độc lập.
