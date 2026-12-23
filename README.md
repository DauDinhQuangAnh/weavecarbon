# WeaveCarbon — Frontend

Industrial carbon and climate-data platform with an export-compliance workstream,
built with **Next.js (App Router) + TypeScript**. This repo is the web client; it
talks to the Node/Express/PostgreSQL API (`BE_weavecarbon`) and a Python RAG
service for compliance assistance.

## Why it exists

EU **ESPR/DPP**, CSDDD and buyer ESG programs increasingly require a credible,
auditable **product carbon footprint (PCF)** per SKU — something most Vietnamese
SME textile exporters have no tooling or local emission data to
produce. WeaveCarbon turns a factory's bill of materials, energy mix and shipping
legs into an audit-defensible PCF plus the paperwork buyers and customs ask for.

## Core methodology

The frontend provides calculation previews. Persisted carbon calculations and
official report payloads are authoritative in the backend; a preview is not a
certified result.

The frontend preview engine (`lib/carbon/`) supports an **attributional, climate-only
partial CFP** — a cradle-to-gate core plus a gate-to-market transport extension —
and is deliberately standards-aligned rather than a black box:

- **Standards** — GHG Protocol Product Standard, ISO 14067 / 14040 / 14044, GWP on
  IPCC AR5 (100y).
- **Traceable factors** — a versioned registry (`factorRegistry.ts`) with source
  provenance: DEFRA 2025 freight, IEA 2023 electricity, IPCC AR6, Textile Exchange,
  SAC Higg, and the Vietnam 2023 grid factor — localized for VN materials/accessories.
- **Data quality, made explicit** — every factor carries a 5-dimension *pedigree*
  score (technological / temporal / geographic representativeness, completeness,
  reliability); results expose a data-quality rating, proxy share and Scope 1/2/3
  split by reporting actor.
- **Honest uncertainty** — an RSS model returns a p5–p95 range and a confidence
  level, so a number is never reported without its error bar.

This "show your work" design supports product-carbon pre-audit preparation,
not an automatic CBAM filing or a verified environmental claim.

## What's defensible

The moat isn't the formula (it follows public standards *on purpose*) — it's the
**primary-data flywheel**: every assessment adds real Vietnamese supplier/factory
activity data that public databases (Ecoinvent, DEFRA) don't have, compounding into
VN-specific factors competitors can't copy. See the `measured_primary_activity`
vs `proxy` classification in `engine.ts`.

## Product surfaces

WeaveCarbon operates on one shared evidence-backed ledger with **2 selectable Workspace Modes** (configured at Onboarding & Settings):
- **Mode A — Product & Export (`product_export`):** SKU/PCF assessment → Logistics → Supplier Magic-Link → Export Carbon Compliance → AI Reports (`BC-01..15`) → Audit Pack & QR Passport.
- **Mode B — Factory & VN MRV (`industrial_mrv`):** Facilities & Processes → Activity Data (OCR / Smart Import / Ledger) & Evidence → Scope 1–2–3 Emissions & Hotspots → What-If Mitigation → VN MRV (Mẫu 06) → AI Reports.
- **Mode AB — Hybrid (`hybrid`):** Unified workflow for Vietnamese manufacturers that also export directly.

Pilot / Enterprise modules (`WeaveNode IoT`, `Climate Risk GIS`, `Industry Packs`, extended customs handoffs `R01–R11`, and `Quota/ETS`) are **hidden behind feature flags by default**. Legacy `/b2c/*` routes are decoupled from the B2B onboarding/auth entry points.

### Master product & business documentation
- [docs/product/01_PRODUCT_SCOPE_AND_MODES.md](docs/product/01_PRODUCT_SCOPE_AND_MODES.md) — Dual-mode product scope, 3-tier feature structure, and pricing alignment.
- [docs/product/02_FUNCTIONAL_SPEC_CATALOG.md](docs/product/02_FUNCTIONAL_SPEC_CATALOG.md) — Module-by-module functional specification.
- [docs/product/03_FEATURE_MATURITY_MATRIX.md](docs/product/03_FEATURE_MATURITY_MATRIX.md) — Production Ready vs Internal Only vs Pilot Only vs Blocked maturity matrix.
- [docs/product/04_UX_CONSOLIDATION_AND_CLEANUP_PLAN.md](docs/product/04_UX_CONSOLIDATION_AND_CLEANUP_PLAN.md) — UX consolidation map and cleanup architecture.

## Architecture

- **This repo (FE)** — Next.js App Router, React, TypeScript. Global product/shipment
  context with stale-while-revalidate caching; a shared `apiClient` with GET dedup +
  short-TTL cache; a demo mode backed by a local adapter (no real API calls).
- **`BE_weavecarbon`** — Node.js, Express, PostgreSQL; VNPAY payments; OpenAPI at `/api-docs`.
- **`rag/`** — Python / FastAPI: embeddings, semantic chunking, reranking for
  compliance Q&A and market-requirement recommendations.

## Commands

```bash
npm run dev
npm run lint
npm run typecheck
npm run check
npm run build
```

## Structure

- `app/` — routes and layouts
- `components/` — UI, dashboard, landing, onboarding, auth, demo
- `contexts/` — shared client state (auth, product, shipment)
- `hooks/`, `lib/` — reusable hooks, API clients, the carbon engine, i18n
- `public/`, `scripts/` — static/demo assets and tooling

## Deployment & guardrails

- Payments redirect to **VNPAY**; the FE expects a public backend via
  `NEXT_PUBLIC_API_BASE_URL`. See `deploy/CI_CD.md` for VPS deployment,
  `deploy/STAGING.md` for the isolated staging stack, and
  `docs/operations/RUNBOOKS.md` for rollback and recovery.
- Keep API payload shapes and route behavior stable; re-run `lint`, `typecheck`
  and `build` after changes. `.next/` and `tsconfig.tsbuildinfo` are generated
  artifacts.

> Disclaimer: WeaveCarbon results are attributional, climate-only partial-CFP
> estimates for decision support and pre-audit preparation — not comparative
> claims, product labels, ISO certifications, or third-party verification.
