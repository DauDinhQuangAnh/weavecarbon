import type {
  RoadRouteFailureReason,
  RoadRoutePointSource,
  RoutePoint
} from "@/lib/roadRouting";
import type {
  ExportCorridor,
  RouteHub
} from "../routeHubs";
import { TRANSPORT_MODES, type AddressInput, type TransportLeg } from "../types";

export type SuggestedRoute = {
  longHaulMode: TransportLeg["mode"];
  legs: Array<{
    autoSuggested?: boolean;
    co2Kg?: number;
    co2PerTonKg?: number;
    distanceSource?: TransportLeg["distanceSource"];
    distanceStatus?: TransportLeg["distanceStatus"];
    emissionFactor?: number;
    estimatedDistance?: number;
    fromNode?: TransportLeg["fromNode"];
    geometry?: TransportLeg["geometry"];
    mode: TransportLeg["mode"];
    routeResolved?: boolean;
    segmentKind?: TransportLeg["segmentKind"];
    toNode?: TransportLeg["toNode"];
  }>;
};

export type SuggestedRoadLegFailure = {
  legIndex: number;
  reason: RoadRouteFailureReason;
};

export interface RouteCandidateMetrics {
  corridorIds: string[];
  etaHours: number;
  feederRoadKm: number;
  lineHaulDistanceKm: number;
  modeSwitchCount: number;
  reliabilityScore: number;
  totalCo2PerTonKg: number;
  totalDistanceKm: number;
  transferCount: number;
  unresolvedRoadSegments: number;
}

export interface RouteSuggestionExplanation {
  profile: "domestic" | "export";
  reasonCodes: string[];
  summary: string;
}

export interface RankedSuggestedRoute {
  explanation: RouteSuggestionExplanation;
  metrics: RouteCandidateMetrics;
  route: SuggestedRoute;
  score: number;
}

export interface RouteSuggestionResponse {
  alternatives: RankedSuggestedRoute[];
  recommended: RankedSuggestedRoute;
  roadFailures: SuggestedRoadLegFailure[];
  route: SuggestedRoute;
  snappedDestination?: RoutePoint;
  snappedOrigin?: RoutePoint;
  status: "fallback" | "resolved";
}

export type SuggestedRouteResolution = RouteSuggestionResponse;

export interface IntermodalPlanContext {
  cargoWeightKg?: number;
  destination: AddressInput;
  destinationMarket: string;
  origin: AddressInput;
}

export interface IntermodalPlanConstraints {
  autoSuggested?: boolean;
  requiredLongHaulMode?: TransportLeg["mode"];
}

export interface RouteSuggestionRequest {
  autoSuggested?: boolean;
  cargoWeightKg?: number;
  destination: AddressInput;
  destinationMarket: string;
  destinationSource?: RoadRoutePointSource;
  origin: AddressInput;
  originSource?: RoadRoutePointSource;
  requiredLongHaulMode?: TransportLeg["mode"];
}

export type CandidateLeg = {
  co2Kg: number;
  co2PerTonKg: number;
  corridorId?: string;
  distanceSource: NonNullable<TransportLeg["distanceSource"]>;
  distanceStatus: NonNullable<TransportLeg["distanceStatus"]>;
  emissionFactor: number;
  estimatedDistance: number;
  etaHours: number;
  feederSide?: "destination" | "origin";
  fromNode: NonNullable<TransportLeg["fromNode"]>;
  geometry?: TransportLeg["geometry"];
  id: string;
  mode: TransportLeg["mode"];
  roadFailureReason?: RoadRouteFailureReason;
  routeResolved: boolean;
  segmentKind: NonNullable<TransportLeg["segmentKind"]>;
  snappedDestination?: RoutePoint;
  snappedOrigin?: RoutePoint;
  toNode: NonNullable<TransportLeg["toNode"]>;
};

export type RouteCandidate = {
  legs: CandidateLeg[];
  metrics: RouteCandidateMetrics;
  route: SuggestedRoute;
  routeKey: string;
  snappedDestination?: RoutePoint;
  snappedOrigin?: RoutePoint;
};

export type AccessHubCandidate = {
  accessScore: number;
  hub: RouteHub;
  leg: CandidateLeg;
};

export type DirectedCorridor = ExportCorridor & {
  directionKey: string;
  reverse: boolean;
  travelFromHubId: string;
  travelToHubId: string;
};

export type CorridorTraversalStep = {
  corridor: DirectedCorridor;
  transferFromHubId?: string;
  transferToHubId?: string;
};

export type DirectHubRole = "destination" | "origin";

export const TRANSPORT_MODE_FACTORS = TRANSPORT_MODES.reduce<Record<TransportLeg["mode"], number>>(
  (accumulator, mode) => {
    accumulator[mode.value as TransportLeg["mode"]] = mode.co2Factor;
    return accumulator;
  },
  {
    air: 0,
    rail: 0,
    road: 0,
    sea: 0
  }
);

export const MODE_SPEED_KM_PER_HOUR: Record<TransportLeg["mode"], number> = {
  air: 700,
  rail: 60,
  road: 45,
  sea: 28
};

export const DEFAULT_LINE_HAUL_HANDLING_HOURS: Record<TransportLeg["mode"], number> = {
  air: 8,
  rail: 12,
  road: 0,
  sea: 16
};

export const DEFAULT_LINE_HAUL_DISTANCE_MULTIPLIER: Record<TransportLeg["mode"], number> = {
  air: 1.05,
  rail: 1.12,
  road: 1.18,
  sea: 1.18
};

export const ROAD_FALLBACK_DISTANCE_MULTIPLIER = 1.18;
export const DIRECT_AIR_MIN_DISTANCE_KM = 180;
export const DIRECT_RAIL_MIN_DISTANCE_KM = 120;
export const MAX_ACCESS_HUB_PREFILTER = 6;
export const MAX_ACCESS_HUBS = 4;
export const MAX_ACCESS_HUBS_PER_KIND = 2;
export const MAX_CORRIDOR_COUNT = 3;
export const MAX_ROUTE_LEG_COUNT = 6;
export const MAX_CLUSTER_TRANSFER_DISTANCE_KM = 80;
export const SNAP_FAR_DISTANCE_KM = 2;
export const DOMESTIC_RAIL_MIN_DISTANCE_KM = 650;
export const DOMESTIC_AIR_MIN_DISTANCE_KM = 900;
export const DOMESTIC_MAX_RAIL_FEEDER_KM = 120;
export const DOMESTIC_MAX_AIR_FEEDER_KM = 80;
export const HUB_KIND_BY_MODE: Record<Exclude<TransportLeg["mode"], "road">, RouteHub["kind"]> = {
  air: "airport",
  rail: "rail_terminal",
  sea: "port"
};

