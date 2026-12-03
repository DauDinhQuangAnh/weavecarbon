import { buildTransportRouteGeometry } from "@/lib/transportRouteGeometry";
import type { TransportLeg } from "@/types/transport";
import {
  DESTINATION_HUBS_BY_MARKET,
  VIETNAM_TRANSFER_HUBS,
  type RouteHub,
  type RouteHubKind,
} from "@/lib/geo/routeHubs";
import type {
  LogisticsLocation,
  LogisticsShipmentDetail,
  LogisticsShipmentLeg,
  LogisticsShipmentStatus,
  LogisticsShipmentSummary,
  LogisticsTransportMode,
} from "./types";
import { asNullableString, asString, toComparableTime } from "./normalizers";

const LOCATION_COORDINATES: Record<string, {lat: number;lng: number;}> = {
  vietnam: { lat: 14.0583, lng: 108.2772 },
  "viet nam": { lat: 14.0583, lng: 108.2772 },
  "ho chi minh": { lat: 10.8231, lng: 106.6297 },
  "ho chi minh city": { lat: 10.8231, lng: 106.6297 },
  "thanh pho ho chi minh": { lat: 10.8231, lng: 106.6297 },
  "tp ho chi minh": { lat: 10.8231, lng: 106.6297 },
  "hcm city": { lat: 10.8231, lng: 106.6297 },
  hanoi: { lat: 21.0285, lng: 105.8542 },
  "ha noi": { lat: 21.0285, lng: 105.8542 },
  tokyo: { lat: 35.6762, lng: 139.6503 },
  japan: { lat: 36.2048, lng: 138.2529 },
  seoul: { lat: 37.5665, lng: 126.978 },
  korea: { lat: 35.9078, lng: 127.7669 },
  "han quoc": { lat: 35.9078, lng: 127.7669 },
  "south korea": { lat: 35.9078, lng: 127.7669 },
  "republic of korea": { lat: 35.9078, lng: 127.7669 },
  goyang: { lat: 37.6584, lng: 126.832 },
  china: { lat: 35.8617, lng: 104.1954 },
  usa: { lat: 37.0902, lng: -95.7129 },
  "united states": { lat: 37.0902, lng: -95.7129 },
  "hoa ky": { lat: 37.0902, lng: -95.7129 },
  "los angeles": { lat: 34.0522, lng: -118.2437 },
  eu: { lat: 50.1109, lng: 8.6821 },
  europe: { lat: 50.1109, lng: 8.6821 },
  netherlands: { lat: 52.1326, lng: 5.2913 },
  rotterdam: { lat: 51.9244, lng: 4.4777 },
  germany: { lat: 51.1657, lng: 10.4515 },
  singapore: { lat: 1.3521, lng: 103.8198 }
};

const normalizeLocationKey = (value: string | null | undefined) =>
String(value ?? "").
normalize("NFD").
replace(/[\u0300-\u036f]/g, "").
toLowerCase().
replace(/[^a-z0-9\s]/g, " ").
replace(/\s+/g, " ").
trim();

const resolveCoordinateByKey = (key: string) => {
  if (!key) return null;
  if (LOCATION_COORDINATES[key]) {
    return LOCATION_COORDINATES[key];
  }

  for (const [candidate, coordinate] of Object.entries(LOCATION_COORDINATES)) {
    if (key.includes(candidate)) {
      return coordinate;
    }
  }

  return null;
};

const interpolate = (
origin: {lat: number;lng: number;},
destination: {lat: number;lng: number;},
progress: number) => (
{
  lat: origin.lat + (destination.lat - origin.lat) * progress,
  lng: origin.lng + (destination.lng - origin.lng) * progress
});

const resolveCoordinates = (location: LogisticsLocation) => {
  if (location.lat !== null && location.lng !== null) {
    return { lat: location.lat, lng: location.lng };
  }

  const cityKey = normalizeLocationKey(location.city);
  const cityCoordinates = resolveCoordinateByKey(cityKey);
  if (cityCoordinates) {
    return cityCoordinates;
  }

  const countryKey = normalizeLocationKey(location.country);
  const countryCoordinates = resolveCoordinateByKey(countryKey);
  if (countryCoordinates) {
    return countryCoordinates;
  }

  const addressKey = normalizeLocationKey(location.address);
  const addressCoordinates = resolveCoordinateByKey(addressKey);
  if (addressCoordinates) {
    return addressCoordinates;
  }

  return { lat: 10.8231, lng: 106.6297 };
};

const modeToTransportLegMode = (mode: LogisticsTransportMode, vehicleType = ""): TransportLeg["mode"] => {
  if (mode === "sea") return "ship";
  if (mode === "air") return "air";
  if (mode === "rail") return "rail";
  // Road legs keep the vehicle class the factor was taken from (e.g. van_diesel → light truck).
  return /van|light|lgv|small/i.test(vehicleType) ? "truck_light" : "truck_heavy";
};

const modeToRouteType = (
mode: LogisticsTransportMode)
: TransportLeg["routeType"] => {
  if (mode === "sea") return "sea";
  if (mode === "air") return "air";
  if (mode === "rail") return "rail";
  return "road";
};

const DEFAULT_EMISSION_FACTOR_BY_MODE: Record<LogisticsTransportMode, number> = {
  road: 0.12226,
  sea: 0.01612,
  air: 0.89939,
  rail: 0.02779
};

const toRadians = (value: number) => value * Math.PI / 180;

const haversineDistanceKm = (
origin: {lat: number;lng: number;},
destination: {lat: number;lng: number;}) =>
{
  const earthRadiusKm = 6371;
  const latDelta = toRadians(destination.lat - origin.lat);
  const lngDelta = toRadians(destination.lng - origin.lng);
  const originLat = toRadians(origin.lat);
  const destinationLat = toRadians(destination.lat);

  const a =
  Math.sin(latDelta / 2) ** 2 +
  Math.cos(originLat) * Math.cos(destinationLat) * Math.sin(lngDelta / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = earthRadiusKm * c;
  return Number.isFinite(distance) ? Math.max(0, distance) : 0;
};

const resolveLegEmissionFactor = (leg: LogisticsShipmentLeg) => {
  if (leg.emissionFactorUsed !== null && leg.emissionFactorUsed > 0) {
    return leg.emissionFactorUsed;
  }
  return DEFAULT_EMISSION_FACTOR_BY_MODE[leg.transportMode];
};

const resolveLegDistanceKm = (
leg: LogisticsShipmentLeg,
fallbackDistanceKm: number,
fallbackOrigin: {lat: number;lng: number;},
fallbackDestination: {lat: number;lng: number;}) =>
{
  if (leg.distanceKm > 0) {
    return leg.distanceKm;
  }

  const geoDistanceKm = haversineDistanceKm(fallbackOrigin, fallbackDestination);
  if (fallbackDistanceKm > 0 && geoDistanceKm > 0) {
    return Math.max(fallbackDistanceKm, geoDistanceKm);
  }
  if (fallbackDistanceKm > 0) {
    return fallbackDistanceKm;
  }
  if (geoDistanceKm > 0) {
    return geoDistanceKm;
  }

  const factor = resolveLegEmissionFactor(leg);
  if (leg.co2e > 0 && factor > 0) {
    return leg.co2e / factor;
  }

  return 0;
};

const resolveLegCo2Kg = (
leg: LogisticsShipmentLeg,
distanceKm: number,
emissionFactor: number) =>
{
  if (leg.co2e > 0) {
    return leg.co2e;
  }
  if (distanceKm > 0 && emissionFactor > 0) {
    return distanceKm * emissionFactor;
  }
  return 0;
};

const locationLabel = (location: LogisticsLocation | null | undefined) => {
  const city = asString(location?.city).trim();
  const country = asString(location?.country).trim();
  if (city && country) return `${city}, ${country}`;
  if (city) return city;
  if (country) return country;
  return "Unknown";
};

const locationLabelMatches = (
  candidate: string | null,
  location: LogisticsLocation) =>
{
  if (!candidate) return false;

  const candidateKey = normalizeLocationKey(candidate);
  if (!candidateKey) return false;

  const cityKey = normalizeLocationKey(location.city);
  const countryKey = normalizeLocationKey(location.country);
  const fullKey = normalizeLocationKey(locationLabel(location));

  if (fullKey && candidateKey === fullKey) return true;
  if (cityKey && (candidateKey === cityKey || candidateKey.includes(cityKey) || cityKey.includes(candidateKey))) {
    return true;
  }
  if (
  countryKey &&
  (candidateKey === countryKey || candidateKey.includes(countryKey) || countryKey.includes(candidateKey)))
  {
    return true;
  }

  return false;
};

const TRANSIT_LABEL_PATTERN = /^transit\s*\d+$/i;

const toHubKindByTransportMode = (
  mode: LogisticsTransportMode)
: RouteHubKind | null => {
  if (mode === "air") return "airport";
  if (mode === "sea") return "port";
  if (mode === "rail") return "rail_terminal";
  return null;
};

type DestinationMarketKey = keyof typeof DESTINATION_HUBS_BY_MARKET;

const inferDestinationMarketKey = (destination: LogisticsLocation): DestinationMarketKey => {
  const normalized = normalizeLocationKey(
    `${destination.country || ""} ${destination.city || ""}`
  );

  if (
    normalized.includes("hoa ky") ||
    normalized.includes("united states") ||
    normalized.includes("usa")
  ) {
    return "usa";
  }
  if (
    normalized.includes("han quoc") ||
    normalized.includes("south korea") ||
    normalized.includes("korea")
  ) {
    return "korea";
  }
  if (
    normalized.includes("nhat ban") ||
    normalized.includes("japan")
  ) {
    return "japan";
  }
  if (
    normalized.includes("trung quoc") ||
    normalized.includes("china")
  ) {
    return "china";
  }
  if (
    normalized.includes("chau au") ||
    normalized.includes("europe") ||
    normalized.includes("eu") ||
    normalized.includes("germany") ||
    normalized.includes("duc") ||
    normalized.includes("france") ||
    normalized.includes("netherlands") ||
    normalized.includes("belgium") ||
    normalized.includes("italy") ||
    normalized.includes("spain")
  ) {
    return "eu";
  }

  return "other";
};

const resolveNearestHub = (
  coordinates: {lat: number;lng: number;},
  hubs: RouteHub[]) => {
  if (!hubs.length) return null as RouteHub | null;

  let nearest = hubs[0];
  let nearestDistance = haversineDistanceKm(coordinates, {
    lat: nearest.lat,
    lng: nearest.lng
  });

  for (let index = 1; index < hubs.length; index += 1) {
    const candidate = hubs[index];
    const distance = haversineDistanceKm(coordinates, {
      lat: candidate.lat,
      lng: candidate.lng
    });
    if (distance < nearestDistance) {
      nearest = candidate;
      nearestDistance = distance;
    }
  }

  return nearest;
};

const buildBoundaryHubs = (shipment: LogisticsShipmentDetail) => {
  if (shipment.legs.length <= 1) return [] as Array<RouteHub | null>;

  const originCoordinates = resolveCoordinates(shipment.origin);
  const destinationCoordinates = resolveCoordinates(shipment.destination);
  const destinationMarket = inferDestinationMarketKey(shipment.destination);
  const destinationHubs =
    DESTINATION_HUBS_BY_MARKET[destinationMarket] ||
    DESTINATION_HUBS_BY_MARKET.other ||
    [];

  const hubs: Array<RouteHub | null> = [];

  for (let boundaryIndex = 1; boundaryIndex < shipment.legs.length; boundaryIndex += 1) {
    const previousLeg = shipment.legs[boundaryIndex - 1];
    const nextLeg = shipment.legs[boundaryIndex];
    const previousMode = previousLeg.transportMode;
    const nextMode = nextLeg.transportMode;

    let modeForHub: LogisticsTransportMode | null = null;
    let useOriginSideHub = false;

    if (previousMode === "road" && nextMode !== "road") {
      modeForHub = nextMode;
      useOriginSideHub = true;
    } else if (previousMode !== "road" && nextMode === "road") {
      modeForHub = previousMode;
      useOriginSideHub = false;
    } else if (previousMode !== "road") {
      // Hai chặng không phải đường bộ liền nhau (vd. tàu → tàu) là điểm trung chuyển giữa đường,
      // không phải cảng đích; không gán tên cảng cụ thể để tránh "Rotterdam → Rotterdam".
      hubs.push(null);
      continue;
    } else if (nextMode !== "road") {
      modeForHub = nextMode;
      useOriginSideHub = true;
    }

    if (!modeForHub) {
      hubs.push(null);
      continue;
    }

    const hubKind = toHubKindByTransportMode(modeForHub);
    if (!hubKind) {
      hubs.push(null);
      continue;
    }

    const candidateHubs = (
      useOriginSideHub ? VIETNAM_TRANSFER_HUBS : destinationHubs
    ).filter((hub) => hub.kind === hubKind);

    const nearestHub = resolveNearestHub(
      useOriginSideHub ? originCoordinates : destinationCoordinates,
      candidateHubs
    );

    hubs.push(nearestHub);
  }

  return hubs;
};

const hubKindToTransportLocationType = (
  kind: RouteHubKind
): TransportLeg["origin"]["type"] => {
  switch (kind) {
    case "airport":
      return "airport";
    case "port":
      return "port";
    case "rail_terminal":
      return "rail_terminal";
    default:
      return "warehouse";
  }
};

const sanitizeTransitPlaceholder = (
  label: string | null,
  replacement: string) => {
  if (!label) return null;
  const trimmed = asString(label).trim();
  if (TRANSIT_LABEL_PATTERN.test(trimmed)) {
    return replacement;
  }
  return trimmed;
};

const resolveLegProgressDistances = (shipment: LogisticsShipmentDetail) => {
  const rawDistances = shipment.legs.map((leg) => Math.max(0, leg.distanceKm));
  const knownDistance = rawDistances.reduce((sum, distance) => sum + distance, 0);
  const unknownCount = rawDistances.filter((distance) => distance <= 0).length;

  if (unknownCount === 0) {
    return rawDistances;
  }

  const remainingDistance = Math.max(0, shipment.totalDistanceKm - knownDistance);
  const fallbackDistancePerUnknown =
  remainingDistance > 0 ?
  remainingDistance / unknownCount :
  knownDistance > 0 ?
  knownDistance / shipment.legs.length :
  shipment.totalDistanceKm > 0 ?
  shipment.totalDistanceKm / shipment.legs.length :
  1;

  return rawDistances.map((distance) =>
  distance > 0 ? distance : fallbackDistancePerUnknown
  );
};

const estimateProgress = (
status: LogisticsShipmentStatus,
createdAt: string,
pendingUntil: string | null,
estimatedArrivalAt: string | null,
estimatedArrival: string | null) =>
{
  if (status === "pending" || status === "cancelled") {
    return 0;
  }
  if (status === "delivered") {
    return 100;
  }

  const transitStart = pendingUntil || createdAt;
  const eta = estimatedArrivalAt || estimatedArrival;

  if (!eta) {
    return 50;
  }

  const created = toComparableTime(transitStart);
  const etaTime = toComparableTime(eta);
  const now = Date.now();
  if (!Number.isFinite(created) || !Number.isFinite(etaTime) || etaTime <= created) {
    return 50;
  }

  const progress = (now - created) / (etaTime - created) * 100;
  return Math.max(5, Math.min(99, Math.round(progress)));
};

const defaultLegType = (
origin: LogisticsLocation,
destination: LogisticsLocation)
: TransportLeg["type"] => {
  const sameCountry =
  asString(origin?.country).trim().toLowerCase() === asString(destination?.country).trim().toLowerCase() &&
  asString(origin?.country).trim().length > 0;
  return sameCountry ? "domestic" : "international";
};

export const formatShipmentLocation = locationLabel;

export const toTrackShipmentStatus = (status: LogisticsShipmentStatus) => status;

export const toTransportLegs = (shipment: LogisticsShipmentDetail): TransportLeg[] => {
  const originCoordinates = resolveCoordinates(shipment.origin);
  const destinationCoordinates = resolveCoordinates(shipment.destination);
  const shipmentType = defaultLegType(shipment.origin, shipment.destination);
  const fallbackRoadFactor = DEFAULT_EMISSION_FACTOR_BY_MODE.road;
  const directRouteDistanceKm = haversineDistanceKm(
    originCoordinates,
    destinationCoordinates
  );

  if (!shipment.legs.length) {
    const inferredDistanceKm =
    shipment.totalDistanceKm > 0 && directRouteDistanceKm > 0 ?
    Math.max(shipment.totalDistanceKm, directRouteDistanceKm) :
    shipment.totalDistanceKm > 0 ?
    shipment.totalDistanceKm :
    directRouteDistanceKm > 0 ?
    directRouteDistanceKm :
    shipment.totalCo2e > 0 ?
    shipment.totalCo2e / fallbackRoadFactor :
    0;
    const emissionFactor =
    shipment.totalDistanceKm > 0 ?
    shipment.totalCo2e / shipment.totalDistanceKm :
    fallbackRoadFactor;
    const co2Kg =
    shipment.totalCo2e > 0 ?
    shipment.totalCo2e :
    inferredDistanceKm * emissionFactor;

    return [
    {
      id: `${shipment.id}-leg-1`,
      legNumber: 1,
      type: shipmentType,
      mode: "truck_heavy",
      origin: {
        name: formatShipmentLocation(shipment.origin),
        lat: originCoordinates.lat,
        lng: originCoordinates.lng,
        type: "address"
      },
      destination: {
        name: formatShipmentLocation(shipment.destination),
        lat: destinationCoordinates.lat,
        lng: destinationCoordinates.lng,
        type: "warehouse"
      },
      distanceKm: inferredDistanceKm,
      emissionFactor,
      co2Kg,
      routeType: "road",
      geometry: buildTransportRouteGeometry({
        mode: "truck_heavy",
        routeType: "road",
        origin: {
          lat: originCoordinates.lat,
          lng: originCoordinates.lng
        },
        destination: {
          lat: destinationCoordinates.lat,
          lng: destinationCoordinates.lng
        },
        originType: "address",
        destinationType: "warehouse"
      })
    }];

  }

  const progressDistances = resolveLegProgressDistances(shipment);
  const totalProgressDistance = progressDistances.reduce((sum, distance) => sum + distance, 0);
  const boundaryHubs = buildBoundaryHubs(shipment);
  const shouldSynthesizeLegLabels =
  shipment.legs.length > 1 &&
  shipment.legs.every((leg) => {
    const origin = asNullableString(leg.originLocation);
    const destination = asNullableString(leg.destinationLocation);
    if (!origin || !destination) return false;
    return (
    locationLabelMatches(origin, shipment.origin) &&
    locationLabelMatches(destination, shipment.destination)
    );
  });

  let traversedDistance = 0;

  return shipment.legs.map((leg, index) => {
    const totalLegs = shipment.legs.length;
    const legProgressDistance = progressDistances[index] || 0;
    const startProgress = totalLegs > 1 ?
    totalProgressDistance > 0 ?
    Math.max(0, Math.min(1, traversedDistance / totalProgressDistance)) :
    index / totalLegs :
    0;
    const endProgress = totalLegs > 1 ?
    totalProgressDistance > 0 ?
    Math.max(0, Math.min(1, (traversedDistance + legProgressDistance) / totalProgressDistance)) :
    (index + 1) / totalLegs :
    1;
    const interpolatedOriginPoint = interpolate(
      originCoordinates,
      destinationCoordinates,
      startProgress
    );
    const interpolatedDestinationPoint = interpolate(
      originCoordinates,
      destinationCoordinates,
      endProgress
    );
    traversedDistance += legProgressDistance;

    const boundaryHubBefore = index > 0 ? boundaryHubs[index - 1] : null;
    const boundaryHubAfter = index < totalLegs - 1 ? boundaryHubs[index] : null;
    const boundaryLabelBefore = boundaryHubBefore?.label || null;
    const boundaryLabelAfter = boundaryHubAfter?.label || null;

    const fallbackOriginPoint =
    index === 0 ?
    originCoordinates :
    boundaryHubBefore ?
    { lat: boundaryHubBefore.lat, lng: boundaryHubBefore.lng } :
    interpolatedOriginPoint;
    const fallbackDestinationPoint =
    index === totalLegs - 1 ?
    destinationCoordinates :
    boundaryHubAfter ?
    { lat: boundaryHubAfter.lat, lng: boundaryHubAfter.lng } :
    interpolatedDestinationPoint;

    const fallbackOriginName =
    index === 0 ?
    formatShipmentLocation(shipment.origin) :
    boundaryLabelBefore || `Điểm trung chuyển ${index}`;
    const fallbackDestinationName =
    index === totalLegs - 1 ?
    formatShipmentLocation(shipment.destination) :
    boundaryLabelAfter || `Điểm trung chuyển ${index + 1}`;

    const originCandidate =
    shouldSynthesizeLegLabels ?
    fallbackOriginName :
    asNullableString(leg.originLocation) || fallbackOriginName;
    const destinationCandidate =
    shouldSynthesizeLegLabels ?
    fallbackDestinationName :
    asNullableString(leg.destinationLocation) || fallbackDestinationName;

    const originName =
    sanitizeTransitPlaceholder(originCandidate, fallbackOriginName) || fallbackOriginName;
    const destinationName =
    sanitizeTransitPlaceholder(destinationCandidate, fallbackDestinationName) || fallbackDestinationName;

    const mode = modeToTransportLegMode(leg.transportMode, leg.vehicleType);
    const routeType = modeToRouteType(leg.transportMode);
    const fallbackDistancePerLeg =
    shipment.totalDistanceKm > 0 ? shipment.totalDistanceKm / totalLegs : 0;
    const emissionFactor = resolveLegEmissionFactor(leg);
    const distanceKm = resolveLegDistanceKm(
      leg,
      fallbackDistancePerLeg,
      fallbackOriginPoint,
      fallbackDestinationPoint
    );
    const co2Kg = resolveLegCo2Kg(leg, distanceKm, emissionFactor);

    const originLocation = {
      name: originName,
      lat: fallbackOriginPoint.lat,
      lng: fallbackOriginPoint.lng,
      type:
      boundaryHubBefore ?
      hubKindToTransportLocationType(boundaryHubBefore.kind) :
      mode === "ship" ?
      "port" :
      mode === "air" ?
      "airport" :
      "address"
    } satisfies TransportLeg["origin"];

    const destinationLocation = {
      name: destinationName,
      lat: fallbackDestinationPoint.lat,
      lng: fallbackDestinationPoint.lng,
      type:
      boundaryHubAfter ?
      hubKindToTransportLocationType(boundaryHubAfter.kind) :
      mode === "ship" ?
      "port" :
      mode === "air" ?
      "airport" :
      "warehouse"
    } satisfies TransportLeg["destination"];

    return {
      id: leg.id || `${shipment.id}-leg-${index + 1}`,
      legNumber: Math.max(1, leg.legOrder || index + 1),
      type: shipmentType,
      mode,
      origin: originLocation,
      destination: destinationLocation,
      distanceKm,
      emissionFactor,
      co2Kg,
      routeType,
      geometry: buildTransportRouteGeometry({
        mode,
        routeType,
        origin: {
          lat: originLocation.lat,
          lng: originLocation.lng
        },
        destination: {
          lat: destinationLocation.lat,
          lng: destinationLocation.lng
        },
        originType: originLocation.type,
        destinationType: destinationLocation.type
      })
    };
  });
};

export const inferShipmentProgress = (
shipment: LogisticsShipmentSummary | LogisticsShipmentDetail) =>
estimateProgress(
  shipment.status,
  shipment.createdAt,
  shipment.pendingUntil,
  shipment.estimatedArrivalAt,
  shipment.estimatedArrival
);

export const resolveShipmentEta = (
shipment: LogisticsShipmentSummary | LogisticsShipmentDetail) =>
shipment.actualArrivalAt ||
shipment.estimatedArrivalAt ||
shipment.actualArrival ||
shipment.estimatedArrival;

