export type LogisticsShipmentStatus =
"pending" |
"in_transit" |
"delivered" |
"cancelled";

export type LogisticsTransportMode = "road" | "sea" | "air" | "rail";

export interface LogisticsLocation {
  country: string;
  city: string;
  address: string;
  lat: number | null;
  lng: number | null;
}

export interface LogisticsShipmentLeg {
  id: string;
  legOrder: number;
  transportMode: LogisticsTransportMode;
  originLocation: string;
  destinationLocation: string;
  distanceKm: number;
  durationHours: number | null;
  co2e: number;
  emissionFactorUsed: number | null;
  carrierName: string;
  vehicleType: string;
}

export interface LogisticsShipmentProduct {
  id: string;
  productId: string;
  quantity: number;
  weightKg: number;
  allocatedCo2e: number;
  sku: string;
  productName: string;
}

export interface LogisticsShipmentSummary {
  id: string;
  referenceNumber: string;
  status: LogisticsShipmentStatus;
  origin: LogisticsLocation;
  destination: LogisticsLocation;
  totalWeightKg: number;
  totalDistanceKm: number;
  totalCo2e: number;
  primaryTransportMode: LogisticsTransportMode | null;
  pendingUntil: string | null;
  estimatedArrival: string | null;
  estimatedArrivalAt: string | null;
  actualArrival: string | null;
  actualArrivalAt: string | null;
  simulationEnabled: boolean;
  legsCount: number;
  productsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LogisticsShipmentDetail extends LogisticsShipmentSummary {
  companyId: string;
  legs: LogisticsShipmentLeg[];
  products: LogisticsShipmentProduct[];
}

export interface LogisticsPagination {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface LogisticsShipmentListResult {
  items: LogisticsShipmentSummary[];
  pagination: LogisticsPagination;
}

export interface LogisticsShipmentListQuery {
  search?: string;
  status?: LogisticsShipmentStatus | "all";
  transport_mode?: LogisticsTransportMode;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: "created_at" | "updated_at" | "estimated_arrival" | "total_co2e";
  sort_order?: "asc" | "desc";
}

export type ShipmentListRequestQuery = Omit<LogisticsShipmentListQuery, "page_size"> & {
  page_size?: number;
};

export interface LogisticsOverview {
  totalShipments: number;
  pending: number;
  inTransit: number;
  delivered: number;
  cancelled: number;
  totalCo2e: number;
}

export interface ShipmentMutationResult {
  id: string;
  status?: LogisticsShipmentStatus;
  updatedAt?: string;
  createdAt?: string;
  pendingUntil?: string | null;
  estimatedArrival?: string | null;
  estimatedArrivalAt?: string | null;
  actualArrival?: string | null;
  actualArrivalAt?: string | null;
  simulationEnabled?: boolean;
}

export interface ShipmentLocationInput {
  country: string;
  city: string;
  address?: string;
  lat?: number;
  lng?: number;
}

export interface ShipmentLegInput {
  leg_order: number;
  transport_mode: LogisticsTransportMode;
  origin_location: string;
  destination_location: string;
  distance_km: number;
  duration_hours?: number;
  co2e: number;
  emission_factor_used?: number;
  carrier_name?: string;
  vehicle_type?: string;
}

export interface ShipmentProductInput {
  product_id: string;
  quantity: number;
  weight_kg: number;
  allocated_co2e: number;
}

export interface CreateShipmentPayload {
  reference_number?: string;
  origin: ShipmentLocationInput;
  destination: ShipmentLocationInput;
  estimated_arrival?: string;
  legs: ShipmentLegInput[];
  products: ShipmentProductInput[];
}

export interface UpdateShipmentPayload {
  reference_number?: string;
  origin?: ShipmentLocationInput;
  destination?: ShipmentLocationInput;
  estimated_arrival?: string;
}

