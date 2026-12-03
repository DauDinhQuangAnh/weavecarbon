import type {
  AccessoryInput,
  AddressInput,
  CarbonAssessmentResult,
  EnergySourceInput,
  MaterialInput,
  ProductCategory,
  EvidenceDocument,
} from "@/types/domain/product";
import type { TransportLeg } from "@/types/domain/transport";
import type { ProductRecord, ProductStatus } from "./types";
import { normalizeCarbonAuthority } from "./productsAuthority";

const PRODUCT_ID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isValidProductId = (productId: string) =>
  PRODUCT_ID_REGEX.test(productId.trim());

export const isValidBatchId = (batchId: string) =>
  batchId.trim().length > 0;

const emptyAddress: AddressInput = {
  aptSuite: "",
  streetNumber: "",
  street: "",
  ward: "",
  district: "",
  city: "",
  stateRegion: "",
  country: "",
  postalCode: ""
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

export const asNonEmptyString = (value: unknown) => {
  const normalized = asString(value).trim();
  return normalized.length > 0 ? normalized : null;
};

export const asNumber = (value: unknown, fallback = 0) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};



export const asNullableNumber = (value: unknown) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const parsed = toFiniteNumber(value);
  return parsed ?? null;
};

const asBoolean = (value: unknown, fallback = false) => {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    return value !== 0;
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1" || normalized === "yes") {
      return true;
    }
    if (normalized === "false" || normalized === "0" || normalized === "no") {
      return false;
    }
  }
  return fallback;
};

export const asArray = <T = unknown,>(value: unknown): T[] =>
Array.isArray(value) ? value as T[] : [];

const toFiniteNumber = (value: unknown): number | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return undefined;
};

const firstFiniteNumber = (...candidates: unknown[]): number | undefined => {
  for (const candidate of candidates) {
    const parsed = toFiniteNumber(candidate);
    if (parsed !== undefined) {
      return parsed;
    }
  }
  return undefined;
};

const resolveMetricValue = (
primary?: number,
fallback?: number)
: number => {
  const primaryFinite = typeof primary === "number" && Number.isFinite(primary);
  const fallbackFinite = typeof fallback === "number" && Number.isFinite(fallback);

  if (primaryFinite && primary! > 0) return primary!;
  if (fallbackFinite && fallback! > 0) return fallback!;
  if (primaryFinite) return Math.max(0, primary!);
  if (fallbackFinite) return Math.max(0, fallback!);
  return 0;
};


const normalizeTransportLegNodeType = (value: unknown) => {
  const normalized = asString(value).trim().toLowerCase();
  if (
    normalized === "origin_address" ||
    normalized === "destination_address" ||
    normalized === "hub"
  ) {
    return normalized;
  }
  return null;
};

const normalizeTransportLegNodeRef = (value: unknown) => {
  if (!isObject(value)) return undefined;

  const type = normalizeTransportLegNodeType(value.type ?? value.node_type ?? value.kind);
  if (!type) return undefined;

  const hubId = asNonEmptyString(value.hubId ?? value.hub_id ?? value.id);

  return {
    type,
    hubId: type === "hub" ? hubId || undefined : undefined
  } satisfies NonNullable<TransportLeg["fromNode"]>;
};

const isTransportLegGeometryCoordinate = (value: unknown): value is [number, number] =>
  Array.isArray(value) &&
  value.length === 2 &&
  typeof value[0] === "number" &&
  Number.isFinite(value[0]) &&
  typeof value[1] === "number" &&
  Number.isFinite(value[1]);

const normalizeTransportLegGeometry = (value: unknown) => {
  const coordinates = asArray(value).filter(isTransportLegGeometryCoordinate);
  return coordinates.length >= 2 ? coordinates : undefined;
};

const normalizeTransportLegDistanceSource = (value: unknown): TransportLeg["distanceSource"] => {
  const normalized = asString(value).trim().toLowerCase();
  if (
    normalized === "road_route" ||
    normalized === "air_gc" ||
    normalized === "sea_graph" ||
    normalized === "rail_graph" ||
    normalized === "manual"
  ) {
    return normalized;
  }
  return undefined;
};

const normalizeTransportLegDistanceStatus = (value: unknown): TransportLeg["distanceStatus"] => {
  const normalized = asString(value).trim().toLowerCase();
  if (
    normalized === "resolved" ||
    normalized === "pending" ||
    normalized === "estimated" ||
    normalized === "manual"
  ) {
    return normalized;
  }
  return undefined;
};

const normalizeTransportLegSegmentKind = (value: unknown): TransportLeg["segmentKind"] => {
  const normalized = asString(value).trim().toLowerCase();
  if (
    normalized === "feeder" ||
    normalized === "line_haul" ||
    normalized === "transfer"
  ) {
    return normalized;
  }
  return undefined;
};

const DESTINATION_MARKET_ALIASES: Record<string, string> = {
  eu: "eu",
  europeanunion: "eu",
  europe: "eu",
  us: "usa",
  usa: "usa",
  unitedstates: "usa",
  unitedstatesofamerica: "usa",
  america: "usa",
  jp: "japan",
  japan: "japan",
  kr: "korea",
  korea: "korea",
  southkorea: "korea",
  republicofkorea: "korea",
  cn: "china",
  china: "china",
  vn: "vietnam",
  vietnam: "vietnam",
  domestic: "vietnam",
  noidiavietnam: "vietnam",
  other: "other"
};

export const normalizeDestinationMarket = (value: unknown): string => {
  if (value === undefined || value === null) {
    return "";
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    const raw = String(value).trim();
    if (!raw) {
      return "";
    }

    const compactKey = raw.toLowerCase().replace(/[_\-\s]+/g, "");
    return DESTINATION_MARKET_ALIASES[compactKey] || raw.toLowerCase();
  }

  if (Array.isArray(value)) {
    const selected = value.find(
      (entry) =>
      isObject(entry) &&
      Boolean(
        entry.selected ??
        entry.isSelected ??
        entry.default ??
        entry.current ??
        entry.active ?? (
        typeof entry.status === "string" && entry.status.toLowerCase() === "selected")
      )
    );
    if (selected) {
      return normalizeDestinationMarket(selected);
    }

    const normalizedValues = value.
    map((entry) => normalizeDestinationMarket(entry)).
    filter((entry) => entry.length > 0);
    if (normalizedValues.length === 1) {
      return normalizedValues[0];
    }

    return "";
  }

  if (isObject(value)) {
    const explicitCode = normalizeDestinationMarket(
      value.selectedCode ??
      value.selected_code ??
      value.currentCode ??
      value.current_code ??
      value.defaultCode ??
      value.default_code ??
      value.marketCode ??
      value.market_code
    );
    if (explicitCode) {
      return explicitCode;
    }

    const explicitSelection = normalizeDestinationMarket(
      value.selected ??
      value.current ??
      value.default ??
      value.value ??
      value.choice
    );
    if (explicitSelection) {
      return explicitSelection;
    }

    const fromCode = normalizeDestinationMarket(
      value.code ??
      value.marketCode ??
      value.market_code ??
      value.value ??
      value.id
    );
    if (fromCode) {
      return fromCode;
    }

    const fromName = normalizeDestinationMarket(
      value.name ??
      value.label ??
      value.marketName ??
      value.market_name
    );
    if (fromName) {
      return fromName;
    }

    const fromOptions = normalizeDestinationMarket(
      value.options ??
      value.items ??
      value.list ??
      value.values ??
      value.markets ??
      value.destinationMarkets ??
      value.destination_markets
    );
    if (fromOptions) {
      return fromOptions;
    }
  }

  return "";
};


export const toSafePage = (value: unknown, fallback = 1) => {
  const page = asNumber(value, fallback);
  if (!Number.isFinite(page)) return fallback;
  return Math.max(1, Math.trunc(page));
};

export const toSafePageSize = (value: unknown, fallback = 20) => {
  const pageSize = asNumber(value, fallback);
  if (!Number.isFinite(pageSize)) return fallback;
  return Math.min(100, Math.max(1, Math.trunc(pageSize)));
};

export const toIsoString = (value: unknown) => {
  if (typeof value === "string" && value.length > 0) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
    return value;
  }
  return new Date().toISOString();
};


const normalizeProductStatusToken = (value: unknown) =>
asString(value).trim().toLowerCase();

export const isPublishedProductStatus = (value: unknown) => {
  const normalized = normalizeProductStatusToken(value);
  return (
    normalized === "published" ||
    normalized === "active" ||
    normalized === "publish"
  );
};

export const toProductStatus = (value: unknown): ProductStatus => {
  const normalized = normalizeProductStatusToken(value);
  if (isPublishedProductStatus(normalized)) {
    return "published";
  }
  return "draft";
};

const toProductCategory = (value: unknown): ProductCategory => {
  void value; // single-industry product: always textile
  return "textile";
};


export const normalizeAddress = (value: unknown): AddressInput => {
  if (!isObject(value)) {
    return { ...emptyAddress };
  }

  const latValue = value.lat ?? value.latitude;
  const lngValue = value.lng ?? value.longitude;

  const next: AddressInput = {
    aptSuite: asString(
      value.aptSuite ??
        value.apt_suite ??
        value.addressLine2 ??
        value.address_line_2 ??
        value.unitDetails ??
        value.unit_details ??
        value.apartment ??
        value.suite ??
        value.unit
    ),
    streetNumber: asString(value.streetNumber ?? value.street_number),
    street: asString(value.street ?? value.address),
    ward: asString(value.ward ?? value.commune),
    district: asString(value.district ?? value.county),
    city: asString(value.city ?? value.province ?? value.state ?? value.region),
    stateRegion: asString(
      value.stateRegion ??
      value.state_region ??
      value.state ??
      value.province ??
      value.region
    ),
    country: asString(value.country),
    postalCode: asString(
      value.postalCode ??
      value.postal_code ??
      value.zip ??
      value.zipcode
    )
  };

  if (latValue !== undefined && latValue !== null && latValue !== "") {
    next.lat = asNumber(latValue);
  }
  if (lngValue !== undefined && lngValue !== null && lngValue !== "") {
    next.lng = asNumber(lngValue);
  }

  return next;
};

const toCompactKey = (value: unknown) =>
asString(value).
trim().
toLowerCase().
normalize("NFD").
replace(/[\u0300-\u036f]/g, "").
replace(/[^a-z0-9]+/g, "");

const WASTE_RECOVERY_ALIASES: Record<string, "none" | "partial" | "full" | "circular"> = {
  none: "none",
  no: "none",
  khong: "none",
  norecovery: "none",
  partial: "partial",
  partly: "partial",
  motphan: "partial",
  full: "full",
  complete: "full",
  toanphan: "full",
  circular: "circular",
  circularity: "circular",
  closedloop: "circular",
  tuanhoan: "circular"
};

const normalizeWasteRecoveryValue = (value: unknown): string => {
  const raw = asString(value).trim();
  if (!raw) return "";

  const mapped = WASTE_RECOVERY_ALIASES[toCompactKey(raw)];
  if (mapped) return mapped;

  const percentMatch = raw.match(/-?\d+(?:[.,]\d+)?/);
  if (!percentMatch) return raw;

  const parsed = Number(percentMatch[0].replace(",", "."));
  if (!Number.isFinite(parsed)) return raw;
  if (parsed <= 0) return "none";
  if (parsed >= 80) return "full";
  return "partial";
};

const LEGACY_MATERIAL_TO_CATALOG_ID: Record<string, string> = {
  cotton: "cat-cotton-100",
  organiccotton: "cat-cotton-organic",
  recycledcotton: "cat-cotton-recycled",
  polyester: "cat-polyester-100",
  recycledpolyester: "cat-polyester-recycled",
  wool: "cat-wool-100",
  silk: "cat-silk-100",
  linen: "cat-linen-100",
  nylon: "cat-nylon-100",
  bamboo: "cat-bamboo",
  hemp: "cat-hemp",
  tencel: "cat-tencel",
  viscose: "cat-viscose",
  blend: "cat-blend-cotton-poly"
};


const resolveCatalogMaterialId = (value: unknown): string => {
  const raw = asString(value).trim();
  if (!raw) return "";

  if (raw.startsWith("cat-")) {
    return raw;
  }

  return LEGACY_MATERIAL_TO_CATALOG_ID[toCompactKey(raw)] || "";
};

const ACCESSORY_TYPE_ALIASES: Record<string, AccessoryInput["type"]> = {
  button: "button",
  nut: "button",
  zipper: "zipper",
  khoakeo: "zipper",
  thread: "thread",
  chimay: "thread",
  label: "label",
  nhanhmac: "label",
  elastic: "elastic",
  thun: "elastic",
  lining: "lining",
  vailot: "lining",
  padding: "padding",
  dem: "padding",
  mut: "padding",
  other: "other",
  khac: "other"
};

const resolveAccessoryType = (value: unknown): AccessoryInput["type"] => {
  const key = toCompactKey(value);
  if (!key) return "other";
  return ACCESSORY_TYPE_ALIASES[key] || "other";
};

const normalizeMaterials = (value: unknown): MaterialInput[] =>
asArray(value).
filter(isObject).
map((item, index) => {
  const rawMaterialType = asString(
    item.materialType ??
    item.material_type ??
    item.material ??
    item.materialCode ??
    item.material_code ??
    item.materialName ??
    item.material_name ??
    item.name
  ).trim();
  const catalogMaterialId =
  resolveCatalogMaterialId(item.catalogMaterialId ?? item.catalog_material_id) ||
  resolveCatalogMaterialId(rawMaterialType);

  const normalizedMaterialType = catalogMaterialId || rawMaterialType;

  return {
    id: asString(item.id, `material-${index + 1}`),
    materialType: normalizedMaterialType,
    percentage: asNumber(item.percentage),
    source: (() => {
      const source = asString(item.source).toLowerCase();
      if (source === "domestic" || source === "imported" || source === "unknown") {
        return source as MaterialInput["source"];
      }
      return "unknown" as MaterialInput["source"];
    })(),
    certifications: asArray(item.certifications).map((cert) => asString(cert)),
    ...(catalogMaterialId ? { catalogMaterialId } : {})
  };
}).
filter((item) => item.materialType.length > 0);


const normalizeAccessories = (value: unknown): AccessoryInput[] =>
asArray(value).
map((item, index) => {
  if (!isObject(item)) {
    const rawText = asString(item).trim();
    if (!rawText) {
      return {
        id: `accessory-${index + 1}`,
        name: "",
        type: "other" as AccessoryInput["type"],
        weight: undefined
      };
    }

    return {
      id: `accessory-${index + 1}`,
      name: rawText,
      type: resolveAccessoryType(rawText),
      weight: undefined
    };
  }

  const name = asString(
    item.name ??
    item.accessoryName ??
    item.accessory_name ??
    item.label ??
    item.description
  ).trim();
  const type = resolveAccessoryType(
    item.type ??
    item.accessoryType ??
    item.accessory_type ??
    item.category ??
    name
  );
  const weightValue = item.weight ?? item.weightGram ?? item.weight_gram;

  return {
    id: asString(item.id, `accessory-${index + 1}`),
    name: name || asString(item.type ?? item.accessoryType).trim(),
    type,
    weight:
    weightValue === undefined || weightValue === null ?
    undefined :
    asNumber(weightValue)
  };
}).
filter((item) => item.name.length > 0 || item.type.length > 0);

const PRODUCTION_PROCESS_ALIASES: Record<string, string> = {
  knitting: "knitting",
  detkim: "knitting",
  knit: "knitting",
  weaving: "weaving",
  detthoi: "weaving",
  weave: "weaving",
  cuttingsewing: "cutting_sewing",
  cutsew: "cutting_sewing",
  catmay: "cutting_sewing",
  sewing: "cutting_sewing",
  dyeing: "dyeing",
  dye: "dyeing",
  nhuom: "dyeing",
  printing: "printing",
  print: "printing",
  in: "printing",
  finishing: "finishing",
  finish: "finishing",
  hoantat: "finishing"
};

const ENERGY_SOURCE_ALIASES: Record<string, string> = {
  grid: "grid",
  dienluoi: "grid",
  electricitygrid: "grid",
  solar: "solar",
  dienmattroi: "solar",
  solarpower: "solar",
  wind: "wind",
  diengio: "wind",
  windpower: "wind",
  coal: "coal",
  thanda: "coal",
  gas: "gas",
  khidot: "gas",
  mixed: "mixed",
  honhop: "mixed"
};


const normalizeProductionProcesses = (value: unknown): string[] => {
  const normalized = asArray(value).
  map((item) => PRODUCTION_PROCESS_ALIASES[toCompactKey(item)]).
  filter((item): item is string => Boolean(item));

  return Array.from(new Set(normalized));
};

const TRANSPORT_MODE_ALIASES: Record<string, TransportLeg["mode"]> = {
  road: "road",
  truck: "road",
  trucklight: "road",
  truckheavy: "road",
  xetainhe: "road",
  xetainang: "road",
  sea: "sea",
  ship: "sea",
  ocean: "sea",
  taubien: "sea",
  air: "air",
  airplane: "air",
  aviation: "air",
  hangkhong: "air",
  rail: "rail",
  train: "rail",
  duongsat: "rail"
};


const normalizeEnergySources = (value: unknown): EnergySourceInput[] =>
asArray(value).
filter(isObject).
map((item, index) => {
  const source = ENERGY_SOURCE_ALIASES[
  toCompactKey(item.source ?? item.energySource ?? item.energy_source ?? item.type ?? item.name)];
  return {
    id: asString(item.id, `energy-${index + 1}`),
    source: source || "",
    percentage: asNumber(item.percentage ?? item.ratio ?? item.share ?? item.percent),
    recsSold: Boolean(item.recsSold ?? item.recs_sold)
  };
}).
filter((item) => item.source.length > 0);


const resolveTransportLegArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) {
    return value;
  }

  if (!isObject(value)) {
    return [];
  }

  return asArray(
    value.legs ??
    value.transportLegs ??
    value.transport_legs ??
    value.routeLegs ??
    value.route_legs ??
    value.routes
  );
};

const normalizeTransportLegs = (value: unknown): TransportLeg[] =>
resolveTransportLegArray(value).
map((item, index) => {
  if (!isObject(item)) {
    const mode =
    TRANSPORT_MODE_ALIASES[toCompactKey(item)] ??
    "road";
    return {
      id: `leg-${index + 1}`,
      mode,
      estimatedDistance: undefined,
      routeResolved: mode === "road" ? false : undefined
    } as TransportLeg;
  }

  const mode =
  TRANSPORT_MODE_ALIASES[
  toCompactKey(
    item.mode ??
    item.transport_mode ??
    item.transportMode ??
    item.route_type ??
    item.routeType ??
    item.method ??
    item.type)
  ] ??
  "road";

  const estimatedDistanceRaw =
  item.estimatedDistance ??
  item.estimated_distance ??
  item.distanceKm ??
  item.distance_km ??
  item.distance ??
  item.km;
  const normalizedDistance =
  estimatedDistanceRaw === undefined || estimatedDistanceRaw === null ?
  undefined :
  asNumber(estimatedDistanceRaw);
  const emissionFactorRaw =
  item.emissionFactor ??
  item.emission_factor ??
  item.emission_factor_used ??
  item.co2Factor ??
  item.co2_factor ??
  item.factor;
  const normalizedEmissionFactor =
  emissionFactorRaw === undefined || emissionFactorRaw === null ?
  undefined :
  asNumber(emissionFactorRaw);
  const co2KgRaw =
  item.co2Kg ??
  item.co2_kg ??
  item.co2e ??
  item.co2 ??
  item.emission_kg;
  const normalizedCo2Kg =
  co2KgRaw === undefined || co2KgRaw === null ?
  undefined :
  asNumber(co2KgRaw);
  const normalizedRouteResolved =
  item.routeResolved ??
  item.route_resolved ??
  item.is_route_resolved ??
  item.isRouteResolved;
  const normalizedFromNode = normalizeTransportLegNodeRef(
    item.fromNode ??
    item.from_node ??
    item.originNode ??
    item.origin_node ??
    item.startNode ??
    item.start_node
  );
  const normalizedToNode = normalizeTransportLegNodeRef(
    item.toNode ??
    item.to_node ??
    item.destinationNode ??
    item.destination_node ??
    item.endNode ??
    item.end_node
  );
  const normalizedAutoSuggested =
    item.autoSuggested ??
    item.auto_suggested ??
    item.is_auto_suggested ??
    item.isAutoSuggested;
  const normalizedGeometry = normalizeTransportLegGeometry(
    item.geometry ??
    item.routeGeometry ??
    item.route_geometry ??
    item.coordinates
  );
  const normalizedDistanceSource = normalizeTransportLegDistanceSource(
    item.distanceSource ??
    item.distance_source ??
    item.routeDistanceSource ??
    item.route_distance_source
  );
  const normalizedDistanceStatus = normalizeTransportLegDistanceStatus(
    item.distanceStatus ??
    item.distance_status ??
    item.routeDistanceStatus ??
    item.route_distance_status
  );
  const normalizedSegmentKind = normalizeTransportLegSegmentKind(
    item.segmentKind ??
    item.segment_kind ??
    item.legKind ??
    item.leg_kind
  );

  return {
    id: asString(item.id ?? item.leg_id ?? item.legId, `leg-${index + 1}`),
    mode,
    estimatedDistance:
    normalizedDistance !== undefined && Number.isFinite(normalizedDistance) ?
    normalizedDistance :
    undefined,
    emissionFactor:
    normalizedEmissionFactor !== undefined && Number.isFinite(normalizedEmissionFactor) ?
    Math.max(0, normalizedEmissionFactor) :
    undefined,
    co2Kg:
    normalizedCo2Kg !== undefined && Number.isFinite(normalizedCo2Kg) ?
    Math.max(0, normalizedCo2Kg) :
    undefined,
    routeResolved:
    mode === "road" ?
    asBoolean(normalizedRouteResolved, false) :
    undefined,
    fromNode: normalizedFromNode,
    toNode: normalizedToNode,
    autoSuggested: asBoolean(normalizedAutoSuggested, false),
    geometry: normalizedGeometry,
    distanceSource: normalizedDistanceSource,
    distanceStatus: normalizedDistanceStatus,
    segmentKind: normalizedSegmentKind
  } as TransportLeg;
});


export const normalizeCarbonResults = (
value: unknown,
fallbackSource?: Record<string, unknown>,
quantityFallback = 1)
: CarbonAssessmentResult | undefined => {
  const structured = isObject(value) ? value : null;
  const source = isObject(fallbackSource) ? fallbackSource : {};

  const perProductCandidate = structured ? structured.perProduct ?? structured.per_product : undefined;
  const totalBatchCandidate = structured ? structured.totalBatch ?? structured.total_batch : undefined;
  const perProductRaw: Record<string, unknown> = isObject(perProductCandidate) ?
  perProductCandidate :
  {};
  const totalBatchRaw: Record<string, unknown> = isObject(totalBatchCandidate) ?
  totalBatchCandidate :
  {};

  const sourceMaterials = firstFiniteNumber(
    source.materials_co2e,
    source.materialsCO2e,
    source.materials_co2,
    source.materialsCO2
  );
  const sourceProduction = firstFiniteNumber(
    source.production_co2e,
    source.productionCO2e,
    source.production_co2,
    source.productionCO2
  );
  const sourceEnergy = firstFiniteNumber(
    source.energy_co2e,
    source.energyCO2e,
    source.energy_co2,
    source.energyCO2
  );
  const sourceTransport = firstFiniteNumber(
    source.transport_co2e,
    source.transportCO2e,
    source.transport_co2,
    source.transportCO2
  );
  const sourcePackaging = firstFiniteNumber(
    source.packaging_co2e,
    source.packagingCO2e,
    source.packaging_co2,
    source.packagingCO2
  );
  const sourceTotal = firstFiniteNumber(
    source.total_co2e,
    source.totalCO2e,
    source.co2_per_unit,
    source.co2PerUnit,
    source.unit_co2e
  );
  const hasSourceMetrics =
  sourceMaterials !== undefined ||
  sourceProduction !== undefined ||
  sourceEnergy !== undefined ||
  sourceTransport !== undefined ||
  sourcePackaging !== undefined ||
  sourceTotal !== undefined;

  if (!structured && !hasSourceMetrics) {
    return undefined;
  }

  const perProductMaterials = resolveMetricValue(
    firstFiniteNumber(
      perProductRaw.materials,
      perProductRaw.materials_co2e,
      perProductRaw.materials_co2
    ),
    sourceMaterials
  );
  const perProductProduction = resolveMetricValue(
    firstFiniteNumber(
      perProductRaw.production,
      perProductRaw.production_co2e,
      perProductRaw.production_co2
    ),
    sourceProduction
  );
  const perProductEnergy = resolveMetricValue(
    firstFiniteNumber(
      perProductRaw.energy,
      perProductRaw.energy_co2e,
      perProductRaw.energy_co2
    ),
    sourceEnergy
  );
  const perProductTransport = resolveMetricValue(
    firstFiniteNumber(
      perProductRaw.transport,
      perProductRaw.transport_co2e,
      perProductRaw.transport_co2
    ),
    sourceTransport
  );
  const perProductPackaging = resolveMetricValue(
    firstFiniteNumber(
      perProductRaw.packaging,
      perProductRaw.packaging_co2e,
      perProductRaw.packaging_co2
    ),
    sourcePackaging
  );
  const inferredPerProductTotal =
  perProductMaterials +
  perProductProduction +
  perProductEnergy +
  perProductTransport +
  perProductPackaging;
  const perProductTotal = (() => {
    const explicitTotal = resolveMetricValue(
      firstFiniteNumber(
        perProductRaw.total,
        perProductRaw.total_co2e,
        perProductRaw.total_co2
      ),
      sourceTotal
    );
    return explicitTotal > 0 ? explicitTotal : inferredPerProductTotal;
  })();

  const safeQuantity =
  typeof quantityFallback === "number" && Number.isFinite(quantityFallback) && quantityFallback > 0 ?
  quantityFallback :
  1;

  const totalBatchMaterials = resolveMetricValue(
    firstFiniteNumber(totalBatchRaw.materials, totalBatchRaw.materials_co2e, totalBatchRaw.materials_co2),
    perProductMaterials * safeQuantity
  );
  const totalBatchProduction = resolveMetricValue(
    firstFiniteNumber(totalBatchRaw.production, totalBatchRaw.production_co2e, totalBatchRaw.production_co2),
    perProductProduction * safeQuantity
  );
  const totalBatchEnergy = resolveMetricValue(
    firstFiniteNumber(totalBatchRaw.energy, totalBatchRaw.energy_co2e, totalBatchRaw.energy_co2),
    perProductEnergy * safeQuantity
  );
  const totalBatchTransport = resolveMetricValue(
    firstFiniteNumber(totalBatchRaw.transport, totalBatchRaw.transport_co2e, totalBatchRaw.transport_co2),
    perProductTransport * safeQuantity
  );
  const totalBatchPackaging = resolveMetricValue(
    firstFiniteNumber(totalBatchRaw.packaging, totalBatchRaw.packaging_co2e, totalBatchRaw.packaging_co2),
    perProductPackaging * safeQuantity
  );
  const inferredTotalBatch =
  totalBatchMaterials +
  totalBatchProduction +
  totalBatchEnergy +
  totalBatchTransport +
  totalBatchPackaging;
  const totalBatchTotal = (() => {
    const explicitTotal = resolveMetricValue(
      firstFiniteNumber(totalBatchRaw.total, totalBatchRaw.total_co2e, totalBatchRaw.total_co2),
      perProductTotal * safeQuantity
    );
    return explicitTotal > 0 ? explicitTotal : inferredTotalBatch;
  })();

  const confidence = asString(
    structured?.confidenceLevel ??
    structured?.confidence_level ??
    source.confidenceLevel ??
    source.confidence_level
  ).toLowerCase();
  const confidenceLevel: CarbonAssessmentResult["confidenceLevel"] =
  confidence === "high" || confidence === "medium" || confidence === "low" ?
  confidence :
  "medium";
  const confidenceScoreFromPayload = firstFiniteNumber(
    structured?.confidenceScore,
    structured?.confidence_score,
    source.confidenceScore,
    source.confidence_score,
    source.dataConfidenceScore,
    source.data_confidence_score
  );
  const fallbackConfidenceScore =
    confidenceLevel === "high" ? 90 :
    confidenceLevel === "medium" ? 70 :
    50;
  const confidenceScore = (() => {
    const value =
      typeof confidenceScoreFromPayload === "number" && Number.isFinite(confidenceScoreFromPayload) ?
      confidenceScoreFromPayload :
      fallbackConfidenceScore;
    return Math.max(0, Math.min(100, value));
  })();

  return {
    perProduct: {
      materials: perProductMaterials,
      production: perProductProduction,
      energy: perProductEnergy,
      transport: perProductTransport,
      packaging: perProductPackaging,
      total: perProductTotal
    },
    totalBatch: {
      materials: totalBatchMaterials,
      production: totalBatchProduction,
      energy: totalBatchEnergy,
      transport: totalBatchTransport,
      packaging: totalBatchPackaging,
      total: totalBatchTotal
    },
    confidenceLevel,
    confidenceScore,
    proxyUsed: Boolean(
      structured?.proxyUsed ??
      structured?.proxy_used ??
      source.proxyUsed ??
      source.proxy_used
    ),
    proxyNotes: asArray(
      structured?.proxyNotes ??
      structured?.proxy_notes ??
      source.proxyNotes ??
      source.proxy_notes
    ).map((note) => asString(note)),
    scope1: asNullableNumber(structured?.scope1 ?? source.scope1),
    scope2: asNullableNumber(structured?.scope2 ?? source.scope2),
    scope3: asNullableNumber(structured?.scope3 ?? source.scope3),
    co2eRange: (() => {
      const raw =
        structured?.co2eRange ??
        structured?.co2e_range ??
        source.co2eRange ??
        source.co2e_range;
      if (!isObject(raw)) return undefined;
      const min = asNullableNumber(raw.min);
      const max = asNullableNumber(raw.max);
      if (typeof min === "number" && typeof max === "number") {
        return { min, max };
      }
      return undefined;
    })(),
    biogenicCarbon: (() => {
      const raw =
        structured?.biogenicCarbon ??
        structured?.biogenic_carbon ??
        source.biogenicCarbon ??
        source.biogenic_carbon;
      if (!isObject(raw)) return undefined;
      const removed = asNullableNumber(raw.removedKgCO2e ?? raw.removed_kg_co2e);
      if (typeof removed !== "number") return undefined;
      return { removedKgCO2e: removed, note: asString(raw.note) };
    })(),
    gwpBreakdown: (() => {
      const raw =
        structured?.gwpBreakdown ??
        structured?.gwp_breakdown ??
        source.gwpBreakdown ??
        source.gwp_breakdown;
      if (!isObject(raw)) return undefined;
      return {
        fossilKgCO2e: asNumber(raw.fossilKgCO2e ?? raw.fossil_kg_co2e),
        biogenicRemovedKgCO2e: asNumber(raw.biogenicRemovedKgCO2e ?? raw.biogenic_removed_kg_co2e),
        lulucKgCO2e: asNullableNumber(raw.lulucKgCO2e ?? raw.luluc_kg_co2e) ?? null,
        note: asString(raw.note)
      };
    })(),
    methodologyVersion: asNonEmptyString(
      structured?.methodologyVersion ??
      structured?.methodology_version ??
      source.methodologyVersion ??
      source.methodology_version
    ) ?? undefined,
    assumptionsUsed: asArray(
      structured?.assumptionsUsed ??
      structured?.assumptions_used ??
      source.assumptionsUsed ??
      source.assumptions_used
    )
      .map((item) => asString(item))
      .filter(Boolean),
    calculationTermsSchemaVersion: (() => {
      const value = asString(
        structured?.calculationTermsSchemaVersion ??
        structured?.calculation_terms_schema_version ??
        source.calculationTermsSchemaVersion ??
        source.calculation_terms_schema_version
      );
      return value === "carbon-contribution-terms-v1" ? value : undefined;
    })(),
    calculationTerms: asArray(
      structured?.calculationTerms ??
      structured?.calculation_terms ??
      source.calculationTerms ??
      source.calculation_terms
    )
      .filter(isObject)
      .map((item) => ({
        stage: asString(item.stage) as NonNullable<CarbonAssessmentResult["calculationTerms"]>[number]["stage"],
        detail: asString(item.detail),
        activity: asNumber(item.activity),
        activityUnit: asString(item.activityUnit ?? item.activity_unit) as NonNullable<CarbonAssessmentResult["calculationTerms"]>[number]["activityUnit"],
        factorId: asString(item.factorId ?? item.factor_id),
        factorVersionId: asString(item.factorVersionId ?? item.factor_version_id),
        factorValue: asNumber(item.factorValue ?? item.factor_value),
        factorUnit: asString(item.factorUnit ?? item.factor_unit),
        source: asString(item.source),
        sourceUrl: asString(item.sourceUrl ?? item.source_url),
        sourceYear: asNullableNumber(item.sourceYear ?? item.source_year),
        geography: asNonEmptyString(item.geography) ?? undefined,
        boundaryType: asString(item.boundaryType ?? item.boundary_type, "unknown") as NonNullable<CarbonAssessmentResult["calculationTerms"]>[number]["boundaryType"],
        gwpBasis: asString(item.gwpBasis ?? item.gwp_basis, "IPCC_AR5_100y"),
        factorClass: asString(item.factorClass ?? item.factor_class) as NonNullable<CarbonAssessmentResult["calculationTerms"]>[number]["factorClass"],
        isProxy: asBoolean(item.isProxy ?? item.is_proxy),
        kgCo2e: asNumber(item.kgCo2e ?? item.kg_co2e),
        allocation: isObject(item.allocation) ? item.allocation : null
      }))
      .filter((item) => item.factorId && item.factorVersionId && item.activityUnit && item.factorUnit),
    factorSourceSummary: asArray(
      structured?.factorSourceSummary ??
      structured?.factor_source_summary ??
      source.factorSourceSummary ??
      source.factor_source_summary
    )
      .filter(isObject)
      .map((item) => ({
        factorId: asString(item.factorId ?? item.factor_id),
        factorVersionId: asString(
          item.factorVersionId ??
          item.factor_version_id ??
          `${asString(item.factorId ?? item.factor_id)}:legacy`
        ),
        label: asString(item.label),
        stage: asString(item.stage) as NonNullable<CarbonAssessmentResult["factorSourceSummary"]>[number]["stage"],
        unit: asString(item.unit),
        value: asNumber(item.value),
        source: asString(item.source),
        sourceUrl: asString(item.sourceUrl ?? item.source_url),
        geography: asNonEmptyString(item.geography) ?? undefined,
        year: asNullableNumber(item.year) ?? undefined,
        quality: asString(item.quality) as NonNullable<CarbonAssessmentResult["factorSourceSummary"]>[number]["quality"],
        factorClass: asString(
          item.factorClass ??
          item.factor_class ??
          (asBoolean(item.isProxy ?? item.is_proxy) ? "internal_proxy" : "documented_secondary")
        ) as NonNullable<CarbonAssessmentResult["factorSourceSummary"]>[number]["factorClass"],
        boundaryType: asString(
          item.boundaryType ??
          item.boundary_type ??
          "unknown"
        ) as NonNullable<CarbonAssessmentResult["factorSourceSummary"]>[number]["boundaryType"],
        gwpBasis: asString(item.gwpBasis ?? item.gwp_basis, "IPCC_AR5_100y"),
        uncertaintyCv: asNumber(item.uncertaintyCv ?? item.uncertainty_cv, 0.5),
        qualityScores: (() => {
          const qualityScores = item.qualityScores ?? item.quality_scores;
          if (!isObject(qualityScores)) {
            return {
              technologicalRepresentativeness: 5,
              temporalRepresentativeness: 5,
              geographicalRepresentativeness: 5,
              completeness: 5,
              reliability: 5
            };
          }
          return {
            technologicalRepresentativeness: asNumber(
              qualityScores.technologicalRepresentativeness ??
              qualityScores.technological_representativeness,
              5
            ),
            temporalRepresentativeness: asNumber(
              qualityScores.temporalRepresentativeness ?? qualityScores.temporal_representativeness,
              5
            ),
            geographicalRepresentativeness: asNumber(
              qualityScores.geographicalRepresentativeness ??
              qualityScores.geographical_representativeness,
              5
            ),
            completeness: asNumber(qualityScores.completeness, 5),
            reliability: asNumber(qualityScores.reliability, 5)
          };
        })(),
        isProxy: asBoolean(item.isProxy ?? item.is_proxy)
      })),
    dataQualityBreakdown: (() => {
      const raw =
        structured?.dataQualityBreakdown ??
        structured?.data_quality_breakdown ??
        source.dataQualityBreakdown ??
        source.data_quality_breakdown;
      if (!isObject(raw)) return undefined;
      const normalizeAxis = (value: unknown, maxScore: number) => {
        if (!isObject(value)) {
          return { score: 0, maxScore };
        }
        return {
          score: asNumber(value.score),
          maxScore: asNumber(value.maxScore ?? value.max_score, maxScore)
        };
      };
      return {
        completeness: normalizeAxis(raw.completeness, 30),
        specificity: normalizeAxis(raw.specificity, 25),
        geographicRelevance: normalizeAxis(
          raw.geographicRelevance ?? raw.geographic_relevance,
          15
        ),
        transportSpecificity: normalizeAxis(
          raw.transportSpecificity ?? raw.transport_specificity,
          15
        ),
        proxyShare: normalizeAxis(raw.proxyShare ?? raw.proxy_share, 15)
      };
    })()
  };
};


export const normalizeProductFromUnknown = (value: unknown): ProductRecord | null => {
  if (!isObject(value)) return null;

  const payload = isObject(value.payload) ? value.payload : {};
  const source: Record<string, unknown> = { ...payload, ...value };
  const payloadShipment = isObject(payload.shipment) ? payload.shipment : {};
  const sourceShipment = isObject(source.shipment) ? source.shipment : {};
  const payloadDestination = isObject(payload.destination) ? payload.destination : {};
  const sourceDestination = isObject(source.destination) ? source.destination : {};

  const idCandidates = [
  value.id,
  value.productId,
  value.product_id,
  value.productUuid,
  value.product_uuid,
  source.id,
  source.productId,
  source.product_id,
  source.productUuid,
  source.product_uuid,
  payload.id,
  payload.productId,
  payload.product_id,
  payload.productUuid,
  payload.product_uuid].

  map((candidate) => asNonEmptyString(candidate)).
  filter((candidate): candidate is string => Boolean(candidate));

  const id =
  idCandidates.find((candidate) => isValidProductId(candidate)) ||
  idCandidates[0] ||
  "";

  if (!id) return null;

  const createdAt = toIsoString(source.createdAt ?? source.created_at);
  const updatedAt = toIsoString(source.updatedAt ?? source.updated_at);

  const explicitStatusToken = normalizeProductStatusToken(
    source.status ?? source.product_status ?? source.state
  );
  const hasPublishedTimestamp = Boolean(
    asNonEmptyString(source.publishedAt ?? source.published_at)
  );
  const booleanPublishFlag = [
    source.isPublished,
    source.is_published,
    source.active,
    source.is_active
  ].find((candidate) => typeof candidate === "boolean") as boolean | undefined;

  const status: ProductStatus =
    isPublishedProductStatus(explicitStatusToken) ?
      "published" :
    explicitStatusToken === "draft" ?
      "draft" :
    hasPublishedTimestamp ?
      "published" :
    booleanPublishFlag === true ?
      "published" :
      "draft";
  const rawStatus = normalizeProductStatusToken(
    source.status ?? source.product_status ?? source.state
  );
  if (rawStatus === "archived") {
    return null;
  }
  const weightPerUnit =
  source.weightPerUnit !== undefined ?
  asNumber(source.weightPerUnit) :
  source.weight_per_unit !== undefined ?
  asNumber(source.weight_per_unit) :
  source.weight_kg !== undefined ?
  asNumber(source.weight_kg) * 1000 :
  0;

  const destinationMarket = normalizeDestinationMarket(
    payload.destinationMarketCode ??
    payload.destination_market_code ??
    payload.marketCode ??
    payload.market_code ??
    payload.destinationMarket ??
    payload.destination_market ??
    payload.targetMarket ??
    payload.target_market ??
    payload.market ??
    payload.destinationMarkets ??
    payload.destination_markets ??
    payload.destinationCountry ??
    payload.destination_country ??
    payloadDestination.market ??
    payloadDestination.country ??
    payloadShipment.destination_market ??
    (isObject(payloadShipment.destination) ? payloadShipment.destination.country : undefined) ??
    source.destinationMarketCode ??
    source.destination_market_code ??
    source.marketCode ??
    source.market_code ??
    source.destinationMarket ??
    source.destination_market ??
    source.targetMarket ??
    source.target_market ??
    source.market ??
    source.destinationMarkets ??
    source.destination_markets ??
    source.destinationCountry ??
    source.destination_country ??
    sourceDestination.market ??
    sourceDestination.country ??
    sourceShipment.destination_market ??
    (isObject(sourceShipment.destination) ? sourceShipment.destination.country : undefined)
  );

  const estimatedTotalDistance = asNumber(
    payload.estimatedTotalDistance ??
    payload.estimated_total_distance ??
    payload.totalDistanceKm ??
    payload.total_distance_km ??
    payload.distance_km ??
    payloadShipment.total_distance_km ??
    source.estimatedTotalDistance ??
    source.estimated_total_distance ??
    source.totalDistanceKm ??
    source.total_distance_km ??
    source.distance_km ??
    sourceShipment.total_distance_km
  );

  const transportLegs = normalizeTransportLegs(
    payload.transportLegs ??
    payload.transport_legs ??
    payload.legs ??
    payload.routeLegs ??
    payload.route_legs ??
    payload.routes ??
    payloadShipment.legs ??
    source.transportLegs ??
    source.transport_legs ??
    source.legs ??
    source.routeLegs ??
    source.route_legs ??
    source.routes ??
    sourceShipment.legs
  );

  if (transportLegs.length === 0) {
    const fallbackMode =
    TRANSPORT_MODE_ALIASES[
    toCompactKey(
      payload.transportMode ??
      payload.transport_mode ??
      payload.shippingMode ??
      payload.shipping_mode ??
      payload.mode ??
      payloadShipment.transport_mode ??
      source.transportMode ??
      source.transport_mode ??
      source.shippingMode ??
      source.shipping_mode ??
      source.mode ??
      sourceShipment.transport_mode)
    ];

    if (fallbackMode || estimatedTotalDistance > 0) {
      transportLegs.push({
        id: "leg-1",
        mode: fallbackMode ?? "road",
        estimatedDistance: estimatedTotalDistance > 0 ? estimatedTotalDistance : undefined,
        routeResolved: (fallbackMode ?? "road") === "road" ? false : undefined
      });
    }
  }

  return {
    id,
    productCode: asString(source.productCode ?? source.product_code ?? source.sku),
    productName: asString(source.productName ?? source.product_name ?? source.name),
    productType: asString(source.productType ?? source.product_type ?? source.category),
    productCategory: toProductCategory(
      payload.productCategory ?? payload.product_category ?? source.productCategory ?? source.product_category
    ),
    hsCode: asString(payload.hsCode || payload.hs_code || source.hsCode || source.hs_code || payload.cnCode || source.cnCode),
    cnCode: asString(
      payload.cnCode ||
      payload.cn_code ||
      payload.hsCode ||
      payload.hs_code ||
      source.cnCode ||
      source.cn_code ||
      source.hsCode ||
      source.hs_code
    ),
    facility: asString(payload.facility ?? source.facility),
    evidenceDocument: (payload.evidenceDocument ?? payload.evidence_document ?? source.evidenceDocument ?? source.evidence_document) as EvidenceDocument | undefined,
    evidenceLookupCode: asString(
      payload.evidenceLookupCode ??
      payload.evidence_lookup_code ??
      source.evidenceLookupCode ??
      source.evidence_lookup_code
    ),
    supplierCountry: asString(
      payload.supplierCountry ??
      payload.supplier_country ??
      source.supplierCountry ??
      source.supplier_country
    ),
    supplyGap: Boolean(
      payload.supplyGap ??
      payload.supply_gap ??
      source.supplyGap ??
      source.supply_gap ??
      false
    ),
    customsDeclarationNo: asString(
      payload.customsDeclarationNo ??
      payload.customs_declaration_no ??
      source.customsDeclarationNo ??
      source.customs_declaration_no
    ),
    poContractId: asString(
      payload.poContractId ??
      payload.po_contract_id ??
      source.poContractId ??
      source.po_contract_id
    ),
    billOfLadingNo: asString(
      payload.billOfLadingNo ??
      payload.bill_of_lading_no ??
      source.billOfLadingNo ??
      source.bill_of_lading_no
    ),
    containerNo: asString(
      payload.containerNo ??
      payload.container_no ??
      source.containerNo ??
      source.container_no
    ),
    weightPerUnit,
    quantity: asNumber(source.quantity),
    materials: normalizeMaterials(payload.materials ?? source.materials),
    accessories: normalizeAccessories(payload.accessories ?? source.accessories),
    productionProcesses: normalizeProductionProcesses(
      payload.productionProcesses ??
      payload.production_processes ??
      payload.processes ??
      source.productionProcesses ??
      source.production_processes ??
      source.processes
    ),
    energySources: normalizeEnergySources(
      payload.energySources ??
      payload.energy_sources ??
      source.energySources ??
      source.energy_sources
    ),
    manufacturingLocation: asString(
      payload.manufacturingLocation ??
      payload.manufacturing_location ??
      source.manufacturingLocation ??
      source.manufacturing_location
    ),
    wasteRecovery: normalizeWasteRecoveryValue(
      payload.wasteRecovery ??
      payload.waste_recovery ??
      source.wasteRecovery ??
      source.waste_recovery
    ),
    destinationMarket,
    originAddress: normalizeAddress(
      payload.originAddress ??
      payload.origin_address ??
      payload.origin ??
      payload.originLocation ??
      payload.origin_location ??
      payloadShipment.origin ??
      source.originAddress ??
      source.origin_address ??
      source.origin ??
      source.originLocation ??
      source.origin_location ??
      sourceShipment.origin
    ),
    destinationAddress: normalizeAddress(
      payload.destinationAddress ??
      payload.destination_address ??
      payload.destination ??
      payload.destinationLocation ??
      payload.destination_location ??
      payloadShipment.destination ??
      source.destinationAddress ??
      source.destination_address ??
      source.destination ??
      source.destinationLocation ??
      source.destination_location ??
      sourceShipment.destination
    ),
    transportLegs,
    estimatedTotalDistance,
    carbonResults: normalizeCarbonResults(
      payload.carbonResults ??
      payload.carbon_results ??
      source.carbonResults ??
      source.carbon_results,
      source,
      asNumber(source.quantity, 1)
    ),
    carbonAuthority: normalizeCarbonAuthority(
      source.carbonAuthority ?? source.carbon_authority
    ),
    status,
    shipmentId: asNonEmptyString(source.shipmentId ?? source.shipment_id),
    version: Math.max(1, asNumber(source.version, 1)),
    createdAt,
    updatedAt
  };
};


