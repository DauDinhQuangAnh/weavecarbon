# Controlled Protected-Pages Unlock — Dual-Mode UX Consolidation (2026-12-22)

## Scope & Approval
- **Trigger:** Explicit user approval to unify WeaveCarbon's dual-mode workspace (`product_export` | `industrial_mrv` | `hybrid`), eliminate vertically stacked/duplicated sidecar screens, gate pilot modules behind feature flags, and synchronize product specifications (`docs/product/01..04`).
- **Baseline snapshot:** `FE/docs/protected-pages.snapshot.json` (645 files tracked across FE + BE).

## Protected Files Intentionally Modified (5 / 645)
1. `FE/app/(dashboard)/audit-trail/page.tsx` — Added shared `<VerificationSectionTabs />` bar so `/verification`, `/evidence-graph`, and `/audit-trail` operate as a unified 3-tab Audit & Verification workspace.
2. `FE/components/dashboard/DashboardLayoutContent.tsx` — Updated `DASHBOARD_ROUTE_TITLES` to align page headers with the consolidated 4-group sidebar terminology.
3. `FE/components/dashboard/export/ShipmentExportPortal.tsx` — Gated extended customs/trade dossiers (`R01–R11`) behind `pilots.extendedExportDocs` (off by default, with a temporary preview toggle and link to Settings), keeping core carbon & applicability dossiers (`R12–R14`) always visible.
4. `FE/components/dashboard/overview/OverviewPageClient.tsx` — Replaced vertical stacking of SKU Overview + Industrial Portfolio with Workspace Mode-aware rendering (Mode A: SKU only, Mode B: Industrial only, Mode AB: clean 2-tab switcher).
5. `FE/contexts/AuthContext.tsx` — Added additive `useOptionalAuth()` helper alongside unchanged `useAuth()` for resilient standalone/test rendering.

## Verification Gates Passed
- **Frontend (`FE vs BE/FE`):**
  - `npm run check` (`lint`: 0 errors / 0 warnings, `typecheck`, `contract:check`, `network:check`, `performance:policy:test`, `release:evidence:test`, `pdfjs:worker:test`) — **PASS**
  - `npm test` — **142/142 test files passed (592/592 tests)**
  - `npm run build` (`next build` production bundle) — **PASS**
  - `node scripts/check-protected-pages.mjs` (post-refresh) — **645/645 unchanged against refreshed baseline**
- **Backend (`FE vs BE/BE`):**
  - `npm run verify` (`check:syntax`, `openapi:check`, `openapi:stale`, `architecture:check`, `lint`) — **PASS**
  - `npm test` — **220/220 Jest test suites passed (1,655/1,655 tests)**
