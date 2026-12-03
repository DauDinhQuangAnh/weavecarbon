/**
 * Product Queries Service
 * Handles reading products, product listings, pagination, and batch listings.
 */
import { api } from "@/lib/apiClient";
import type {
  Pagination,
  ProductBatchDetail,
  ProductBatchItem,
  ProductBatchListQuery,
  ProductBatchListResult,
  ProductBatchStatus,
  ProductBatchSummary,
  ProductListQuery,
  ProductListResult,
  ProductRecord,
} from "./types";
import {
  asArray,
  asNonEmptyString,
  asNumber,
  asString,
  isObject,
  isPublishedProductStatus,
  isValidBatchId,
  isValidProductId,
  normalizeAddress,
  normalizeCarbonResults,
  normalizeDestinationMarket,
  normalizeProductFromUnknown,
  toIsoString,
  toProductStatus,
  toSafePage,
  toSafePageSize,
} from "./productNormalizers";

export {
  isPublishedProductStatus,
  isValidBatchId,
  isValidProductId,
  normalizeProductFromUnknown,
};

const inflightProductListRequests = new Map<string, Promise<ProductListResult>>();

type PublishStatusApiMode = "unknown" | "published";
const PRODUCT_STATUS_API_MODE_STORAGE_KEY = "weavecarbon_products_status_api_mode";

const readPublishStatusApiMode = (): PublishStatusApiMode => {
  if (typeof window === "undefined") return "unknown";
  try {
    const mode = window.localStorage.getItem(PRODUCT_STATUS_API_MODE_STORAGE_KEY);
    if (mode === "published") {
      return mode;
    }
    if (mode === "active") {
      window.localStorage.removeItem(PRODUCT_STATUS_API_MODE_STORAGE_KEY);
    }
  } catch {

  }
  return "unknown";
};

void readPublishStatusApiMode();

const writePublishStatusApiMode = (mode: Exclude<PublishStatusApiMode, "unknown">) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PRODUCT_STATUS_API_MODE_STORAGE_KEY, mode);
  } catch {

  }
};

const defaultPagination = (count: number): Pagination => ({
  page: 1,
  page_size: count,
  total: count,
  total_pages: count > 0 ? 1 : 0
});

const normalizePagination = (
value: unknown,
fallbackCount: number)
: Pagination => {
  if (!isObject(value)) {
    return defaultPagination(fallbackCount);
  }

  const page = Math.max(1, asNumber(value.page, 1));
  const pageSize = Math.max(1, asNumber(value.page_size ?? value.pageSize, 20));
  const total = Math.max(0, asNumber(value.total, fallbackCount));
  const totalPages = Math.max(
    0,
    asNumber(value.total_pages ?? value.totalPages, total > 0 ? Math.ceil(total / pageSize) : 0)
  );

  return {
    page,
    page_size: pageSize,
    total,
    total_pages: totalPages
  };
};

const normalizeProductListPayload = (payload: unknown): ProductListResult => {
  let rawItems: unknown[] = [];
  let rawPagination: unknown = undefined;

  if (Array.isArray(payload)) {
    rawItems = payload;
  } else if (isObject(payload)) {
    if (Array.isArray(payload.items)) {
      rawItems = payload.items;
      rawPagination = payload.pagination;
    } else if (Array.isArray(payload.products)) {
      rawItems = payload.products;
      rawPagination = payload.pagination;
    } else if (Array.isArray(payload.data)) {
      rawItems = payload.data;
      rawPagination = payload.pagination;
    }
  }

  const items = rawItems.
  map((item) => normalizeProductFromUnknown(item)).
  filter((item): item is ProductRecord => item !== null);

  return {
    items,
    pagination: normalizePagination(rawPagination, items.length)
  };
};


const toQueryString = (params: Record<string, string | number | undefined>) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (typeof value === "string" && value.trim().length === 0) return;
    query.set(key, String(value));
  });

  const serialized = query.toString();
  return serialized.length > 0 ? `?${serialized}` : "";
};

const resolvePublishedStatusForApi = () => "published";

const isEmptyProductListResult = (result: ProductListResult) =>
result.items.length === 0 && result.pagination.total === 0;


export const fetchProducts = async (
query: ProductListQuery = {})
: Promise<ProductListResult> => {
  const safePage = toSafePage(query.page, 1);
  const safePageSize = toSafePageSize(query.page_size, 20);
  const requestedStatus = query.status;
  const effectiveStatus =
  requestedStatus === "published" ? resolvePublishedStatusForApi() : requestedStatus;
  const buildQueryString = (statusOverride?: string) =>
  toQueryString({
    search: query.search,
    status: statusOverride ?? effectiveStatus,
    category: query.category,
    page: safePage,
    page_size: safePageSize,
    sort_by: query.sort_by,
    sort_order: query.sort_order,
    view: query.view
  });

  const queryString = buildQueryString();

  const requestKey = `products${queryString}`;
  const existingRequest = inflightProductListRequests.get(requestKey);
  if (existingRequest) {
    return existingRequest;
  }

  const request = (async () => {
    try {
      const payload = await api.get<unknown>(`/products${queryString}`, {
        cacheTags: ["products"],
        cacheTtlMs: 15_000
      });
      const normalizedPayload = normalizeProductListPayload(payload);

      if (requestedStatus === "published" && !isEmptyProductListResult(normalizedPayload)) {
        writePublishStatusApiMode("published");
      }

      return normalizedPayload;
    } catch (error) {
      throw error;
    }
  })();

  inflightProductListRequests.set(requestKey, request);
  try {
    return await request;
  } finally {
    inflightProductListRequests.delete(requestKey);
  }
};


export const fetchAllProducts = async (
query: Omit<ProductListQuery, "page" | "page_size"> = {})
: Promise<ProductRecord[]> => {
  const aggregated: ProductRecord[] = [];
  let page = 1;

  while (true) {
    const result = await fetchProducts({ ...query, page, page_size: 100 });
    aggregated.push(...result.items);

    if (page >= result.pagination.total_pages || result.items.length === 0) {
      break;
    }

    page += 1;
  }

  return aggregated;
};


export const fetchProductById = async (productId: string): Promise<ProductRecord> => {
  if (!isValidProductId(productId)) {
    throw new Error("Invalid product ID format.");
  }

  const payload = await api.get<unknown>(`/products/${productId}`, {
    cacheTags: ["products"],
    cacheTtlMs: 15_000
  });
  const product = normalizeProductFromUnknown(payload);

  if (!product) {
    throw new Error("Product not found.");
  }

  return product;
};


const toBatchStatus = (value: unknown): ProductBatchStatus => {
  const normalized = asString(value).toLowerCase();
  if (normalized === "published") return "published";
  if (normalized === "archived") return "archived";
  return "draft";
};

const normalizeBatchItem = (value: unknown): ProductBatchItem | null => {
  if (!isObject(value)) return null;

  const productId = asString(value.productId ?? value.product_id);
  const explicitId = asString(value.id);
  const fallbackId =
  productId ||
  asString(value.product_code ?? value.productCode ?? value.sku) ||
  asString(value.added_at ?? value.addedAt);
  const id = explicitId || fallbackId;
  if (!id) return null;

  return {
    id,
    productId,
    productCode: asString(value.productCode ?? value.product_code ?? value.sku),
    productName: asString(value.productName ?? value.product_name ?? value.name),
    productType: asString(value.productType ?? value.product_type ?? value.category),
    quantity: asNumber(value.quantity, 0),
    weightKg: asNumber(value.weightKg ?? value.weight_kg, 0),
    co2PerUnit: asNumber(value.co2PerUnit ?? value.co2_per_unit ?? value.unit_co2e, 0)
  };
};

const normalizeBatchSummary = (value: unknown): ProductBatchSummary | null => {
  if (!isObject(value)) return null;

  const id = asString(value.id);
  if (!id) return null;

  return {
    id,
    name: asString(value.name ?? value.batch_name),
    description: asString(value.description),
    status: toBatchStatus(value.status),
    originAddress: isObject(value.originAddress ?? value.origin_address) ?
    normalizeAddress(value.originAddress ?? value.origin_address) :
    undefined,
    destinationAddress: isObject(value.destinationAddress ?? value.destination_address) ?
    normalizeAddress(value.destinationAddress ?? value.destination_address) :
    undefined,
    destinationMarket: normalizeDestinationMarket(
      value.destinationMarketCode ??
      value.destination_market_code ??
      value.marketCode ??
      value.market_code ??
      value.destinationMarket ??
      value.destination_market ??
      value.destinationMarkets ??
      value.destination_markets
    ),
    transportModes: asArray(value.transportModes ?? value.transport_modes).map((mode) =>
    asString(mode)
    ),
    shipmentId: (() => {
      const shipmentId = asString(value.shipmentId ?? value.shipment_id);
      return shipmentId || null;
    })(),
    totalProducts: asNumber(
      value.totalProducts ??
      value.total_products ??
      value.itemCount ??
      value.item_count,
      0
    ),
    totalQuantity: asNumber(value.totalQuantity ?? value.total_quantity, 0),
    totalWeight: asNumber(value.totalWeight ?? value.total_weight_kg ?? value.total_weight, 0),
    totalCO2: asNumber(value.totalCO2 ?? value.total_co2e, 0),
    publishedAt: (() => {
      const publishedAt = value.publishedAt ?? value.published_at;
      return publishedAt ? toIsoString(publishedAt) : undefined;
    })(),
    createdAt: toIsoString(value.createdAt ?? value.created_at),
    updatedAt: toIsoString(value.updatedAt ?? value.updated_at)
  };
};

const normalizeBatchDetail = (value: unknown): ProductBatchDetail | null => {
  const summary = normalizeBatchSummary(value);
  if (!summary || !isObject(value)) return null;

  const items = asArray(value.items).
  map((item) => normalizeBatchItem(item)).
  filter((item): item is ProductBatchItem => item !== null);

  return {
    ...summary,
    items
  };
};

const normalizeBatchListPayload = (payload: unknown): ProductBatchListResult => {
  let rawItems: unknown[] = [];
  let rawPagination: unknown = undefined;

  if (Array.isArray(payload)) {
    rawItems = payload;
  } else if (isObject(payload)) {
    if (Array.isArray(payload.items)) {
      rawItems = payload.items;
      rawPagination = payload.pagination;
    } else if (Array.isArray(payload.batches)) {
      rawItems = payload.batches;
      rawPagination = payload.pagination;
    }
  }

  const items = rawItems.
  map((item) => normalizeBatchSummary(item)).
  filter((item): item is ProductBatchSummary => item !== null);

  return {
    items,
    pagination: normalizePagination(rawPagination, items.length)
  };
};


export const listProductBatches = async (
query: ProductBatchListQuery = {})
: Promise<ProductBatchListResult> => {
  const queryString = toQueryString({
    search: query.search,
    status: query.status,
    page: query.page,
    page_size: query.page_size
  });

  const payload = await api.get<unknown>(`/product-batches${queryString}`);
  return normalizeBatchListPayload(payload);
};

export const getProductBatchById = async (
batchId: string)
: Promise<ProductBatchDetail> => {
  const normalizedBatchId = batchId.trim();
  if (!normalizedBatchId) {
    throw new Error("Batch ID is required.");
  }

  const payload = await api.get<unknown>(
    `/product-batches/${encodeURIComponent(normalizedBatchId)}`
  );
  const normalized = normalizeBatchDetail(payload);

  if (!normalized) {
    throw new Error("Batch not found.");
  }

  return normalized;
};


export {
  inflightProductListRequests,
  isObject,
  asString,
  asNonEmptyString,
  asNumber,
  toIsoString,
  toProductStatus,
  normalizeCarbonResults,
  resolvePublishedStatusForApi,
  writePublishStatusApiMode,
  asArray,
  normalizeBatchSummary,
  normalizeBatchDetail,
  toBatchStatus
};
