import type {
  LogisticsLocation,
  LogisticsPagination,
  LogisticsShipmentDetail,
  LogisticsShipmentLeg,
  LogisticsShipmentListResult,
  LogisticsShipmentProduct,
  LogisticsShipmentStatus,
  LogisticsShipmentSummary,
  LogisticsTransportMode,
  ShipmentMutationResult,
} from "./types";

const UUID_REGEX =
/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const isValidUuid = (value: string) => UUID_REGEX.test(value.trim());

type ApiListPayload = {
  items?: unknown[];
  shipments?: unknown[];
  data?: unknown[];
  pagination?: unknown;
};

export const isObject = (value: unknown): value is Record<string, unknown> =>
typeof value === "object" && value !== null;

export const asString = (value: unknown, fallback = "") => {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return fallback;
};

export const asNumber = (value: unknown, fallback = 0) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

const asArray = <T = unknown,>(value: unknown): T[] =>
Array.isArray(value) ? value as T[] : [];

export const asNullableString = (value: unknown) => {
  const normalized = asString(value).trim();
  return normalized.length > 0 ? normalized : null;
};

const toIsoDatetime = (value: unknown) => {
  const raw = asString(value);
  if (!raw) {
    return new Date().toISOString();
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return parsed.toISOString();
};

const toIsoDate = (value: unknown) => {
  const raw = asString(value);
  if (!raw) return null;

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return parsed.toISOString().slice(0, 10);
};

const normalizeTemporalValue = (value: unknown) => {
  const raw = asString(value).trim();
  if (!raw) return null;
  if (ISO_DATE_ONLY_REGEX.test(raw)) {
    return raw;
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return parsed.toISOString();
};

export const toComparableTime = (value: string | null | undefined) => {
  if (!value) return NaN;
  if (ISO_DATE_ONLY_REGEX.test(value)) {
    const [year, month, day] = value.split("-").map((part) => Number(part));
    return Date.UTC(year, month - 1, day, 12, 0, 0, 0);
  }

  return new Date(value).getTime();
};

const toShipmentStatus = (value: unknown): LogisticsShipmentStatus => {
  const status = asString(value).toLowerCase();
  if (status === "in_transit") return "in_transit";
  if (status === "delivered") return "delivered";
  if (status === "cancelled") return "cancelled";
  return "pending";
};

const toTransportMode = (value: unknown): LogisticsTransportMode => {
  const mode = asString(value).toLowerCase();
  if (mode === "road" || mode === "sea" || mode === "air" || mode === "rail") {
    return mode;
  }
  return "road";
};

const toOptionalTransportMode = (value: unknown): LogisticsTransportMode | null => {
  const mode = asString(value).toLowerCase();
  return mode === "road" || mode === "sea" || mode === "air" || mode === "rail"
    ? mode
    : null;
};

const normalizeLocation = (value: unknown): LogisticsLocation => {
  if (!isObject(value)) {
    return {
      country: "",
      city: "",
      address: "",
      lat: null,
      lng: null
    };
  }

  const latCandidate = value.lat ?? value.latitude;
  const lngCandidate = value.lng ?? value.longitude;
  const lat = latCandidate === null || latCandidate === undefined ?
  null :
  asNumber(latCandidate, NaN);
  const lng = lngCandidate === null || lngCandidate === undefined ?
  null :
  asNumber(lngCandidate, NaN);

  return {
    country: asString(value.country),
    city: asString(value.city),
    address: asString(value.address),
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null
  };
};

const normalizeShipmentLeg = (
value: unknown,
index: number)
: LogisticsShipmentLeg | null => {
  if (!isObject(value)) return null;

  return {
    id: asString(value.id, `leg-${index + 1}`),
    legOrder: Math.max(1, Math.trunc(asNumber(value.legOrder ?? value.leg_order, index + 1))),
    transportMode: toTransportMode(value.transportMode ?? value.transport_mode),
    originLocation: asString(value.originLocation ?? value.origin_location),
    destinationLocation: asString(value.destinationLocation ?? value.destination_location),
    distanceKm: Math.max(0, asNumber(value.distanceKm ?? value.distance_km)),
    durationHours: (() => {
      const raw = value.durationHours ?? value.duration_hours;
      if (raw === null || raw === undefined) return null;
      const duration = asNumber(raw, NaN);
      return Number.isFinite(duration) ? duration : null;
    })(),
    co2e: Math.max(0, asNumber(value.co2e)),
    emissionFactorUsed: (() => {
      const raw = value.emissionFactorUsed ?? value.emission_factor_used;
      if (raw === null || raw === undefined) return null;
      const factor = asNumber(raw, NaN);
      return Number.isFinite(factor) ? factor : null;
    })(),
    carrierName: asString(value.carrierName ?? value.carrier_name),
    vehicleType: asString(value.vehicleType ?? value.vehicle_type)
  };
};

const normalizeShipmentProduct = (
value: unknown,
index: number)
: LogisticsShipmentProduct | null => {
  if (!isObject(value)) return null;

  const productId = asString(value.productId ?? value.product_id);
  if (!productId) return null;

  return {
    id: asString(value.id, `shipment-product-${index + 1}`),
    productId,
    quantity: Math.max(0, Math.trunc(asNumber(value.quantity))),
    weightKg: Math.max(0, asNumber(value.weightKg ?? value.weight_kg)),
    allocatedCo2e: Math.max(0, asNumber(value.allocatedCo2e ?? value.allocated_co2e)),
    sku: asString(value.sku),
    productName: asString(value.productName ?? value.product_name)
  };
};

const normalizeShipmentSummary = (
value: unknown)
: LogisticsShipmentSummary | null => {
  if (!isObject(value)) return null;

  const id = asString(value.id);
  if (!id) return null;

  return {
    id,
    referenceNumber: asString(value.referenceNumber ?? value.reference_number, id),
    status: toShipmentStatus(value.status),
    origin: normalizeLocation(value.origin),
    destination: normalizeLocation(value.destination),
    totalWeightKg: Math.max(0, asNumber(value.totalWeightKg ?? value.total_weight_kg)),
    totalDistanceKm: Math.max(0, asNumber(value.totalDistanceKm ?? value.total_distance_km)),
    totalCo2e: Math.max(0, asNumber(value.totalCo2e ?? value.total_co2e)),
    primaryTransportMode: toOptionalTransportMode(
      value.primaryTransportMode ?? value.primary_transport_mode
    ),
    pendingUntil: normalizeTemporalValue(value.pendingUntil ?? value.pending_until),
    estimatedArrival: toIsoDate(value.estimatedArrival ?? value.estimated_arrival),
    estimatedArrivalAt: normalizeTemporalValue(
      value.estimatedArrivalAt ?? value.estimated_arrival_at ?? value.estimatedArrival ?? value.estimated_arrival
    ),
    actualArrival: toIsoDate(value.actualArrival ?? value.actual_arrival),
    actualArrivalAt: normalizeTemporalValue(
      value.actualArrivalAt ?? value.actual_arrival_at ?? value.actualArrival ?? value.actual_arrival
    ),
    simulationEnabled: value.simulationEnabled === true || value.simulation_enabled === true,
    legsCount: Math.max(0, Math.trunc(asNumber(value.legsCount ?? value.legs_count))),
    productsCount: Math.max(0, Math.trunc(asNumber(value.productsCount ?? value.products_count))),
    createdAt: toIsoDatetime(value.createdAt ?? value.created_at),
    updatedAt: toIsoDatetime(value.updatedAt ?? value.updated_at)
  };
};

export const normalizeShipmentDetail = (value: unknown): LogisticsShipmentDetail | null => {
  const summary = normalizeShipmentSummary(value);
  if (!summary || !isObject(value)) return null;

  const legs = asArray(value.legs).
  map((leg, index) => normalizeShipmentLeg(leg, index)).
  filter((leg): leg is LogisticsShipmentLeg => leg !== null).
  sort((a, b) => a.legOrder - b.legOrder);

  const products = asArray(value.products).
  map((product, index) => normalizeShipmentProduct(product, index)).
  filter((product): product is LogisticsShipmentProduct => product !== null);

  return {
    ...summary,
    companyId: asString(value.companyId ?? value.company_id),
    legs,
    products
  };
};

const defaultPagination = (count: number): LogisticsPagination => ({
  page: 1,
  page_size: count,
  total: count,
  total_pages: count > 0 ? 1 : 0
});

const normalizePagination = (
value: unknown,
fallbackCount: number)
: LogisticsPagination => {
  if (!isObject(value)) return defaultPagination(fallbackCount);

  const page = Math.max(1, Math.trunc(asNumber(value.page, 1)));
  const pageSize = Math.max(
    1,
    Math.trunc(asNumber(value.page_size ?? value.pageSize, 20))
  );
  const total = Math.max(
    0,
    Math.trunc(asNumber(value.total ?? value.total_items, fallbackCount))
  );
  const totalPages = Math.max(
    0,
    Math.trunc(
      asNumber(
        value.total_pages ?? value.totalPages,
        total > 0 ? Math.ceil(total / pageSize) : 0
      )
    )
  );

  return {
    page,
    page_size: pageSize,
    total,
    total_pages: totalPages
  };
};

export const normalizeShipmentsListPayload = (
payload: unknown)
: LogisticsShipmentListResult => {
  let rawItems: unknown[] = [];
  let rawPagination: unknown;

  if (Array.isArray(payload)) {
    rawItems = payload;
  } else if (isObject(payload)) {
    const listPayload = payload as ApiListPayload;
    if (Array.isArray(listPayload.items)) {
      rawItems = listPayload.items;
      rawPagination = listPayload.pagination;
    } else if (Array.isArray(listPayload.shipments)) {
      rawItems = listPayload.shipments;
      rawPagination = listPayload.pagination;
    } else if (Array.isArray(listPayload.data)) {
      rawItems = listPayload.data;
      rawPagination = listPayload.pagination;
    }
  }

  const items = rawItems.
  map((item) => normalizeShipmentSummary(item)).
  filter((item): item is LogisticsShipmentSummary => item !== null);

  return {
    items,
    pagination: normalizePagination(rawPagination, items.length)
  };
};

export const normalizeMutationPayload = (payload: unknown): ShipmentMutationResult => {
  if (!isObject(payload)) {
    throw new Error("Invalid shipment response from server.");
  }

  const id = asString(payload.id);
  if (!id) {
    throw new Error("Shipment id was not returned by server.");
  }

  return {
    id,
    status:
    payload.status === undefined ?
    undefined :
    toShipmentStatus(payload.status),
    updatedAt:
    (payload.updatedAt ?? payload.updated_at) === undefined ?
    undefined :
    toIsoDatetime(payload.updatedAt ?? payload.updated_at),
    createdAt:
    (payload.createdAt ?? payload.created_at) === undefined ?
    undefined :
    toIsoDatetime(payload.createdAt ?? payload.created_at),
    pendingUntil: normalizeTemporalValue(payload.pendingUntil ?? payload.pending_until),
    estimatedArrival: toIsoDate(payload.estimatedArrival ?? payload.estimated_arrival),
    estimatedArrivalAt: normalizeTemporalValue(
      payload.estimatedArrivalAt ?? payload.estimated_arrival_at ?? payload.estimatedArrival ?? payload.estimated_arrival
    ),
    actualArrival: toIsoDate(payload.actualArrival ?? payload.actual_arrival),
    actualArrivalAt: normalizeTemporalValue(
      payload.actualArrivalAt ?? payload.actual_arrival_at ?? payload.actualArrival ?? payload.actual_arrival
    ),
    simulationEnabled:
    (payload.simulationEnabled ?? payload.simulation_enabled) === undefined ?
    undefined :
    (payload.simulationEnabled ?? payload.simulation_enabled) === true
  };
};

export const toQueryString = (params: Record<string, string | number | undefined>) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (typeof value === "string" && value.trim().length === 0) return;
    query.set(key, String(value));
  });

  const serialized = query.toString();
  return serialized.length > 0 ? `?${serialized}` : "";
};

export const toSafePage = (value: unknown, fallback = 1) => {
  const page = Math.trunc(asNumber(value, fallback));
  return Math.max(1, page);
};

export const toSafePageSize = (value: unknown, fallback = 20) => {
  const pageSize = Math.trunc(asNumber(value, fallback));
  return Math.min(100, Math.max(1, pageSize));
};

