# Đối chiếu tệp bảo vệ WeaveCarbon

Kết quả ngày 22/12/2026. FE ở commit 626c820, BE ở commit 3e341ea. So sánh SHA-256 sau chuẩn hóa xuống dòng theo trình kiểm tra hiện có.

## Thay đổi trong lần sửa này

Mười tệp giao diện liên quan đến cảnh báo ESLint. Hai tệp giao diện và ba tệp API liên quan đến việc hiển thị, kiểm kê và xuất hóa đơn theo đơn vị gốc. Tệp pdfService.js đã khác mốc trước lần sửa này.

- FE `app/(dashboard)/audit-trail/page.tsx` · 1 file changed, 13 insertions(+), 8 deletions(-)
- FE `components/dashboard/PricingModal.tsx` · 1 file changed, 4 insertions(+), 2 deletions(-)
- FE `components/dashboard/assessment/steps/Step3Content.tsx` · 1 file changed, 1 insertion(+), 1 deletion(-)
- FE `components/dashboard/cbam/CbamReportSection.tsx` · 1 file changed, 8 insertions(+), 5 deletions(-)
- FE `components/dashboard/product-details/ProductEvidenceList.tsx` · 1 file changed, 20 insertions(+), 18 deletions(-)
- FE `components/evidence/EvidenceUploader.tsx` · 1 file changed, 4 insertions(+), 2 deletions(-)
- FE `components/ui/TransportMap.tsx` · 1 file changed, 7 insertions(+), 3 deletions(-)
- FE `contexts/AuthContext.tsx` · 1 file changed, 5 insertions(+), 13 deletions(-)
- FE `contexts/ProductContext.tsx` · 1 file changed, 22 insertions(+), 18 deletions(-)
- FE `hooks/useCalculationHistory.ts` · 1 file changed, 1 insertion(+), 1 deletion(-)
- FE `hooks/useSubscriptionLock.ts` · 1 file changed, 28 insertions(+), 57 deletions(-)
- FE `lib/reports/cbamTemplate.ts` · 1 file changed, 8 insertions(+), 2 deletions(-)
- BE `src/modules/carbon/repository.js` · 1 file changed, 3 insertions(+), 2 deletions(-)
- BE `src/modules/reports/pdfService.js` · 1 file changed, 7 insertions(+), 5 deletions(-)
- BE `src/services/corporateGhgInventoryService.js` · 1 file changed, 5 insertions(+), 3 deletions(-)

## 18 tệp backend đã khác mốc trước khi sửa

Cột mốc ghi commit có nội dung khớp SHA-256 cũ. Sau đó là commit gần nhất liên quan tới tệp ở HEAD trước khi sửa.

- `src/config/databaseOptions.js` · Mốc b4009f8 · ccf234b feat(resilience,batches): add concurrency limiters for AI/PDF, raise prod DB pool max to 20, and support batchPeriod on batch publish
- `src/config/runtime.js` · Mốc c927d6b · 3d1f86f fix(server): configure Express trust proxy hops for Caddy reverse proxy
- `src/modules/assessments/batchesRoutes.js` · Mốc 83ba4eb · ccf234b feat(resilience,batches): add concurrency limiters for AI/PDF, raise prod DB pool max to 20, and support batchPeriod on batch publish
- `src/modules/assessments/batchesService.js` · Mốc 83ba4eb · ccf234b feat(resilience,batches): add concurrency limiters for AI/PDF, raise prod DB pool max to 20, and support batchPeriod on batch publish
- `src/modules/assessments/batchesValidators.js` · Mốc 83ba4eb · ccf234b feat(resilience,batches): add concurrency limiters for AI/PDF, raise prod DB pool max to 20, and support batchPeriod on batch publish
- `src/modules/auth/signupService.js` · Mốc 48c7110 · cd0361a fix(auth): report email delivery failures in signup and resend verification
- `src/modules/auth/verificationService.js` · Mốc be496eb · cd0361a fix(auth): report email delivery failures in signup and resend verification
- `src/modules/evidence/aiExtractor.js` · Mốc e51966e · 023d04b refactor(be): modularize evidence/aiExtractor (1737 -> 499 LOC) into 3 cohesive modules
- `src/modules/evidence/service.js` · Mốc 96f7635 · 63cfb93 fix(chat,evidence,account): add multi-month Weavey comparisons, human-readable line_items, yarn invoice classification, and users fallback on /api/account
- `src/modules/products/service.js` · Mốc 849740b · e91a1ef fix(p1): return destinationMarket in product summary and fix B/L & EVN heuristic extraction
- `src/modules/reports/pdfService.js` · Mốc e9980e9 · 7c79774 fix(reports,chat): read transport_mode from shipment_legs in batch_export PDF and remove non-existent market_type column in chat context
- `src/modules/reports/service.js` · Mốc cb20485 · f2143f8 refactor(be): modularize reports/service (2412 -> 818 LOC) into audit bundles and dataset export modules
- `src/server.js` · Mốc 6ddc04c · 3d1f86f fix(server): configure Express trust proxy hops for Caddy reverse proxy
- `src/services/accountService.js` · Mốc 8b6efc9 · 63cfb93 fix(chat,evidence,account): add multi-month Weavey comparisons, human-readable line_items, yarn invoice classification, and users fallback on /api/account
- `src/services/chatService.js` · Mốc 3c6d0f6 · 9ade7b4 refactor(be): modularize exportMarketsService (1894 -> 912 LOC) and chatService (1327 -> 704 LOC)
- `src/services/domesticComplianceService.js` · Mốc ae628b3 · 72e08fc fix(be): fix reports pdfService font path and use valid batch_publish compliance source
- `src/services/exportMarketsService.js` · Mốc 31a0324 · 9ade7b4 refactor(be): modularize exportMarketsService (1894 -> 912 LOC) and chatService (1327 -> 704 LOC)
- `src/services/exportShipmentService.js` · Mốc 6a4fc98 · 49014eb refactor(be): modularize exportShipmentService (4257 -> 1446 LOC) into 6 domain sub-modules
