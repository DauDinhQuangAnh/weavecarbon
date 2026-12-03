import { describe, expect, it } from "vitest";
import { normalizeShipmentDetail, toTransportLegs } from "./logisticsApi";

describe("public passport shipment normalization", () => {
  const liveRawShipment = {
    id: "7b4aaba5-43c7-4ac0-b0de-15210338f9b8",
    referenceNumber: "SHIP-2026-0001",
    status: "pending",
    origin: { country: "Vietnam", city: null, address: "Vietnam", lat: null, lng: null },
    destination: { country: "Germany", city: null, address: "Germany", lat: null, lng: null },
    totalWeightKg: 750,
    totalDistanceKm: 18000,
    pendingUntil: "2026-12-04T06:00:00.000Z",
    estimatedArrival: "2027-02-04",
    estimatedArrivalAt: "2027-02-04T06:00:00.000Z",
    actualArrival: null,
    actualArrivalAt: null,
    simulationEnabled: true,
    createdAt: "2026-12-03T10:52:49.160Z",
    updatedAt: "2026-12-03T10:52:49.447Z",
    legs: [
      {
        id: "3d6e6969-94f9-42f0-b825-b36091516d21",
        legOrder: 1,
        transportMode: "sea",
        originLocation: "Vietnam",
        destinationLocation: "Germany",
        distanceKm: 18000,
        durationHours: 0,
        carrierName: null,
        vehicleType: "sea"
      }
    ],
    products: [
      {
        id: "f60b66ee-6191-4739-8dd2-d7814d50f63d",
        productId: "75fe6b6f-e99e-4b18-be2a-416d3f875ba4",
        quantity: 1500,
        weightKg: 0.5,
        sku: "SKU-OUT-01",
        productName: "Áo Hoodie Nỉ Tái Chế"
      }
    ]
  };

  it("normalizes nullable public shipment fields and builds transport legs without throwing", () => {
    const normalized = normalizeShipmentDetail(liveRawShipment);
    expect(normalized).not.toBeNull();
    expect(normalized!.origin.city).toBe("");
    expect(normalized!.destination.city).toBe("");

    const legsFromNormalized = toTransportLegs(normalized!);
    expect(legsFromNormalized).toHaveLength(1);
    expect(legsFromNormalized[0].origin.name).toBe("Vietnam");
    expect(legsFromNormalized[0].destination.name).toBe("Germany");
    expect(legsFromNormalized[0].distanceKm).toBe(18000);

    // Also verify raw un-normalized shipment with city: null does not throw
    const legsFromRaw = toTransportLegs(liveRawShipment as unknown as Parameters<typeof toTransportLegs>[0]);
    expect(legsFromRaw).toHaveLength(1);
    expect(legsFromRaw[0].distanceKm).toBe(18000);
  });
});
