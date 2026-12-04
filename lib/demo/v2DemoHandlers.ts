"use client";

import type { DemoDataset } from "@/lib/demo/schema";
import { fetchWithPolicy } from "@/lib/http/requestPolicy";
import { getDemoEvidenceDocuments, resolveDemoEvidencePdfUrl } from "@/lib/demo/domain/operations";
import { buildDemoChatAnswer } from "@/lib/demo/demoChat";
import { INDUSTRIAL_CORE_DEMO_REGISTRY } from "@/lib/industrialCoreApi";
import { handleAiReportsDemo } from "@/lib/demo/aiReportsDemo";

type DemoMutate = <T>(mutator: (draft: DemoDataset) => T | Promise<T>) => Promise<T>;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const fetchLocalDemoPdfBlob = async (pdfUrl: string): Promise<Blob> => {
  const response = await fetchWithPolicy(pdfUrl, { cache: "no-store" }, { timeoutMs: 15_000 });
  if (!response.ok) {
    throw new Error(`Không thể tải tài liệu mẫu (${response.status}).`);
  }
  const blob = await response.blob();
  return blob.type === "application/pdf"
    ? blob
    : new Blob([blob], { type: "application/pdf" });
};

interface DemoChatConversation {
  id: string;
  title: string;
  preview: string;
  created_at: string;
  updated_at: string;
  messages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    created_at: string;
  }>;
}

const getDemoConversations = (dataset: DemoDataset): DemoChatConversation[] => {
  const existing = dataset.uiState.demoChatConversations;
  if (Array.isArray(existing)) {
    return existing as DemoChatConversation[];
  }
  return [];
};

export async function handleB2BDemoV2Endpoint(params: {
  method: string;
  pathname: string;
  body: unknown;
  getDemoDataset: () => DemoDataset;
  mutateDemoResult: DemoMutate;
}): Promise<{ handled: true; value: unknown } | null> {
  const { method, pathname, body, getDemoDataset, mutateDemoResult } = params;
  const payload = isObject(body) ? body : {};

  // ── Báo cáo AI (Đợt 1): file mẫu sinh sẵn ──────────────────────────
  const aiReports = await handleAiReportsDemo({ method, pathname, body, getDemoDataset, mutateDemoResult });
  if (aiReports) return aiReports;

  // ── Evidence v2: Download authentic demo PDF ───────────────────────
  if (method === "GET" && /^\/evidence\/[^/]+\/download$/.test(pathname)) {
    const match = pathname.match(/^\/evidence\/([^/]+)\/download$/);
    const evidenceId = decodeURIComponent(match?.[1] || "");
    const dataset = getDemoDataset();
    const uploaded = Array.isArray(dataset.uiState.uploadedEvidence)
      ? (dataset.uiState.uploadedEvidence as Array<{ id?: string; kind?: string; fileUrl?: string }>)
      : [];
    const customDoc = uploaded.find((d) => d.id === evidenceId);
    const seedDoc = getDemoEvidenceDocuments(dataset).find((d) => d.id === evidenceId);
    const pdfUrl = resolveDemoEvidencePdfUrl(customDoc || seedDoc || null);
    const blob = await fetchLocalDemoPdfBlob(pdfUrl);
    return { handled: true, value: blob };
  }

  // ── Evidence v2: Product-linked evidence ───────────────────────────
  if (method === "GET" && /^\/evidence\/product\/[^/]+$/.test(pathname)) {
    const match = pathname.match(/^\/evidence\/product\/([^/]+)$/);
    const productId = decodeURIComponent(match?.[1] || "");
    const dataset = getDemoDataset();
    const allDocs = getDemoEvidenceDocuments(dataset);
    const filtered = allDocs.filter((d) => !productId || d.productId === productId);
    return { handled: true, value: { items: filtered.length ? filtered : allDocs.slice(0, 3) } };
  }

  // ── Evidence v2: Confirm & Lock persisted in sessionStorage ────────
  if (method === "POST" && /^\/evidence\/[^/]+\/(confirm|lock)$/.test(pathname)) {
    const match = pathname.match(/^\/evidence\/([^/]+)\/(confirm|lock)$/);
    const evidenceId = decodeURIComponent(match?.[1] || "");
    const result = await mutateDemoResult((dataset) => {
      const confirmedMap = isObject(dataset.uiState.confirmedEvidenceStatus)
        ? { ...(dataset.uiState.confirmedEvidenceStatus as Record<string, string>) }
        : {};
      confirmedMap[evidenceId] = "locked";
      const uploaded = Array.isArray(dataset.uiState.uploadedEvidence)
        ? (dataset.uiState.uploadedEvidence as Array<Record<string, unknown>>).map((doc) =>
            doc.id === evidenceId ? { ...doc, status: "locked" } : doc
          )
        : dataset.uiState.uploadedEvidence;
      dataset.uiState = {
        ...dataset.uiState,
        confirmedEvidenceStatus: confirmedMap,
        ...(uploaded ? { uploadedEvidence: uploaded } : {}),
      };
      return { success: true, id: evidenceId, status: "locked" };
    });
    return { handled: true, value: result };
  }

  // ── Evidence v2: Activity Promotion Panel endpoints (0 x 501) ──────
  if (method === "GET" && /^\/evidence\/[^/]+\/extraction-reviews$/.test(pathname)) {
    return { handled: true, value: [] };
  }
  if (method === "GET" && /^\/evidence\/[^/]+\/activity-candidates$/.test(pathname)) {
    return { handled: true, value: [] };
  }
  if (method === "GET" && /^\/evidence\/[^/]+\/extraction-reviews\/[^/]+\/activity-promotion-suggestions$/.test(pathname)) {
    return { handled: true, value: null };
  }

  // ── Industrial Core read endpoints (for modals/panels in Demo) ─────
  if (method === "GET" && pathname === "/industrial-core/capabilities") {
    return { handled: true, value: INDUSTRIAL_CORE_DEMO_REGISTRY };
  }
  if (method === "GET" && pathname === "/industrial-core/facilities") {
    return {
      handled: true,
      value: [
        {
          id: "fac-demo-01",
          facilityReference: "FAC-DEMO-BD01",
          revision: 1,
          name: "Nhà máy Bình Dương (Demo)",
          countryCode: "VN",
          timezone: "Asia/Ho_Chi_Minh",
          lifecycleStatus: "active",
          boundaryNotes: "Cơ sở sản xuất chính trong phiên Demo",
          metadata: {},
          createdAt: new Date().toISOString(),
        },
      ],
    };
  }
  if (method === "GET" && pathname === "/industrial-core/processes") {
    return { handled: true, value: [] };
  }
  if (method === "GET" && pathname === "/industrial-core/measurement-points") {
    return { handled: true, value: [] };
  }
  if (method === "GET" && pathname === "/industrial-core/activities") {
    return { handled: true, value: [] };
  }

  // ── Export v2 Configuration & DPP Locks ────────────────────────────
  if (method === "GET" && pathname === "/export/configuration") {
    const dataset = getDemoDataset();
    const stored = isObject(dataset.uiState.exportConfigV2) ? dataset.uiState.exportConfigV2 : null;
    return {
      handled: true,
      value: stored || {
        customsDeclarationNo: "306849201140",
        poContractId: "PO-EU-2026-9941",
        billOfLadingNo: "ONEVNHCM26118842",
        containerNo: "MSKU9012445",
        barcodeStandard: "GS1-Digital",
        buyerBrand: "Nordic Industrial Buyers GmbH",
        buyerWebhookUrl: "",
      },
    };
  }
  if (method === "PUT" && pathname === "/export/configuration") {
    const saved = await mutateDemoResult((dataset) => {
      dataset.uiState = { ...dataset.uiState, exportConfigV2: payload };
      return payload;
    });
    return { handled: true, value: saved };
  }
  if (method === "GET" && pathname === "/export/dpp-locks") {
    const dataset = getDemoDataset();
    const locks = Array.isArray(dataset.uiState.dppLocks) ? dataset.uiState.dppLocks : [];
    return { handled: true, value: { items: locks } };
  }
  if (method === "POST" && pathname === "/export/dpp-locks") {
    const created = await mutateDemoResult((dataset) => {
      const locks = Array.isArray(dataset.uiState.dppLocks) ? [...dataset.uiState.dppLocks] : [];
      const entry = {
        id: `dpp-lock-demo-${Date.now()}`,
        ...payload,
        lockedAt: new Date().toISOString(),
        status: "locked",
      };
      dataset.uiState = { ...dataset.uiState, dppLocks: [entry, ...locks] };
      return entry;
    });
    return { handled: true, value: created };
  }
  if (method === "POST" && pathname === "/export/buyer-webhook-payload") {
    return { handled: true, value: { ok: true, simulated: true, receivedAt: new Date().toISOString() } };
  }

  // ── Reports v2 Snapshots, Audit Packs & Download ───────────────────
  if (method === "GET" && pathname === "/reports/v2/snapshots") {
    const dataset = getDemoDataset();
    const snaps = Array.isArray(dataset.uiState.reportSnapshots) ? dataset.uiState.reportSnapshots : [];
    return { handled: true, value: { items: snaps } };
  }
  if (method === "POST" && pathname === "/reports/v2/snapshots") {
    const created = await mutateDemoResult((dataset) => {
      const snaps = Array.isArray(dataset.uiState.reportSnapshots) ? [...dataset.uiState.reportSnapshots] : [];
      const entry = {
        id: `snap-demo-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString(),
        status: "locked",
      };
      dataset.uiState = { ...dataset.uiState, reportSnapshots: [entry, ...snaps] };
      return entry;
    });
    return { handled: true, value: created };
  }
  if (method === "GET" && pathname.startsWith("/reports/v2/audit-packs")) {
    return { handled: true, value: { items: [] } };
  }
  if (method === "GET" && pathname.startsWith("/reports/corporate-ghg-inventories")) {
    return { handled: true, value: { items: [] } };
  }
  if (method === "GET" && pathname.startsWith("/reports/eu-textile-epr")) {
    return { handled: true, value: { items: [] } };
  }
  if (method === "GET" && pathname.startsWith("/export/shipments/")) {
    return { handled: true, value: { items: [], readiness: { status: "ready", requirements: [] } } };
  }
  if (method === "GET" && /^\/reports\/[^/]+\/download$/.test(pathname)) {
    const blob = await fetchLocalDemoPdfBlob("/demo-assets/documents/eia-vn.pdf");
    return { handled: true, value: blob };
  }

  // ── Chat v2 Conversations & Messages (Local Weavey Demo) ───────────
  if (method === "GET" && pathname === "/chat/settings") {
    return {
      handled: true,
      value: {
        configured: true,
        provider: "demo_local",
        collection_name: "weaveCarbon_demo",
        can_edit: false,
      },
    };
  }
  if (method === "GET" && pathname === "/chat/conversations") {
    const list = getDemoConversations(getDemoDataset()).map((conv) => ({
      id: conv.id,
      title: conv.title,
      preview: conv.preview,
      created_at: conv.created_at,
      updated_at: conv.updated_at,
    }));
    return { handled: true, value: { items: list, pagination: { page: 1, page_size: 20, total: list.length } } };
  }
  if (method === "POST" && pathname === "/chat/conversations") {
    const created = await mutateDemoResult((dataset) => {
      const now = new Date().toISOString();
      const conv: DemoChatConversation = {
        id: `conv-demo-${Date.now()}`,
        title: String(payload.title || "Cuộc trò chuyện Demo"),
        preview: "",
        created_at: now,
        updated_at: now,
        messages: [],
      };
      dataset.uiState = {
        ...dataset.uiState,
        demoChatConversations: [conv, ...getDemoConversations(dataset)],
      };
      return conv;
    });
    return { handled: true, value: created };
  }
  if (method === "GET" && /^\/chat\/conversations\/[^/]+$/.test(pathname)) {
    const match = pathname.match(/^\/chat\/conversations\/([^/]+)$/);
    const convId = decodeURIComponent(match?.[1] || "");
    const conv = getDemoConversations(getDemoDataset()).find((c) => c.id === convId);
    return {
      handled: true,
      value: conv || { id: convId, title: "Weavey Demo", messages: [] },
    };
  }
  if (method === "DELETE" && /^\/chat\/conversations\/[^/]+$/.test(pathname)) {
    const match = pathname.match(/^\/chat\/conversations\/([^/]+)$/);
    const convId = decodeURIComponent(match?.[1] || "");
    await mutateDemoResult((dataset) => {
      dataset.uiState = {
        ...dataset.uiState,
        demoChatConversations: getDemoConversations(dataset).filter((c) => c.id !== convId),
      };
      return { deleted: true };
    });
    return { handled: true, value: { deleted: true } };
  }
  if (method === "POST" && pathname === "/chat/messages") {
    const content = String(payload.content || payload.message || payload.query || "").trim();
    const requestedConvId = String(payload.conversation_id || payload.conversationId || "").trim();
    const result = await mutateDemoResult((dataset) => {
      const now = new Date().toISOString();
      const answer = buildDemoChatAnswer(
        content,
        (dataset.products || []) as Parameters<typeof buildDemoChatAnswer>[1]
      );
      const userMsg = { id: `msg-u-${Date.now()}`, role: "user" as const, content, created_at: now };
      const assistantMsg = { id: `msg-a-${Date.now() + 1}`, role: "assistant" as const, content: answer, created_at: now };
      const convs = [...getDemoConversations(dataset)];
      const existingIdx = requestedConvId ? convs.findIndex((c) => c.id === requestedConvId) : -1;
      const convId = requestedConvId || `conv-demo-${Date.now()}`;

      if (existingIdx >= 0) {
        const current = convs[existingIdx];
        convs[existingIdx] = {
          ...current,
          preview: answer.slice(0, 120),
          updated_at: now,
          messages: [...current.messages, userMsg, assistantMsg],
        };
      } else {
        convs.unshift({
          id: convId,
          title: content.slice(0, 60) || "Trò chuyện Weavey Demo",
          preview: answer.slice(0, 120),
          created_at: now,
          updated_at: now,
          messages: [userMsg, assistantMsg],
        });
      }
      dataset.uiState = { ...dataset.uiState, demoChatConversations: convs };
      return {
        conversation_id: convId,
        answer,
        user_message: userMsg,
        assistant_message: assistantMsg,
        sources: [],
      };
    });
    return { handled: true, value: result };
  }

  return null;
}
