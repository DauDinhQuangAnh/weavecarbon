import {
  fetchRoadRoute,
  type RoadRouteFailureReason,
  type RoadRoutePointSource,
  type RoutePoint
} from "@/lib/roadRouting";
import { resolveRailRouteGeometry } from "@/lib/railRouting";
import { resolveSeaRouteGeometry } from "@/lib/seaRouting";
import {
  EXPORT_CORRIDORS,
  type ExportCorridor,
  type RouteHub,
  type RouteMarketScope
} from "../routeHubs";
import type { AddressInput, TransportLeg } from "../types";
import {
  DEFAULT_LINE_HAUL_DISTANCE_MULTIPLIER,
  DEFAULT_LINE_HAUL_HANDLING_HOURS,
  DIRECT_AIR_MIN_DISTANCE_KM,
  DIRECT_RAIL_MIN_DISTANCE_KM,
  DOMESTIC_AIR_MIN_DISTANCE_KM,
  DOMESTIC_RAIL_MIN_DISTANCE_KM,
  MAX_ACCESS_HUBS,
  MAX_ACCESS_HUBS_PER_KIND,
  MAX_ACCESS_HUB_PREFILTER,
  MAX_CLUSTER_TRANSFER_DISTANCE_KM,
  MODE_SPEED_KM_PER_HOUR,
  ROAD_FALLBACK_DISTANCE_MULTIPLIER,
  SNAP_FAR_DISTANCE_KM,
  TRANSPORT_MODE_FACTORS,
  type AccessHubCandidate,
  type CandidateLeg,
  type DirectHubRole,
  type DirectedCorridor,
  type SuggestedRoute,
} from "./types";

export const isFiniteNumber = (value: number | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

const toRadians = (value: number) => (value * Math.PI) / 180;

export const calculateGreatCircleDistanceKm = (
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
) => {
  const earthRadiusKm = 6371;
  const dLat = toRadians(toLat - fromLat);
  const dLng = toRadians(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(fromLat)) *
      Math.cos(toRadians(toLat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
};

export const roundDistanceKm = (value: number) =>
  Math.round((Math.max(0, value) + Number.EPSILON) * 10) / 10;

export const roundMetric = (value: number) =>
  Math.round((value + Number.EPSILON) * 1000) / 1000;

export const compareNumbers = (left: number, right: number, epsilon = 0.0001) => {
  if (Math.abs(left - right) <= epsilon) {
    return 0;
  }
  return left < right ? -1 : 1;
};

export const normalizeMarketScope = (value: string | null | undefined): RouteMarketScope => {
  const normalized = String(value || "").trim().toLowerCase();
  if (
    normalized === "vietnam" ||
    normalized === "usa" ||
    normalized === "eu" ||
    normalized === "korea" ||
    normalized === "japan" ||
    normalized === "china" ||
    normalized === "asean" ||
    normalized === "australia" ||
    normalized === "other"
  ) {
    return normalized;
  }
  return "other";
};

// Infer destination market from coordinates when user hasn't explicitly selected one.
// Checked in priority order: smaller/more specific regions before broad ones.
export const inferDestinationMarketFromCoordinates = (lat: number, lng: number): RouteMarketScope => {
  // Vietnam (narrow bounds)
  if (lat >= 8.3 && lat <= 23.4 && lng >= 102.1 && lng <= 109.5) return "vietnam";
  // Japan (island chain)
  if (lat >= 30.0 && lat <= 45.5 && lng >= 129.0 && lng <= 146.0) return "japan";
  // South Korea
  if (lat >= 33.0 && lat <= 38.6 && lng >= 125.0 && lng <= 130.0) return "korea";
  // Australia + New Zealand
  if (lat >= -47.0 && lat <= -10.0 && lng >= 112.0 && lng <= 179.0) return "australia";
  // ASEAN (Thailand, Malaysia, Indonesia, Philippines, Myanmar, Cambodia, Laos, Singapore, Brunei)
  if (lat >= -11.0 && lat <= 28.0 && lng >= 92.0 && lng <= 142.0) return "asean";
  // China (mainland — after ASEAN to avoid capturing SE Asia)
  if (lat >= 18.0 && lat <= 53.5 && lng >= 73.5 && lng <= 135.0) return "china";
  // Europe (broad: from Iceland to Eastern Turkey)
  if (lat >= 34.0 && lat <= 71.5 && lng >= -24.0 && lng <= 45.0) return "eu";
  // North America (USA + Canada, treat as USA market)
  if (lat >= 24.0 && lat <= 71.0 && lng >= -168.0 && lng <= -52.0) return "usa";
  return "other";
};

export const toRoutePoint = (address: AddressInput): RoutePoint | null =>
  isFiniteNumber(address.lat) && isFiniteNumber(address.lng) ?
    {
      lat: address.lat,
      lng: address.lng
    } :
    null;

export const createHubNodeRef = (hubId: string) =>
  ({
    type: "hub",
    hubId
  }) satisfies NonNullable<TransportLeg["fromNode"]>;

export const estimateRoadDistanceKm = (origin: RoutePoint, destination: RoutePoint) =>
  roundDistanceKm(
    Math.max(
      20,
      calculateGreatCircleDistanceKm(origin.lat, origin.lng, destination.lat, destination.lng) *
        ROAD_FALLBACK_DISTANCE_MULTIPLIER
    )
  );

export const buildRoadLegId = (
  fromNode: NonNullable<TransportLeg["fromNode"]>,
  toNode: NonNullable<TransportLeg["toNode"]>,
  segmentKind: NonNullable<TransportLeg["segmentKind"]>
) => `road:${segmentKind}:${fromNode.type}:${fromNode.hubId || ""}:${toNode.type}:${toNode.hubId || ""}`;

export const buildLineHaulLegId = (mode: TransportLeg["mode"], corridorId: string) =>
  `${mode}:linehaul:${corridorId}`;

export const buildRouteKey = (legs: CandidateLeg[]) =>
  legs
    .map((leg) =>
      [
        leg.mode,
        leg.segmentKind,
        leg.fromNode.type,
        leg.fromNode.hubId || "",
        leg.toNode.type,
        leg.toNode.hubId || "",
        leg.corridorId || "",
        leg.distanceStatus
      ].join(":")
    )
    .join("|");

export const corridorMatchesMarket = (corridor: ExportCorridor, market: RouteMarketScope) =>
  corridor.marketScope.includes("global") ||
  corridor.marketScope.includes(market) ||
  (market === "vietnam" && corridor.marketScope.includes("vietnam"));

export const buildDirectedCorridors = (market: RouteMarketScope) =>
  EXPORT_CORRIDORS.filter((corridor) => corridorMatchesMarket(corridor, market))
    .flatMap((corridor) => {
      const forward: DirectedCorridor = {
        ...corridor,
        directionKey: `${corridor.id}:forward`,
        reverse: false,
        travelFromHubId: corridor.fromHubId,
        travelToHubId: corridor.toHubId
      };

      if (!corridor.bidirectional) {
        return [forward];
      }

      const reverse: DirectedCorridor = {
        ...corridor,
        directionKey: `${corridor.id}:reverse`,
        reverse: true,
        travelFromHubId: corridor.toHubId,
        travelToHubId: corridor.fromHubId
      };

      return [forward, reverse];
    })
    .sort((left, right) => left.directionKey.localeCompare(right.directionKey));

export const buildCorridorAdjacency = (corridors: DirectedCorridor[]) => {
  const adjacency = new Map<string, DirectedCorridor[]>();

  for (const corridor of corridors) {
    const current = adjacency.get(corridor.travelFromHubId) || [];
    current.push(corridor);
    adjacency.set(corridor.travelFromHubId, current);
  }

  for (const [hubId, items] of adjacency.entries()) {
    adjacency.set(
      hubId,
      [...items].sort((left, right) => left.directionKey.localeCompare(right.directionKey))
    );
  }

  return adjacency;
};

export const sortHubsByDistance = (point: RoutePoint | null, hubs: RouteHub[]) =>
  [...hubs].sort((left, right) => {
    if (!point) {
      return left.id.localeCompare(right.id);
    }

    const leftDistance = calculateGreatCircleDistanceKm(point.lat, point.lng, left.lat, left.lng);
    const rightDistance = calculateGreatCircleDistanceKm(point.lat, point.lng, right.lat, right.lng);
    const byDistance = compareNumbers(leftDistance, rightDistance, 0.001);

    if (byDistance !== 0) {
      return byDistance;
    }

    return left.id.localeCompare(right.id);
  });

export const isClusterTransferCandidate = (left: RouteHub, right: RouteHub) =>
  left.id !== right.id &&
  left.clusterId === right.clusterId &&
  calculateGreatCircleDistanceKm(left.lat, left.lng, right.lat, right.lng) <=
    MAX_CLUSTER_TRANSFER_DISTANCE_KM;

export const countLongHaulModeSwitches = (modes: TransportLeg["mode"][]) => {
  let count = 0;

  for (let index = 1; index < modes.length; index += 1) {
    if (modes[index] !== modes[index - 1]) {
      count += 1;
    }
  }

  return count;
};

export const routeMatchesRequiredLongHaulMode = (
  route: SuggestedRoute,
  requiredLongHaulMode: TransportLeg["mode"] | undefined
) => {
  if (!requiredLongHaulMode) {
    return true;
  }

  const nonRoadModes = route.legs.filter((leg) => leg.mode !== "road").map((leg) => leg.mode);
  if (requiredLongHaulMode === "road") {
    return nonRoadModes.length === 0;
  }

  return nonRoadModes.includes(requiredLongHaulMode);
};

export const getFallbackLongHaulMode = (
  destinationMarket: RouteMarketScope,
  totalDistanceKm: number
): TransportLeg["mode"] => {
  if (destinationMarket === "vietnam") {
    return totalDistanceKm >= DOMESTIC_AIR_MIN_DISTANCE_KM ?
        "air" :
      totalDistanceKm >= DOMESTIC_RAIL_MIN_DISTANCE_KM ?
        "rail" :
        "road";
  }

  if (destinationMarket === "usa" || destinationMarket === "eu") {
    if (destinationMarket === "eu" && totalDistanceKm <= 12000) {
      return "rail";
    }
    return "sea";
  }

  if (destinationMarket === "korea" || destinationMarket === "japan") {
    return "air";
  }

  if (destinationMarket === "china") {
    return "rail";
  }

  if (destinationMarket === "asean") {
    return totalDistanceKm <= 2500 ? "sea" : "air";
  }

  if (destinationMarket === "australia") {
    return "sea";
  }

  return totalDistanceKm <= 4500 ? "air" : "sea";
};

export const buildRoadLegFromResolution = (
  id: string,
  origin: RoutePoint,
  destination: RoutePoint,
  fromNode: NonNullable<TransportLeg["fromNode"]>,
  toNode: NonNullable<TransportLeg["toNode"]>,
  segmentKind: NonNullable<TransportLeg["segmentKind"]>,
  resolution:
    | Awaited<ReturnType<typeof fetchRoadRoute>>
    | {
        failureReason: RoadRouteFailureReason;
        ok: false;
      },
  feederSide?: "destination" | "origin"
): CandidateLeg => {
  const emissionFactor = TRANSPORT_MODE_FACTORS.road || 0;

  if ("ok" in resolution && resolution.ok) {
    const estimatedDistance = roundDistanceKm(resolution.route.distanceKm);
    return {
      id,
      mode: "road",
      segmentKind,
      fromNode,
      toNode,
      feederSide,
      estimatedDistance,
      geometry: resolution.route.geometry,
      distanceSource: "road_route",
      distanceStatus: "resolved",
      routeResolved: true,
      emissionFactor,
      co2PerTonKg: roundMetric(estimatedDistance * emissionFactor),
      co2Kg: roundMetric(estimatedDistance * emissionFactor),
      etaHours: roundMetric(resolution.route.durationMinutes / 60),
      snappedOrigin:
        fromNode.type === "origin_address" ? resolution.route.resolvedOrigin : undefined,
      snappedDestination:
        toNode.type === "destination_address" ? resolution.route.resolvedDestination : undefined
    };
  }

  const estimatedDistance = estimateRoadDistanceKm(origin, destination);
  return {
    id,
    mode: "road",
    segmentKind,
    fromNode,
    toNode,
    feederSide,
    estimatedDistance,
    distanceSource: "road_route",
    distanceStatus: "estimated",
    routeResolved: false,
    emissionFactor,
    co2PerTonKg: roundMetric(estimatedDistance * emissionFactor),
    co2Kg: roundMetric(estimatedDistance * emissionFactor),
    etaHours: roundMetric(estimatedDistance / MODE_SPEED_KM_PER_HOUR.road),
    roadFailureReason: resolution.failureReason
  };
};

export const buildPendingRoadLeg = (
  fromNode: NonNullable<TransportLeg["fromNode"]>,
  toNode: NonNullable<TransportLeg["toNode"]>,
  segmentKind: NonNullable<TransportLeg["segmentKind"]>,
  autoSuggested: boolean
): SuggestedRoute["legs"][number] => ({
  mode: "road",
  fromNode,
  toNode,
  autoSuggested,
  distanceSource: "road_route",
  distanceStatus: "pending",
  routeResolved: false,
  segmentKind
});

export const resolveRoadLeg = async ({
  destination,
  destinationSource,
  feederSide,
  fromNode,
  id,
  origin,
  originSource,
  segmentKind,
  toNode
}: {
  destination: RoutePoint;
  destinationSource?: RoadRoutePointSource;
  feederSide?: "destination" | "origin";
  fromNode: NonNullable<TransportLeg["fromNode"]>;
  id: string;
  origin: RoutePoint;
  originSource?: RoadRoutePointSource;
  segmentKind: NonNullable<TransportLeg["segmentKind"]>;
  toNode: NonNullable<TransportLeg["toNode"]>;
}) => {
  const resolution = await fetchRoadRoute(origin, destination, {
    destinationSource,
    originSource
  });

  return buildRoadLegFromResolution(
    id,
    origin,
    destination,
    fromNode,
    toNode,
    segmentKind,
    resolution,
    feederSide
  );
};

export const buildStraightAirGeometry = (origin: RoutePoint, destination: RoutePoint): TransportLeg["geometry"] => [
  [origin.lng, origin.lat],
  [destination.lng, destination.lat]
];

export const buildCorridorLineHaulLeg = (
  corridor: DirectedCorridor,
  fromHub: RouteHub,
  toHub: RouteHub
): CandidateLeg | null => {
  const fromNode = createHubNodeRef(fromHub.id);
  const toNode = createHubNodeRef(toHub.id);
  const emissionFactor = TRANSPORT_MODE_FACTORS[corridor.mode] || 0;
  const distanceMultiplier =
    corridor.distanceMultiplier || DEFAULT_LINE_HAUL_DISTANCE_MULTIPLIER[corridor.mode];
  const handlingHours = corridor.handlingHours || DEFAULT_LINE_HAUL_HANDLING_HOURS[corridor.mode];

  if (corridor.mode === "air") {
    const baseDistanceKm = calculateGreatCircleDistanceKm(
      fromHub.lat,
      fromHub.lng,
      toHub.lat,
      toHub.lng
    );

    if (baseDistanceKm < DIRECT_AIR_MIN_DISTANCE_KM) {
      return null;
    }

    const estimatedDistance = roundDistanceKm(baseDistanceKm * distanceMultiplier);
    return {
      id: buildLineHaulLegId("air", corridor.directionKey),
      corridorId: corridor.id,
      mode: "air",
      segmentKind: "line_haul",
      fromNode,
      toNode,
      estimatedDistance,
      geometry: buildStraightAirGeometry(
        { lat: fromHub.lat, lng: fromHub.lng },
        { lat: toHub.lat, lng: toHub.lng }
      ),
      distanceSource: "air_gc",
      distanceStatus: "resolved",
      routeResolved: true,
      emissionFactor,
      co2PerTonKg: roundMetric(estimatedDistance * emissionFactor),
      co2Kg: roundMetric(estimatedDistance * emissionFactor),
      etaHours: roundMetric(estimatedDistance / MODE_SPEED_KM_PER_HOUR.air + handlingHours)
    };
  }

  if (corridor.mode === "sea") {
    const resolved = resolveSeaRouteGeometry({
      origin: { lat: fromHub.lat, lng: fromHub.lng },
      destination: { lat: toHub.lat, lng: toHub.lng },
      originType: fromHub.kind,
      destinationType: toHub.kind
    });

    if (!resolved) {
      return null;
    }

    const estimatedDistance = roundDistanceKm(resolved.distanceKm * distanceMultiplier);
    return {
      id: buildLineHaulLegId("sea", corridor.directionKey),
      corridorId: corridor.id,
      mode: "sea",
      segmentKind: "line_haul",
      fromNode,
      toNode,
      estimatedDistance,
      geometry: resolved.geometry,
      distanceSource: "sea_graph",
      distanceStatus: "resolved",
      routeResolved: true,
      emissionFactor,
      co2PerTonKg: roundMetric(estimatedDistance * emissionFactor),
      co2Kg: roundMetric(estimatedDistance * emissionFactor),
      etaHours: roundMetric(estimatedDistance / MODE_SPEED_KM_PER_HOUR.sea + handlingHours)
    };
  }

  if (corridor.mode === "rail") {
    const resolved = resolveRailRouteGeometry({
      origin: { lat: fromHub.lat, lng: fromHub.lng },
      destination: { lat: toHub.lat, lng: toHub.lng },
      originType: fromHub.kind,
      destinationType: toHub.kind
    });

    if (!resolved || resolved.distanceKm < DIRECT_RAIL_MIN_DISTANCE_KM) {
      return null;
    }

    const estimatedDistance = roundDistanceKm(resolved.distanceKm * distanceMultiplier);
    return {
      id: buildLineHaulLegId("rail", corridor.directionKey),
      corridorId: corridor.id,
      mode: "rail",
      segmentKind: "line_haul",
      fromNode,
      toNode,
      estimatedDistance,
      geometry: resolved.geometry,
      distanceSource: "rail_graph",
      distanceStatus: "resolved",
      routeResolved: true,
      emissionFactor,
      co2PerTonKg: roundMetric(estimatedDistance * emissionFactor),
      co2Kg: roundMetric(estimatedDistance * emissionFactor),
      etaHours: roundMetric(estimatedDistance / MODE_SPEED_KM_PER_HOUR.rail + handlingHours)
    };
  }

  return null;
};

export const buildDomesticLineHaulLeg = (
  mode: Extract<TransportLeg["mode"], "air" | "rail">,
  originHub: RouteHub,
  destinationHub: RouteHub
): CandidateLeg | null => {
  const pseudoCorridor: DirectedCorridor = {
    id: `domestic-${mode}-${originHub.id}-${destinationHub.id}`,
    mode,
    fromHubId: originHub.id,
    toHubId: destinationHub.id,
    bidirectional: true,
    marketScope: ["vietnam"],
    distanceMultiplier: DEFAULT_LINE_HAUL_DISTANCE_MULTIPLIER[mode],
    handlingHours: DEFAULT_LINE_HAUL_HANDLING_HOURS[mode],
    directionKey: `domestic-${mode}-${originHub.id}-${destinationHub.id}:forward`,
    reverse: false,
    travelFromHubId: originHub.id,
    travelToHubId: destinationHub.id
  };

  return buildCorridorLineHaulLeg(pseudoCorridor, originHub, destinationHub);
};

export const getSnappedFarPenalty = (sourcePoint: RoutePoint, snappedPoint: RoutePoint | undefined) =>
  snappedPoint &&
  compareNumbers(
    calculateGreatCircleDistanceKm(sourcePoint.lat, sourcePoint.lng, snappedPoint.lat, snappedPoint.lng),
    SNAP_FAR_DISTANCE_KM,
    0.01
  ) > 0;

export const sortAndLimitAccessHubs = (candidates: AccessHubCandidate[]) => {
  const countsByKind = new Map<RouteHub["kind"], number>();
  const result: AccessHubCandidate[] = [];

  for (const candidate of [...candidates].sort((left, right) => {
    const byScore = compareNumbers(left.accessScore, right.accessScore, 0.001);
    if (byScore !== 0) {
      return byScore;
    }

    const byDistance = compareNumbers(left.leg.estimatedDistance, right.leg.estimatedDistance, 0.001);
    if (byDistance !== 0) {
      return byDistance;
    }

    return left.hub.id.localeCompare(right.hub.id);
  })) {
    const currentCount = countsByKind.get(candidate.hub.kind) || 0;
    if (currentCount >= MAX_ACCESS_HUBS_PER_KIND) {
      continue;
    }

    result.push(candidate);
    countsByKind.set(candidate.hub.kind, currentCount + 1);
    if (result.length >= MAX_ACCESS_HUBS) {
      break;
    }
  }

  return result;
};

export const resolveAccessHubs = async ({
  directHubIds,
  hubPool,
  point,
  pointSource,
  role
}: {
  directHubIds: Set<string>;
  hubPool: RouteHub[];
  point: RoutePoint | null;
  pointSource?: RoadRoutePointSource;
  role: DirectHubRole;
}) => {
  if (!point || hubPool.length === 0) {
    return [];
  }

  const topHubs = sortHubsByDistance(point, hubPool).slice(0, MAX_ACCESS_HUB_PREFILTER);
  const candidates = await Promise.all(
    topHubs.map(async (hub) => {
      const hubPoint = { lat: hub.lat, lng: hub.lng };
      const leg =
        role === "origin" ?
          await resolveRoadLeg({
            id: buildRoadLegId({ type: "origin_address" }, createHubNodeRef(hub.id), "feeder"),
            origin: point,
            destination: hubPoint,
            originSource: pointSource,
            destinationSource:
              hub.kind === "airport" ? "hub_airport" :
              hub.kind === "port" ? "hub_port" :
                "hub_rail_terminal",
            fromNode: { type: "origin_address" },
            toNode: createHubNodeRef(hub.id),
            segmentKind: "feeder",
            feederSide: "origin"
          }) :
          await resolveRoadLeg({
            id: buildRoadLegId(createHubNodeRef(hub.id), { type: "destination_address" }, "feeder"),
            origin: hubPoint,
            destination: point,
            originSource:
              hub.kind === "airport" ? "hub_airport" :
              hub.kind === "port" ? "hub_port" :
                "hub_rail_terminal",
            destinationSource: pointSource,
            fromNode: createHubNodeRef(hub.id),
            toNode: { type: "destination_address" },
            segmentKind: "feeder",
            feederSide: "destination"
          });

      const snappedFar =
        role === "origin" ?
          getSnappedFarPenalty(point, leg.snappedOrigin) :
          getSnappedFarPenalty(point, leg.snappedDestination);
      const directPenalty = directHubIds.has(hub.id) ? 0 : 15;

      return {
        accessScore:
          leg.estimatedDistance +
          (leg.distanceStatus !== "resolved" ? 80 : 0) +
          (snappedFar ? 20 : 0) +
          directPenalty,
        hub,
        leg
      } satisfies AccessHubCandidate;
    })
  );

  return sortAndLimitAccessHubs(candidates);
};

