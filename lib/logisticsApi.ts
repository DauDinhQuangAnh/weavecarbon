import { api, invalidateApiResponseCache, isApiError } from "@/lib/apiClient";
import { runWithConcurrency } from "@/lib/concurrency";
import type {
  CreateShipmentPayload,
  LogisticsOverview,
  LogisticsShipmentDetail,
  LogisticsShipmentListQuery,
  LogisticsShipmentListResult,
  LogisticsShipmentStatus,
  LogisticsShipmentSummary,
  ShipmentLegInput,
  ShipmentListRequestQuery,
  ShipmentMutationResult,
  ShipmentProductInput,
  UpdateShipmentPayload,
} from "./logistics/types";
import {
  asNumber,
  isObject,
  isValidUuid,
  normalizeMutationPayload,
  normalizeShipmentDetail,
  normalizeShipmentsListPayload,
  toQueryString,
  toSafePage,
  toSafePageSize,
} from "./logistics/normalizers";
import {
  formatShipmentLocation,
  inferShipmentProgress,
  resolveShipmentEta,
  toTrackShipmentStatus,
  toTransportLegs,
} from "./logistics/transportLegMapper";

export * from "./logistics/types";
export {
  formatShipmentLocation,
  inferShipmentProgress,
  isValidUuid,
  normalizeShipmentDetail,
  resolveShipmentEta,
  toTrackShipmentStatus,
  toTransportLegs,
};

export const fetchLogisticsShipments = async (
query: LogisticsShipmentListQuery = {})
: Promise<LogisticsShipmentListResult> => {
  const safePageSize = toSafePageSize(query.page_size, 20);
  const queryString = toQueryString({
    search: query.search,
    status: query.status,
    transport_mode: query.transport_mode,
    date_from: query.date_from,
    date_to: query.date_to,
    page: toSafePage(query.page, 1),
    page_size: safePageSize,
    sort_by: query.sort_by,
    sort_order: query.sort_order
  });

  const requestPaths = [
  `/logistics/shipments${queryString}`,
  `/shipments${queryString}`];


  let lastError: unknown;
  for (const path of requestPaths) {
    try {
      const payload = await api.get<unknown>(path, {
        cacheTags: ["logistics"],
        cacheTtlMs: 15_000
      });
      return normalizeShipmentsListPayload(payload);
    } catch (error) {
      const notFound = isApiError(error) && error.status === 404;
      if (notFound && path !== requestPaths[requestPaths.length - 1]) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }

  throw lastError ?? new Error("Unable to load shipments.");
};

export const fetchAllLogisticsShipments = async (
query: Omit<ShipmentListRequestQuery, "page"> = {})
: Promise<LogisticsShipmentSummary[]> => {
  const allShipments: LogisticsShipmentSummary[] = [];
  let page = 1;
  // Default to the max page size (100) for the aggregate "fetch all" loop so a
  // full listing is 1 round-trip per 100 shipments instead of per 20. Callers can
  // still pass a smaller page_size explicitly; the sort-fallback path below resets
  // to a conservative 20 only when the server rejects the sort clause.
  let pageSize = toSafePageSize(query.page_size, 100);
  let disableSort = false;

  while (true) {
    let response: LogisticsShipmentListResult;
    try {
      response = await fetchLogisticsShipments({
        ...query,
        page,
        page_size: pageSize,
        sort_by: disableSort ? undefined : query.sort_by,
        sort_order: disableSort ? undefined : query.sort_order
      });
    } catch (error) {

      if (!disableSort && isApiError(error) && error.status === 400) {
        disableSort = true;
        pageSize = 20;
        response = await fetchLogisticsShipments({
          ...query,
          page,
          page_size: pageSize
        });
      } else {
        throw error;
      }
    }

    allShipments.push(...response.items);
    if (page >= response.pagination.total_pages || response.items.length === 0) {
      break;
    }
    page += 1;
  }

  return allShipments;
};

export const fetchLogisticsShipmentById = async (
shipmentId: string)
: Promise<LogisticsShipmentDetail> => {
  const requestPaths = [
  `/logistics/shipments/${shipmentId}`,
  `/shipments/${shipmentId}`];


  let lastError: unknown;
  for (const path of requestPaths) {
    try {
      const payload = await api.get<unknown>(path, {
        cacheTags: ["logistics"],
        cacheTtlMs: 15_000
      });
      const normalized = normalizeShipmentDetail(payload);
      if (!normalized) {
        throw new Error("Shipment not found.");
      }
      return normalized;
    } catch (error) {
      const notFound = isApiError(error) && error.status === 404;
      if (notFound && path !== requestPaths[requestPaths.length - 1]) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }

  throw lastError ?? new Error("Shipment not found.");
};

export const fetchAllLogisticsShipmentDetails = async (
query: Omit<LogisticsShipmentListQuery, "page" | "page_size"> = {})
: Promise<LogisticsShipmentDetail[]> => {
  const summaries = await fetchAllLogisticsShipments(query);
  const tasks = summaries.map((summary) => async () => {
    if (!isValidUuid(summary.id)) {
      return {
        ...summary,
        companyId: "",
        legs: [],
        products: []
      } as LogisticsShipmentDetail;
    }
    try {
      return await fetchLogisticsShipmentById(summary.id);
    } catch {
      return {
        ...summary,
        companyId: "",
        legs: [],
        products: []
      } as LogisticsShipmentDetail;
    }
  });
  return runWithConcurrency(tasks, 5);
};

export const createLogisticsShipment = async (
payload: CreateShipmentPayload)
: Promise<ShipmentMutationResult> => {
  const response = await api.post<unknown>("/logistics/shipments", payload);
  invalidateApiResponseCache("shipment-created");
  return normalizeMutationPayload(response);
};

export const updateLogisticsShipment = async (
shipmentId: string,
payload: UpdateShipmentPayload)
: Promise<ShipmentMutationResult> => {
  const response = await api.patch<unknown>(`/logistics/shipments/${shipmentId}`, payload);
  invalidateApiResponseCache("shipment-updated");
  return normalizeMutationPayload(response);
};

export const updateLogisticsShipmentStatus = async (
shipmentId: string,
status: LogisticsShipmentStatus,
actualArrival?: string)
: Promise<ShipmentMutationResult> => {
  const response = await api.patch<unknown>(
    `/logistics/shipments/${shipmentId}/status`,
    {
      status,
      actual_arrival: actualArrival
    }
  );
  invalidateApiResponseCache("shipment-status-updated");
  return normalizeMutationPayload(response);
};

export const replaceLogisticsShipmentLegs = async (
shipmentId: string,
legs: ShipmentLegInput[])
: Promise<ShipmentMutationResult> => {
  const response = await api.put<unknown>(
    `/logistics/shipments/${shipmentId}/legs`,
    { legs }
  );
  invalidateApiResponseCache("shipment-legs-replaced");
  return normalizeMutationPayload(response);
};

export const replaceLogisticsShipmentProducts = async (
shipmentId: string,
products: ShipmentProductInput[])
: Promise<ShipmentMutationResult> => {
  const response = await api.put<unknown>(
    `/logistics/shipments/${shipmentId}/products`,
    { products }
  );
  invalidateApiResponseCache("shipment-products-replaced");
  return normalizeMutationPayload(response);
};

export const fetchLogisticsOverview = async (): Promise<LogisticsOverview> => {
  const payload = await api.get<unknown>("/logistics/overview", {
    cacheTags: ["logistics"],
    cacheTtlMs: 15_000
  });
  if (!isObject(payload)) {
    return {
      totalShipments: 0,
      pending: 0,
      inTransit: 0,
      delivered: 0,
      cancelled: 0,
      totalCo2e: 0
    };
  }

  return {
    totalShipments: Math.max(0, Math.trunc(asNumber(payload.totalShipments ?? payload.total_shipments))),
    pending: Math.max(0, Math.trunc(asNumber(payload.pending))),
    inTransit: Math.max(0, Math.trunc(asNumber(payload.inTransit ?? payload.in_transit))),
    delivered: Math.max(0, Math.trunc(asNumber(payload.delivered))),
    cancelled: Math.max(0, Math.trunc(asNumber(payload.cancelled))),
    totalCo2e: Math.max(0, asNumber(payload.totalCo2e ?? payload.total_co2e))
  };
};
