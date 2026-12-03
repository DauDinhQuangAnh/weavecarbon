import type { FetchRoadRouteOptions } from "@/lib/roadRouting";
import {
  VIETNAM_TRANSFER_HUBS,
  getDestinationRouteHubsByMarket,
  getRouteHubById,
  type RouteHub,
} from "./routeHubs";
import type { TransportLeg } from "./types";
import {
  DOMESTIC_AIR_MIN_DISTANCE_KM,
  DOMESTIC_MAX_AIR_FEEDER_KM,
  DOMESTIC_MAX_RAIL_FEEDER_KM,
  DOMESTIC_RAIL_MIN_DISTANCE_KM,
  HUB_KIND_BY_MODE,
  MAX_CORRIDOR_COUNT,
  MAX_ROUTE_LEG_COUNT,
  MODE_SPEED_KM_PER_HOUR,
  TRANSPORT_MODE_FACTORS,
  type AccessHubCandidate,
  type CandidateLeg,
  type CorridorTraversalStep,
  type DirectedCorridor,
  type IntermodalPlanConstraints,
  type IntermodalPlanContext,
  type RankedSuggestedRoute,
  type RouteCandidate,
  type RouteCandidateMetrics,
  type RouteSuggestionExplanation,
  type RouteSuggestionRequest,
  type RouteSuggestionResponse,
  type SuggestedRoadLegFailure,
  type SuggestedRoute,
  type SuggestedRouteResolution,
} from "./routeSuggestion/types";
import {
  buildCorridorAdjacency,
  buildCorridorLineHaulLeg,
  buildDirectedCorridors,
  buildDomesticLineHaulLeg,
  buildPendingRoadLeg,
  buildRoadLegId,
  compareNumbers,
  createHubNodeRef,
  estimateRoadDistanceKm,
  getFallbackLongHaulMode,
  inferDestinationMarketFromCoordinates,
  isClusterTransferCandidate,
  isFiniteNumber,
  normalizeMarketScope,
  resolveAccessHubs,
  resolveRoadLeg,
  roundDistanceKm,
  roundMetric,
  routeMatchesRequiredLongHaulMode,
  sortHubsByDistance,
  toRoutePoint,
} from "./routeSuggestion/geometryAndHubs";
import {
  buildCandidate,
  buildExplanationSummary,
  buildRoadFailures,
  rankCandidates,
  toResponseAlternatives,
} from "./routeSuggestion/scoring";

export type {
  IntermodalPlanConstraints,
  IntermodalPlanContext,
  RankedSuggestedRoute,
  RouteCandidateMetrics,
  RouteSuggestionExplanation,
  RouteSuggestionRequest,
  RouteSuggestionResponse,
  SuggestedRoadLegFailure,
  SuggestedRoute,
  SuggestedRouteResolution,
};
export { inferDestinationMarketFromCoordinates };

const buildFallbackRecommended = ({
  profile,
  reasonCodes,
  route
}: {
  profile: "domestic" | "export";
  reasonCodes: string[];
  route: SuggestedRoute;
}): RankedSuggestedRoute => ({
  explanation: {
    profile,
    reasonCodes,
    summary: buildExplanationSummary(reasonCodes)
  },
  metrics: {
    corridorIds: [],
    etaHours: roundMetric(
      route.legs.reduce(
        (sum, leg) =>
          sum +
          (isFiniteNumber(leg.estimatedDistance) ?
            leg.estimatedDistance / MODE_SPEED_KM_PER_HOUR[leg.mode] :
            0),
        0
      )
    ),
    feederRoadKm: roundDistanceKm(
      route.legs.reduce(
        (sum, leg) =>
          sum +
          (leg.segmentKind === "feeder" && isFiniteNumber(leg.estimatedDistance) ? leg.estimatedDistance : 0),
        0
      )
    ),
    lineHaulDistanceKm: roundDistanceKm(
      route.legs.reduce(
        (sum, leg) =>
          sum +
          (leg.segmentKind === "line_haul" && isFiniteNumber(leg.estimatedDistance) ? leg.estimatedDistance : 0),
        0
      )
    ),
    modeSwitchCount: 0,
    reliabilityScore: route.legs.some((leg) => leg.distanceStatus === "pending") ? 0.2 : 0.5,
    totalCo2PerTonKg: roundMetric(
      route.legs.reduce((sum, leg) => {
        const factor = TRANSPORT_MODE_FACTORS[leg.mode] || 0;
        return sum + (isFiniteNumber(leg.estimatedDistance) ? leg.estimatedDistance * factor : 0);
      }, 0)
    ),
    totalDistanceKm: roundDistanceKm(
      route.legs.reduce(
        (sum, leg) => sum + (isFiniteNumber(leg.estimatedDistance) ? leg.estimatedDistance : 0),
        0
      )
    ),
    transferCount: route.legs.filter((leg) => leg.segmentKind === "transfer").length,
    unresolvedRoadSegments: route.legs.filter(
      (leg) => leg.mode === "road" && leg.routeResolved !== true
    ).length
  },
  route,
  score: Number.POSITIVE_INFINITY
});

const buildFallbackRouteLineHaulLeg = ({
  corridor,
  destinationHub,
  originHub
}: {
  corridor: DirectedCorridor;
  destinationHub: RouteHub;
  originHub: RouteHub;
}) => {
  const resolved = buildCorridorLineHaulLeg(corridor, originHub, destinationHub);
  if (!resolved) {
    return null;
  }

  return {
    mode: resolved.mode,
    estimatedDistance: resolved.estimatedDistance,
    autoSuggested: true,
    fromNode: resolved.fromNode,
    toNode: resolved.toNode,
    geometry: resolved.geometry,
    distanceSource: resolved.distanceSource,
    distanceStatus: resolved.distanceStatus,
    routeResolved: resolved.routeResolved,
    segmentKind: resolved.segmentKind,
    emissionFactor: resolved.emissionFactor,
    co2PerTonKg: resolved.co2PerTonKg,
    co2Kg: resolved.co2Kg
  } satisfies SuggestedRoute["legs"][number];
};

const buildDomesticFallbackResponse = (
  request: RouteSuggestionRequest,
  reasonCodes: string[] = []
): RouteSuggestionResponse => {
  const autoSuggested = request.autoSuggested ?? true;
  const route: SuggestedRoute = {
    longHaulMode: "road",
    legs: [
      buildPendingRoadLeg(
        { type: "origin_address" },
        { type: "destination_address" },
        "line_haul",
        autoSuggested
      )
    ]
  };

  return {
    alternatives: [],
    recommended: buildFallbackRecommended({
      profile: "domestic",
      reasonCodes: reasonCodes.length > 0 ? reasonCodes : ["fallback_domestic_route"],
      route
    }),
    roadFailures: [],
    route,
    status: "fallback"
  };
};

const buildExportFallbackResponse = (
  request: RouteSuggestionRequest,
  reasonCodes: string[] = []
): RouteSuggestionResponse => {
  const destinationMarket = normalizeMarketScope(request.destinationMarket);
  const autoSuggested = request.autoSuggested ?? true;
  const originPoint = toRoutePoint(request.origin);
  const destinationPoint = toRoutePoint(request.destination);
  const directDistanceKm =
    originPoint && destinationPoint ? estimateRoadDistanceKm(originPoint, destinationPoint) : 0;
  const preferredMode =
    request.requiredLongHaulMode || getFallbackLongHaulMode(destinationMarket, directDistanceKm);

  if (destinationMarket === "vietnam" || preferredMode === "road") {
    const route: SuggestedRoute = {
      longHaulMode: "road",
      legs: [
        buildPendingRoadLeg(
          { type: "origin_address" },
          { type: "destination_address" },
          "line_haul",
          autoSuggested
        )
      ]
    };

    return {
      alternatives: [],
      recommended: buildFallbackRecommended({
        profile: "export",
        reasonCodes: reasonCodes.length > 0 ? reasonCodes : ["fallback_road_route"],
        route
      }),
      roadFailures: [],
      route,
      status: "fallback"
    };
  }

  const activeCorridors = buildDirectedCorridors(destinationMarket).filter(
    (corridor) => corridor.mode === preferredMode
  );
  const activeHubIds = new Set(activeCorridors.flatMap((corridor) => [
    corridor.travelFromHubId,
    corridor.travelToHubId
  ]));
  const requiredKind = HUB_KIND_BY_MODE[preferredMode as Exclude<TransportLeg["mode"], "road">];
  const originHub = sortHubsByDistance(
    originPoint,
    VIETNAM_TRANSFER_HUBS.filter((hub) => activeHubIds.has(hub.id) && hub.kind === requiredKind)
  )[0] || null;
  const destinationHub = sortHubsByDistance(
    destinationPoint,
    getDestinationRouteHubsByMarket(destinationMarket).filter(
      (hub) => activeHubIds.has(hub.id) && hub.kind === requiredKind
    )
  )[0] || null;
  const corridor =
    originHub && destinationHub ?
      activeCorridors.find(
        (candidate) =>
          candidate.travelFromHubId === originHub.id &&
          candidate.travelToHubId === destinationHub.id
      ) || null :
      null;
  const lineHaulLeg =
    corridor && originHub && destinationHub ?
      buildFallbackRouteLineHaulLeg({ corridor, destinationHub, originHub }) :
      null;

  if (!originHub || !destinationHub || !lineHaulLeg) {
    return buildExportFallbackResponse(
      {
        ...request,
        requiredLongHaulMode: "road"
      },
      reasonCodes.length > 0 ? reasonCodes : ["fallback_road_route"]
    );
  }

  const route: SuggestedRoute = {
    longHaulMode: preferredMode,
    legs: [
      buildPendingRoadLeg(
        { type: "origin_address" },
        createHubNodeRef(originHub.id),
        "feeder",
        autoSuggested
      ),
      {
        ...lineHaulLeg,
        autoSuggested
      },
      buildPendingRoadLeg(
        createHubNodeRef(destinationHub.id),
        { type: "destination_address" },
        "feeder",
        autoSuggested
      )
    ]
  };

  return {
    alternatives: [],
    recommended: buildFallbackRecommended({
      profile: "export",
      reasonCodes: reasonCodes.length > 0 ? reasonCodes : [`fallback_${preferredMode}_route`],
      route
    }),
    roadFailures: [],
    route,
    status: "fallback"
  };
};

const buildFallbackResponse = (
  request: RouteSuggestionRequest,
  reasonCodes: string[] = []
) =>
  normalizeMarketScope(request.destinationMarket) === "vietnam" ?
    buildDomesticFallbackResponse(request, reasonCodes) :
    buildExportFallbackResponse(request, reasonCodes);

const buildTransferLeg = async ({
  fromHub,
  toHub
}: {
  fromHub: RouteHub;
  toHub: RouteHub;
}) =>
  resolveRoadLeg({
    id: buildRoadLegId(createHubNodeRef(fromHub.id), createHubNodeRef(toHub.id), "transfer"),
    origin: { lat: fromHub.lat, lng: fromHub.lng },
    destination: { lat: toHub.lat, lng: toHub.lng },
    originSource:
      fromHub.kind === "airport" ? "hub_airport" :
      fromHub.kind === "port" ? "hub_port" :
        "hub_rail_terminal",
    destinationSource:
      toHub.kind === "airport" ? "hub_airport" :
      toHub.kind === "port" ? "hub_port" :
        "hub_rail_terminal",
    fromNode: createHubNodeRef(fromHub.id),
    toNode: createHubNodeRef(toHub.id),
    segmentKind: "transfer"
  });

const materializeExportCandidate = async ({
  autoSuggested,
  destinationAccess,
  originAccess,
  steps
}: {
  autoSuggested: boolean;
  destinationAccess: AccessHubCandidate;
  originAccess: AccessHubCandidate;
  steps: CorridorTraversalStep[];
}) => {
  if (steps.length === 0) {
    return null;
  }

  const legs: CandidateLeg[] = [originAccess.leg];
  let currentHub = originAccess.hub;

  for (const step of steps) {
    if (step.transferFromHubId && step.transferToHubId) {
      const transferFromHub = getRouteHubById(step.transferFromHubId);
      const transferToHub = getRouteHubById(step.transferToHubId);
      if (!transferFromHub || !transferToHub) {
        return null;
      }

      legs.push(await buildTransferLeg({ fromHub: transferFromHub, toHub: transferToHub }));
      currentHub = transferToHub;
    }

    const fromHub = getRouteHubById(step.corridor.travelFromHubId);
    const toHub = getRouteHubById(step.corridor.travelToHubId);
    if (!fromHub || !toHub || currentHub.id !== fromHub.id) {
      return null;
    }

    const lineHaulLeg = buildCorridorLineHaulLeg(step.corridor, fromHub, toHub);
    if (!lineHaulLeg) {
      return null;
    }

    legs.push(lineHaulLeg);
    currentHub = toHub;
  }

  if (currentHub.id !== destinationAccess.hub.id) {
    if (!isClusterTransferCandidate(currentHub, destinationAccess.hub)) {
      return null;
    }

    legs.push(await buildTransferLeg({ fromHub: currentHub, toHub: destinationAccess.hub }));
  }

  legs.push(destinationAccess.leg);
  if (legs.length > MAX_ROUTE_LEG_COUNT) {
    return null;
  }

  return buildCandidate(legs, autoSuggested);
};

const materializeDomesticCandidate = async ({
  autoSuggested,
  destinationAccess,
  lineHaulLeg,
  originAccess
}: {
  autoSuggested: boolean;
  destinationAccess: AccessHubCandidate;
  lineHaulLeg: CandidateLeg;
  originAccess: AccessHubCandidate;
}) => {
  const legs = [originAccess.leg, lineHaulLeg, destinationAccess.leg];
  if (legs.length > MAX_ROUTE_LEG_COUNT) {
    return null;
  }

  return buildCandidate(legs, autoSuggested);
};

const enumerateExportCorridorSteps = ({
  destinationAccessHubIds,
  directedCorridors,
  originAccessHubIds
}: {
  destinationAccessHubIds: Set<string>;
  directedCorridors: DirectedCorridor[];
  originAccessHubIds: Set<string>;
}) => {
  const adjacency = buildCorridorAdjacency(directedCorridors);
  const allHubIds = Array.from(
    new Set(
      directedCorridors.flatMap((corridor) => [corridor.travelFromHubId, corridor.travelToHubId])
    )
  ).sort((left, right) => left.localeCompare(right));
  const results: Array<{
    destinationHubId: string;
    originHubId: string;
    steps: CorridorTraversalStep[];
  }> = [];

  const walk = (
    originHubId: string,
    currentHubId: string,
    path: CorridorTraversalStep[],
    visitedHubIds: Set<string>,
    visitedDirectionKeys: Set<string>,
    transferCount: number
  ) => {
    if (path.length > 0 && destinationAccessHubIds.has(currentHubId)) {
      results.push({
        destinationHubId: currentHubId,
        originHubId,
        steps: path.map((step) => ({ ...step }))
      });
    }

    if (path.length >= MAX_CORRIDOR_COUNT) {
      return;
    }

    const transferStartHubIds = [currentHubId];
    if (transferCount < 2) {
      for (const nextHubId of allHubIds) {
        const currentHub = getRouteHubById(currentHubId);
        const nextHub = getRouteHubById(nextHubId);
        if (
          currentHub &&
          nextHub &&
          isClusterTransferCandidate(currentHub, nextHub) &&
          !visitedHubIds.has(nextHubId)
        ) {
          transferStartHubIds.push(nextHubId);
        }
      }
    }

    for (const transferStartHubId of transferStartHubIds.sort((left, right) => left.localeCompare(right))) {
      const outgoing = adjacency.get(transferStartHubId) || [];

      for (const corridor of outgoing) {
        if (visitedDirectionKeys.has(corridor.directionKey)) {
          continue;
        }
        if (visitedHubIds.has(corridor.travelToHubId)) {
          continue;
        }

        const nextPath = [
          ...path,
          {
            corridor,
            transferFromHubId: transferStartHubId !== currentHubId ? currentHubId : undefined,
            transferToHubId: transferStartHubId !== currentHubId ? transferStartHubId : undefined
          }
        ];
        const nextVisitedHubIds = new Set(visitedHubIds);
        nextVisitedHubIds.add(transferStartHubId);
        nextVisitedHubIds.add(corridor.travelToHubId);
        const nextVisitedDirectionKeys = new Set(visitedDirectionKeys);
        nextVisitedDirectionKeys.add(corridor.directionKey);

        walk(
          originHubId,
          corridor.travelToHubId,
          nextPath,
          nextVisitedHubIds,
          nextVisitedDirectionKeys,
          transferCount + (transferStartHubId !== currentHubId ? 1 : 0)
        );
      }
    }
  };

  for (const originHubId of [...originAccessHubIds].sort((left, right) => left.localeCompare(right))) {
    walk(originHubId, originHubId, [], new Set<string>([originHubId]), new Set<string>(), 0);
  }

  return results.sort((left, right) => {
    const leftKey = `${left.originHubId}:${left.destinationHubId}:${left.steps
      .map((step) => step.corridor.directionKey)
      .join("|")}`;
    const rightKey = `${right.originHubId}:${right.destinationHubId}:${right.steps
      .map((step) => step.corridor.directionKey)
      .join("|")}`;
    return leftKey.localeCompare(rightKey);
  });
};

const collectExportCandidates = async (request: RouteSuggestionRequest) => {
  const destinationMarket = normalizeMarketScope(request.destinationMarket);
  const originPoint = toRoutePoint(request.origin);
  const destinationPoint = toRoutePoint(request.destination);

  if (!originPoint || !destinationPoint) {
    return [];
  }

  const activeCorridors = buildDirectedCorridors(destinationMarket);
  if (activeCorridors.length === 0) {
    return [];
  }

  const activeHubIds = new Set(
    activeCorridors.flatMap((corridor) => [corridor.travelFromHubId, corridor.travelToHubId])
  );
  const originDirectHubIds = new Set(activeCorridors.map((corridor) => corridor.travelFromHubId));
  const destinationDirectHubIds = new Set(activeCorridors.map((corridor) => corridor.travelToHubId));
  const originHubPool = VIETNAM_TRANSFER_HUBS.filter((hub) => activeHubIds.has(hub.id));
  const destinationHubPool = getDestinationRouteHubsByMarket(destinationMarket).filter((hub) =>
    activeHubIds.has(hub.id)
  );

  const [originAccessHubs, destinationAccessHubs] = await Promise.all([
    resolveAccessHubs({
      directHubIds: originDirectHubIds,
      hubPool: originHubPool,
      point: originPoint,
      pointSource: request.originSource,
      role: "origin"
    }),
    resolveAccessHubs({
      directHubIds: destinationDirectHubIds,
      hubPool: destinationHubPool,
      point: destinationPoint,
      pointSource: request.destinationSource,
      role: "destination"
    })
  ]);

  if (originAccessHubs.length === 0 || destinationAccessHubs.length === 0) {
    return [];
  }

  const stepsByEndpoint = enumerateExportCorridorSteps({
    destinationAccessHubIds: new Set(destinationAccessHubs.map((candidate) => candidate.hub.id)),
    directedCorridors: activeCorridors,
    originAccessHubIds: new Set(originAccessHubs.map((candidate) => candidate.hub.id))
  });
  const originAccessByHubId = new Map(originAccessHubs.map((candidate) => [candidate.hub.id, candidate]));
  const destinationAccessByHubId = new Map(destinationAccessHubs.map((candidate) => [candidate.hub.id, candidate]));
  const candidates = await Promise.all(
    stepsByEndpoint.map(async (entry) => {
      const originAccess = originAccessByHubId.get(entry.originHubId);
      const destinationAccess = destinationAccessByHubId.get(entry.destinationHubId);
      if (!originAccess || !destinationAccess) {
        return null;
      }

      return materializeExportCandidate({
        autoSuggested: request.autoSuggested ?? true,
        destinationAccess,
        originAccess,
        steps: entry.steps
      });
    })
  );

  return candidates.filter((candidate): candidate is RouteCandidate => Boolean(candidate));
};

const collectDomesticCandidates = async (request: RouteSuggestionRequest) => {
  const originPoint = toRoutePoint(request.origin);
  const destinationPoint = toRoutePoint(request.destination);

  if (!originPoint || !destinationPoint) {
    return [];
  }

  const candidates: RouteCandidate[] = [];
  const autoSuggested = request.autoSuggested ?? true;

  const directRoadLeg = await resolveRoadLeg({
    id: buildRoadLegId({ type: "origin_address" }, { type: "destination_address" }, "line_haul"),
    origin: originPoint,
    destination: destinationPoint,
    originSource: request.originSource,
    destinationSource: request.destinationSource,
    fromNode: { type: "origin_address" },
    toNode: { type: "destination_address" },
    segmentKind: "line_haul"
  });
  candidates.push(buildCandidate([directRoadLeg], autoSuggested));

  const directRoadDistanceKm = directRoadLeg.estimatedDistance;
  const buildDomesticAccess = async (mode: Extract<TransportLeg["mode"], "air" | "rail">) => {
    const hubPool = VIETNAM_TRANSFER_HUBS.filter((hub) => hub.kind === HUB_KIND_BY_MODE[mode]);
    const directHubIds = new Set(hubPool.map((hub) => hub.id));

    return Promise.all([
      resolveAccessHubs({
        directHubIds,
        hubPool,
        point: originPoint,
        pointSource: request.originSource,
        role: "origin"
      }),
      resolveAccessHubs({
        directHubIds,
        hubPool,
        point: destinationPoint,
        pointSource: request.destinationSource,
        role: "destination"
      })
    ]);
  };

  if (compareNumbers(directRoadDistanceKm, DOMESTIC_RAIL_MIN_DISTANCE_KM, 0.001) > 0) {
    const [originRailAccessHubs, destinationRailAccessHubs] = await buildDomesticAccess("rail");
    const railCandidates = await Promise.all(
      originRailAccessHubs.slice(0, 2).flatMap((originAccess) =>
        destinationRailAccessHubs.slice(0, 2).map(async (destinationAccess) => {
          if (
            compareNumbers(originAccess.leg.estimatedDistance, DOMESTIC_MAX_RAIL_FEEDER_KM, 0.001) > 0 ||
            compareNumbers(destinationAccess.leg.estimatedDistance, DOMESTIC_MAX_RAIL_FEEDER_KM, 0.001) > 0 ||
            originAccess.hub.id === destinationAccess.hub.id
          ) {
            return null;
          }

          const lineHaulLeg = buildDomesticLineHaulLeg("rail", originAccess.hub, destinationAccess.hub);
          if (!lineHaulLeg) {
            return null;
          }

          return materializeDomesticCandidate({
            autoSuggested,
            destinationAccess,
            lineHaulLeg,
            originAccess
          });
        })
      )
    );

    candidates.push(...railCandidates.filter((candidate): candidate is RouteCandidate => Boolean(candidate)));
  }

  if (compareNumbers(directRoadDistanceKm, DOMESTIC_AIR_MIN_DISTANCE_KM, 0.001) > 0) {
    const [originAirAccessHubs, destinationAirAccessHubs] = await buildDomesticAccess("air");
    const airCandidates = await Promise.all(
      originAirAccessHubs.slice(0, 2).flatMap((originAccess) =>
        destinationAirAccessHubs.slice(0, 2).map(async (destinationAccess) => {
          if (
            compareNumbers(originAccess.leg.estimatedDistance, DOMESTIC_MAX_AIR_FEEDER_KM, 0.001) > 0 ||
            compareNumbers(destinationAccess.leg.estimatedDistance, DOMESTIC_MAX_AIR_FEEDER_KM, 0.001) > 0 ||
            originAccess.hub.id === destinationAccess.hub.id
          ) {
            return null;
          }

          const lineHaulLeg = buildDomesticLineHaulLeg("air", originAccess.hub, destinationAccess.hub);
          if (!lineHaulLeg) {
            return null;
          }

          return materializeDomesticCandidate({
            autoSuggested,
            destinationAccess,
            lineHaulLeg,
            originAccess
          });
        })
      )
    );

    candidates.push(...airCandidates.filter((candidate): candidate is RouteCandidate => Boolean(candidate)));
  }

  return candidates;
};

const selectCandidatesForRequest = async (request: RouteSuggestionRequest) => {
  const destinationMarket = normalizeMarketScope(request.destinationMarket);
  const rawCandidates =
    destinationMarket === "vietnam" ?
      await collectDomesticCandidates(request) :
      await collectExportCandidates(request);

  return rawCandidates.filter((candidate) =>
    routeMatchesRequiredLongHaulMode(candidate.route, request.requiredLongHaulMode)
  );
};

export const buildRouteSuggestionFallback = (
  request: RouteSuggestionRequest,
  reasonCodes: string[] = []
) => buildFallbackResponse(request, reasonCodes);

export const resolveRouteSuggestion = async (
  request: RouteSuggestionRequest
): Promise<RouteSuggestionResponse> => {
  // Auto-infer destination market from coordinates when the caller passes "other" or nothing.
  // This allows callers to omit explicit market selection and still get accurate routing.
  const inferredMarket = (() => {
    const explicit = normalizeMarketScope(request.destinationMarket);
    if (explicit !== "other") return explicit;
    const { lat, lng } = request.destination;
    if (isFiniteNumber(lat) && isFiniteNumber(lng)) {
      return inferDestinationMarketFromCoordinates(lat, lng);
    }
    return "other";
  })();
  const effectiveRequest: RouteSuggestionRequest =
    inferredMarket !== normalizeMarketScope(request.destinationMarket)
      ? { ...request, destinationMarket: inferredMarket }
      : request;

  const profile = inferredMarket === "vietnam" ? "domestic" : "export";
  const candidates = await selectCandidatesForRequest(effectiveRequest);

  if (candidates.length === 0) {
    return buildFallbackResponse(
      effectiveRequest,
      effectiveRequest.requiredLongHaulMode ?
        ["forced_mode_unavailable", `forced_${effectiveRequest.requiredLongHaulMode}_mode`] :
        ["no_viable_candidate"]
    );
  }

  const rankedCandidates = rankCandidates({
    candidates,
    profile,
    request: effectiveRequest
  });

  if (rankedCandidates.length === 0) {
    return buildFallbackResponse(
      effectiveRequest,
      effectiveRequest.requiredLongHaulMode ?
        ["forced_mode_unavailable", `forced_${effectiveRequest.requiredLongHaulMode}_mode`] :
        ["no_viable_candidate"]
    );
  }

  const [recommendedWithKey] = rankedCandidates;
  const alternatives = toResponseAlternatives(rankedCandidates);
  const recommended = {
    explanation: recommendedWithKey.explanation,
    metrics: recommendedWithKey.metrics,
    route: recommendedWithKey.route,
    score: recommendedWithKey.score
  } satisfies RankedSuggestedRoute;
  const selectedCandidate = candidates.find(
    (candidate) => candidate.routeKey === recommendedWithKey.routeKey
  );

  return {
    alternatives,
    recommended,
    roadFailures: selectedCandidate ? buildRoadFailures(selectedCandidate.legs) : [],
    route: recommended.route,
    snappedDestination: selectedCandidate?.snappedDestination,
    snappedOrigin: selectedCandidate?.snappedOrigin,
    status: "resolved"
  };
};

export const buildIntermodalFallbackRoute = (
  context: IntermodalPlanContext,
  constraints: IntermodalPlanConstraints = {}
): SuggestedRoute =>
  buildRouteSuggestionFallback({
    autoSuggested: constraints.autoSuggested,
    cargoWeightKg: context.cargoWeightKg,
    destination: context.destination,
    destinationMarket: context.destinationMarket,
    origin: context.origin,
    requiredLongHaulMode: constraints.requiredLongHaulMode
  }).route;

export const resolveIntermodalPlan = async (
  context: IntermodalPlanContext,
  options: FetchRoadRouteOptions = {},
  constraints: IntermodalPlanConstraints = {}
): Promise<RouteSuggestionResponse> =>
  resolveRouteSuggestion({
    autoSuggested: constraints.autoSuggested,
    cargoWeightKg: context.cargoWeightKg,
    destination: context.destination,
    destinationMarket: context.destinationMarket,
    destinationSource: options.destinationSource,
    origin: context.origin,
    originSource: options.originSource,
    requiredLongHaulMode: constraints.requiredLongHaulMode
  });
