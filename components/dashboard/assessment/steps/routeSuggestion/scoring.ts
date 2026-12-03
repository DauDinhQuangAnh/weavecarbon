import type { TransportLeg } from "../types";
import {
  type CandidateLeg,
  type RankedSuggestedRoute,
  type RouteCandidate,
  type RouteCandidateMetrics,
  type RouteSuggestionRequest,
  type SuggestedRoute,
} from "./types";
import {
  buildRouteKey,
  compareNumbers,
  countLongHaulModeSwitches,
  roundDistanceKm,
  roundMetric,
  routeMatchesRequiredLongHaulMode,
} from "./geometryAndHubs";

export const buildCandidateMetrics = (legs: CandidateLeg[]): RouteCandidateMetrics => {
  let totalDistanceKm = 0;
  let feederRoadKm = 0;
  let lineHaulDistanceKm = 0;
  let etaHours = 0;
  let totalCo2PerTonKg = 0;
  let transferCount = 0;
  let unresolvedRoadSegments = 0;
  let originFeederKm = 0;
  let destinationFeederKm = 0;
  const corridorIds: string[] = [];
  const lineHaulModes: TransportLeg["mode"][] = [];

  for (const leg of legs) {
    totalDistanceKm += leg.estimatedDistance;
    etaHours += leg.etaHours;
    totalCo2PerTonKg += leg.co2PerTonKg;

    if (leg.segmentKind === "feeder") {
      feederRoadKm += leg.estimatedDistance;
      if (leg.feederSide === "origin") {
        originFeederKm += leg.estimatedDistance;
      }
      if (leg.feederSide === "destination") {
        destinationFeederKm += leg.estimatedDistance;
      }
    }

    if (leg.segmentKind === "line_haul") {
      lineHaulDistanceKm += leg.estimatedDistance;
      if (leg.mode !== "road") {
        lineHaulModes.push(leg.mode);
      }
      if (leg.corridorId && !corridorIds.includes(leg.corridorId)) {
        corridorIds.push(leg.corridorId);
      }
    }

    if (leg.segmentKind === "transfer") {
      transferCount += 1;
    }

    if (leg.mode === "road" && !leg.routeResolved) {
      unresolvedRoadSegments += 1;
    }
  }

  const modeSwitchCount = countLongHaulModeSwitches(lineHaulModes);
  const feederPenaltySides = [originFeederKm, destinationFeederKm].filter(
    (value) => compareNumbers(value, 150, 0.001) > 0
  ).length;
  const reliabilityScore = Math.max(
    0,
    1 -
      0.35 * unresolvedRoadSegments -
      0.1 * transferCount -
      0.08 * modeSwitchCount -
      0.05 * feederPenaltySides
  );

  return {
    corridorIds,
    etaHours: roundMetric(etaHours),
    feederRoadKm: roundDistanceKm(feederRoadKm),
    lineHaulDistanceKm: roundDistanceKm(lineHaulDistanceKm),
    modeSwitchCount,
    reliabilityScore: roundMetric(reliabilityScore),
    totalCo2PerTonKg: roundMetric(totalCo2PerTonKg),
    totalDistanceKm: roundDistanceKm(totalDistanceKm),
    transferCount,
    unresolvedRoadSegments
  };
};

export const toSuggestedRoute = (legs: CandidateLeg[], autoSuggested: boolean): SuggestedRoute => {
  const firstNonRoadLeg = legs.find((leg) => leg.mode !== "road");
  return {
    longHaulMode: firstNonRoadLeg?.mode || "road",
    legs: legs.map((leg) => ({
      mode: leg.mode,
      estimatedDistance: leg.estimatedDistance,
      routeResolved: leg.routeResolved,
      fromNode: leg.fromNode,
      toNode: leg.toNode,
      autoSuggested,
      geometry: leg.geometry,
      distanceSource: leg.distanceSource,
      distanceStatus: leg.distanceStatus,
      segmentKind: leg.segmentKind,
      emissionFactor: leg.emissionFactor,
      co2PerTonKg: leg.co2PerTonKg,
      co2Kg: leg.co2Kg
    }))
  };
};

export const buildCandidate = (legs: CandidateLeg[], autoSuggested: boolean): RouteCandidate => {
  const metrics = buildCandidateMetrics(legs);
  const route = toSuggestedRoute(legs, autoSuggested);
  const snappedOrigin = legs.find((leg) => leg.snappedOrigin)?.snappedOrigin;
  const snappedDestination = legs.find((leg) => leg.snappedDestination)?.snappedDestination;

  return {
    legs,
    metrics,
    route,
    routeKey: buildRouteKey(legs),
    snappedDestination,
    snappedOrigin
  };
};

export const buildReasonCodes = ({
  candidate,
  fastestEtaRouteKey,
  lowestCarbonRouteKey,
  minTransferRouteKey,
  profile,
  request
}: {
  candidate: RankedSuggestedRoute & { routeKey: string };
  fastestEtaRouteKey: string;
  lowestCarbonRouteKey: string;
  minTransferRouteKey: string;
  profile: "domestic" | "export";
  request: RouteSuggestionRequest;
}) => {
  const reasonCodes: string[] = [];
  const { metrics, route } = candidate;
  const cargoWeightKg = request.cargoWeightKg ?? 0;

  if (metrics.unresolvedRoadSegments === 0) {
    reasonCodes.push("resolved_all_road_legs");
  }
  if (candidate.route.legs.some((leg) => leg.segmentKind === "transfer")) {
    if (metrics.transferCount === 1) {
      reasonCodes.push("single_transshipment");
    }
  } else if (route.longHaulMode !== "road") {
    reasonCodes.push("direct_corridor");
  }
  if (compareNumbers(metrics.feederRoadKm, 150, 0.001) <= 0) {
    reasonCodes.push("short_feeder_access");
  }
  if (
    candidate.route.legs.filter((leg) => leg.segmentKind === "line_haul" && leg.mode !== "road").length > 0 &&
    metrics.modeSwitchCount === 0
  ) {
    reasonCodes.push("single_mode_linehaul");
  }
  if (lowestCarbonRouteKey === candidate.routeKey) {
    reasonCodes.push("lowest_carbon_on_frontier");
  }
  if (fastestEtaRouteKey === candidate.routeKey) {
    reasonCodes.push("fastest_eta_on_frontier");
  }
  if (minTransferRouteKey === candidate.routeKey) {
    reasonCodes.push("fewest_transshipments");
  }
  if (request.requiredLongHaulMode && routeMatchesRequiredLongHaulMode(route, request.requiredLongHaulMode)) {
    reasonCodes.push(`forced_${request.requiredLongHaulMode}_mode`);
  }
  // Cargo-weight specific signals
  if (cargoWeightKg >= 1000 && !route.legs.some((leg) => leg.mode === "air" && leg.segmentKind === "line_haul")) {
    reasonCodes.push("heavy_cargo_non_air");
  }
  if (cargoWeightKg >= 5000 && route.legs.some((leg) => leg.mode === "sea" && leg.segmentKind === "line_haul")) {
    reasonCodes.push("bulk_cargo_sea_optimal");
  }
  if (reasonCodes.length === 0) {
    reasonCodes.push(profile === "domestic" ? "balanced_domestic_route" : "balanced_export_route");
  }

  return reasonCodes;
};

export const buildExplanationSummary = (reasonCodes: string[]) => reasonCodes.join(", ");

export const dominatesCandidate = (left: RouteCandidate, right: RouteCandidate) => {
  const leftValues = [
    left.metrics.unresolvedRoadSegments,
    left.metrics.totalCo2PerTonKg,
    left.metrics.etaHours,
    left.metrics.feederRoadKm,
    left.metrics.transferCount,
    left.metrics.modeSwitchCount
  ];
  const rightValues = [
    right.metrics.unresolvedRoadSegments,
    right.metrics.totalCo2PerTonKg,
    right.metrics.etaHours,
    right.metrics.feederRoadKm,
    right.metrics.transferCount,
    right.metrics.modeSwitchCount
  ];

  let strictlyBetter = false;

  for (let index = 0; index < leftValues.length; index += 1) {
    const comparison = compareNumbers(leftValues[index], rightValues[index], 0.001);
    if (comparison > 0) {
      return false;
    }
    if (comparison < 0) {
      strictlyBetter = true;
    }
  }

  return strictlyBetter;
};

export const filterParetoFrontier = (candidates: RouteCandidate[]) =>
  candidates.filter((candidate, index) =>
    !candidates.some((other, otherIndex) => otherIndex !== index && dominatesCandidate(other, candidate))
  );

export const normalizeMetricValue = (value: number, min: number, max: number) => {
  if (compareNumbers(max, min, 0.0001) === 0) {
    return 0;
  }
  return (value - min) / (max - min);
};

export const rankCandidates = ({
  candidates,
  profile,
  request
}: {
  candidates: RouteCandidate[];
  profile: "domestic" | "export";
  request: RouteSuggestionRequest;
}) => {
  if (candidates.length === 0) {
    return [];
  }

  const winnerEligible =
    candidates.some((candidate) => candidate.metrics.unresolvedRoadSegments === 0) ?
      candidates.filter((candidate) => candidate.metrics.unresolvedRoadSegments === 0) :
      candidates;

  const frontier = filterParetoFrontier(winnerEligible);
  const scorePool = frontier.length > 0 ? frontier : winnerEligible;

  const metricRanges = {
    etaHours: {
      min: Math.min(...scorePool.map((candidate) => candidate.metrics.etaHours)),
      max: Math.max(...scorePool.map((candidate) => candidate.metrics.etaHours))
    },
    feederRoadKm: {
      min: Math.min(...scorePool.map((candidate) => candidate.metrics.feederRoadKm)),
      max: Math.max(...scorePool.map((candidate) => candidate.metrics.feederRoadKm))
    },
    totalCo2PerTonKg: {
      min: Math.min(...scorePool.map((candidate) => candidate.metrics.totalCo2PerTonKg)),
      max: Math.max(...scorePool.map((candidate) => candidate.metrics.totalCo2PerTonKg))
    },
    transferCount: {
      min: Math.min(...scorePool.map((candidate) => candidate.metrics.transferCount)),
      max: Math.max(...scorePool.map((candidate) => candidate.metrics.transferCount))
    },
    unreliability: {
      min: Math.min(...scorePool.map((candidate) => 1 - candidate.metrics.reliabilityScore)),
      max: Math.max(...scorePool.map((candidate) => 1 - candidate.metrics.reliabilityScore))
    }
  };

  const cargoWeightKg = request.cargoWeightKg ?? 0;

  const scored = scorePool.map((candidate) => {
    const normalizedCo2 = normalizeMetricValue(
      candidate.metrics.totalCo2PerTonKg,
      metricRanges.totalCo2PerTonKg.min,
      metricRanges.totalCo2PerTonKg.max
    );
    const normalizedEta = normalizeMetricValue(
      candidate.metrics.etaHours,
      metricRanges.etaHours.min,
      metricRanges.etaHours.max
    );
    const normalizedFeederRoadKm = normalizeMetricValue(
      candidate.metrics.feederRoadKm,
      metricRanges.feederRoadKm.min,
      metricRanges.feederRoadKm.max
    );
    const normalizedTransferCount = normalizeMetricValue(
      candidate.metrics.transferCount,
      metricRanges.transferCount.min,
      metricRanges.transferCount.max
    );
    const normalizedUnreliability = normalizeMetricValue(
      1 - candidate.metrics.reliabilityScore,
      metricRanges.unreliability.min,
      metricRanges.unreliability.max
    );

    // Heavy cargo penalty: air line-haul becomes increasingly undesirable above 500kg.
    // Penalty grows linearly from 0 at 500kg to 0.4 at 5000kg, capped at 0.4.
    const hasAirLineHaul = candidate.route.legs.some(
      (leg) => leg.mode === "air" && leg.segmentKind === "line_haul"
    );
    const airWeightPenalty =
      hasAirLineHaul && cargoWeightKg > 500
        ? Math.min(0.4, (cargoWeightKg - 500) / 11250)
        : 0;

    const score =
      profile === "domestic" ?
        0.35 * normalizedEta +
        0.2 * normalizedCo2 +
        0.2 * normalizedFeederRoadKm +
        0.1 * normalizedTransferCount +
        0.15 * normalizedUnreliability +
        2 * candidate.metrics.unresolvedRoadSegments +
        airWeightPenalty :
        0.3 * normalizedCo2 +
        0.2 * normalizedEta +
        0.2 * normalizedFeederRoadKm +
        0.15 * normalizedTransferCount +
        0.15 * normalizedUnreliability +
        2 * candidate.metrics.unresolvedRoadSegments +
        airWeightPenalty;

    return {
      candidate,
      score: roundMetric(score)
    };
  });

  const lowestCarbonRouteKey = [...scored]
    .sort((left, right) => {
      const byCo2 = compareNumbers(left.candidate.metrics.totalCo2PerTonKg, right.candidate.metrics.totalCo2PerTonKg, 0.001);
      if (byCo2 !== 0) {
        return byCo2;
      }

      return left.candidate.routeKey.localeCompare(right.candidate.routeKey);
    })[0]?.candidate.routeKey || "";
  const fastestEtaRouteKey = [...scored]
    .sort((left, right) => {
      const byEta = compareNumbers(left.candidate.metrics.etaHours, right.candidate.metrics.etaHours, 0.001);
      if (byEta !== 0) {
        return byEta;
      }

      return left.candidate.routeKey.localeCompare(right.candidate.routeKey);
    })[0]?.candidate.routeKey || "";
  const minTransferRouteKey = [...scored]
    .sort((left, right) => {
      const byTransfers = compareNumbers(left.candidate.metrics.transferCount, right.candidate.metrics.transferCount, 0.001);
      if (byTransfers !== 0) {
        return byTransfers;
      }

      return left.candidate.routeKey.localeCompare(right.candidate.routeKey);
    })[0]?.candidate.routeKey || "";

  return scored
    .map(({ candidate, score }) => {
      const ranked: RankedSuggestedRoute & { routeKey: string } = {
        explanation: {
          profile,
          reasonCodes: [],
          summary: ""
        },
        metrics: candidate.metrics,
        route: candidate.route,
        routeKey: candidate.routeKey,
        score
      };

      const reasonCodes = buildReasonCodes({
        candidate: ranked,
        fastestEtaRouteKey,
        lowestCarbonRouteKey,
        minTransferRouteKey,
        profile,
        request
      });

      ranked.explanation = {
        profile,
        reasonCodes,
        summary: buildExplanationSummary(reasonCodes)
      };

      return ranked;
    })
    .sort((left, right) => {
      const byScore = compareNumbers(left.score, right.score, 0.001);
      if (byScore !== 0) {
        return byScore;
      }

      const byUnresolved = compareNumbers(left.metrics.unresolvedRoadSegments, right.metrics.unresolvedRoadSegments, 0.001);
      if (byUnresolved !== 0) {
        return byUnresolved;
      }

      const byCo2 = compareNumbers(left.metrics.totalCo2PerTonKg, right.metrics.totalCo2PerTonKg, 0.001);
      if (byCo2 !== 0) {
        return byCo2;
      }

      const byEta = compareNumbers(left.metrics.etaHours, right.metrics.etaHours, 0.001);
      if (byEta !== 0) {
        return byEta;
      }

      return left.routeKey.localeCompare(right.routeKey);
    });
};

export const toResponseAlternatives = (
  rankedCandidates: Array<RankedSuggestedRoute & { routeKey: string }>
) => {
  if (rankedCandidates.length === 0) {
    return [];
  }

  const recommended = rankedCandidates[0];
  const alternatives: Array<RankedSuggestedRoute & { routeKey: string }> = [];
  const seen = new Set<string>([recommended.routeKey]);

  const pickDistinct = (items: Array<RankedSuggestedRoute & { routeKey: string }>) => {
    const next = items.find((candidate) => !seen.has(candidate.routeKey));
    if (!next) {
      return;
    }

    seen.add(next.routeKey);
    alternatives.push(next);
  };

  pickDistinct(
    [...rankedCandidates].sort((left, right) => {
      const byCo2 = compareNumbers(left.metrics.totalCo2PerTonKg, right.metrics.totalCo2PerTonKg, 0.001);
      if (byCo2 !== 0) {
        return byCo2;
      }
      return left.routeKey.localeCompare(right.routeKey);
    })
  );
  pickDistinct(
    [...rankedCandidates].sort((left, right) => {
      const byEta = compareNumbers(left.metrics.etaHours, right.metrics.etaHours, 0.001);
      if (byEta !== 0) {
        return byEta;
      }
      return left.routeKey.localeCompare(right.routeKey);
    })
  );
  pickDistinct(
    [...rankedCandidates].sort((left, right) => {
      const byTransfers = compareNumbers(left.metrics.transferCount, right.metrics.transferCount, 0.001);
      if (byTransfers !== 0) {
        return byTransfers;
      }
      return left.routeKey.localeCompare(right.routeKey);
    })
  );

  return alternatives.map((candidate) => ({
    explanation: candidate.explanation,
    metrics: candidate.metrics,
    route: candidate.route,
    score: candidate.score
  }));
};

export const buildRoadFailures = (legs: CandidateLeg[]) =>
  legs.flatMap((leg, index) =>
    leg.roadFailureReason ? [{ legIndex: index, reason: leg.roadFailureReason }] : []
  );

