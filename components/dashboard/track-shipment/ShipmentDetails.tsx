"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle } from
"@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Package,
  Calendar,
  Clock,
  Anchor,
  Ship,
  Plane,
  Truck,
  CheckCircle2,
  XCircle } from
"lucide-react";
import type { TrackShipment } from "./types";
const TransportMap = dynamic(() => import("@/components/ui/TransportMap"), {
  loading: () => <div className="h-[420px] animate-pulse rounded-xl bg-muted" />,
  ssr: false
});
import { useAppRoutes } from "@/lib/demo/routes";
import { updateLogisticsShipmentStatus } from "@/lib/logisticsApi";
import { isApiError } from "@/lib/apiClient";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import { showNoPermissionToast } from "@/lib/noPermissionToast";
import { useAppLanguage } from "@/lib/i18n/appLanguage";

interface ShipmentDetailsProps {
  shipment: TrackShipment | null;
  onRefresh?: () => void;
}

const STATUS_PALETTE = {
  in_transit: {
    badge: "border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-50",
    header: "bg-sky-50/50 border-sky-100",
    location: "bg-sky-50/50 border-sky-200",
    locationDot: "bg-sky-500",
    locationText: "text-sky-700"
  },
  delivered: {
    badge: "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50",
    header: "bg-emerald-50/50 border-emerald-100",
    location: "bg-emerald-50/50 border-emerald-200",
    locationDot: "bg-emerald-500",
    locationText: "text-emerald-700"
  },
  pending: {
    badge: "border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50",
    header: "bg-amber-50/50 border-amber-100",
    location: "bg-amber-50/50 border-amber-200",
    locationDot: "bg-amber-500",
    locationText: "text-amber-700"
  },
  cancelled: {
    badge: "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50",
    header: "bg-rose-50/50 border-rose-100",
    location: "bg-rose-50/50 border-rose-200",
    locationDot: "bg-rose-500",
    locationText: "text-rose-700"
  },
  unknown: {
    badge: "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-50",
    header: "bg-slate-50/50 border-slate-100",
    location: "bg-slate-50/50 border-slate-200",
    locationDot: "bg-slate-500",
    locationText: "text-slate-700"
  }
} as const;

const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const parseShipmentDate = (value: string | null | undefined) => {
  if (!value) return null;
  if (ISO_DATE_ONLY_REGEX.test(value)) {
    const [year, month, day] = value.split("-").map((part) => Number(part));
    return new Date(year, month - 1, day);
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatShipmentDate = (value: string | null | undefined, locale: string) => {
  const parsed = parseShipmentDate(value);
  if (!parsed) return "--";
  return parsed.toLocaleDateString(locale);
};

const formatShipmentDateTime = (value: string | null | undefined, locale: string) => {
  const parsed = parseShipmentDate(value);
  if (!parsed) return "--";

  const options =
  ISO_DATE_ONLY_REGEX.test(value || "") ?
  { year: "numeric", month: "short", day: "2-digit" } as const :
  {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  } as const;

  return parsed.toLocaleString(locale, options);
};

const ShipmentDetails: React.FC<ShipmentDetailsProps> = ({
  shipment,
  onRefresh
}) => {
  const t = useTranslations("trackShipment");
  const appLanguage = useAppLanguage();
  const displayLocale = appLanguage === "en" ? "en-US" : "vi-VN";
  const router = useRouter();
  const appRoutes = useAppRoutes();
  const { canMutate } = usePermissions();
  const [isCancelling, setIsCancelling] = useState(false);
  const formatDistanceKm = (value: number) =>
  value.toLocaleString(displayLocale, { maximumFractionDigits: 3 });
  const formatExactValue = (value: number) =>
  value.toLocaleString(displayLocale, { maximumFractionDigits: 3 });
  const mapSubject = shipment?.id || shipment?.productName || "";
  const statusPalette =
  shipment && shipment.status in STATUS_PALETTE ?
  STATUS_PALETTE[shipment.status as keyof typeof STATUS_PALETTE] :
  STATUS_PALETTE.unknown;
  const canCancel =
  Boolean(
    shipment &&
    shipment.shipmentId &&
    (shipment.status === "pending" ||
      (shipment.status === "in_transit" && !shipment.simulationEnabled)) &&
    (canMutate || appRoutes.isDemo)
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "delivered":
        return (
          <Badge className={STATUS_PALETTE.delivered.badge}>
            <CheckCircle2 className="w-3 h-3 mr-1" />
            {t("statuses.delivered")}
          </Badge>);

      case "in_transit":
        return (
          <Badge className={STATUS_PALETTE.in_transit.badge}>
            <Truck className="w-3 h-3 mr-1" />
            {t("statuses.inTransit")}
          </Badge>);

      case "pending":
        return (
          <Badge className={STATUS_PALETTE.pending.badge}>
            <Clock className="w-3 h-3 mr-1" />
            {t("statuses.pending")}
          </Badge>);

      case "cancelled":
        return (
          <Badge className={STATUS_PALETTE.cancelled.badge}>
            <XCircle className="w-3 h-3 mr-1" />
            {t("statuses.cancelled")}
          </Badge>);

      default:
        return <Badge className={STATUS_PALETTE.unknown.badge}>{t("statuses.unknown")}</Badge>;
    }
  };

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case "ship":
        return Ship;
      case "air":
        return Plane;
      default:
        return Truck;
    }
  };

  const getModeLabel = (mode: string) =>
  t.has(`transportModes.${mode}`) ?
  t(`transportModes.${mode}`) :
  mode;

  const handleCancelShipment = async () => {
    if (!canMutate) {
      showNoPermissionToast();
      return;
    }
    if (!shipment?.shipmentId || !canCancel || isCancelling) return;

    const confirmed = window.confirm(t("confirmCancel"));
    if (!confirmed) return;

    try {
      setIsCancelling(true);
      await updateLogisticsShipmentStatus(shipment.shipmentId, "cancelled");
      toast.success(t("cancelSuccess"));
      onRefresh?.();
    } catch (error) {
      if (isApiError(error) && error.message) {
        toast.error(error.message);
      } else {
        toast.error(t("cancelFailed"));
      }
    } finally {
      setIsCancelling(false);
    }
  };

  if (!shipment) {
    return (
      <div className="xl:col-span-2">
        <Card className="h-96 flex items-center justify-center">
          <div className="text-center text-muted-foreground">
            <Package className="w-12 h-12 mx-auto mb-4" />
            <p>{t("selectShipment")}</p>
          </div>
        </Card>
      </div>);

  }

  return (
    <div className="space-y-6 xl:col-span-2">
      
      <TransportMap
        legs={shipment.legs}
        onRefresh={onRefresh}
        mapSubject={mapSubject}
        stackSubjectOnMobile
        showSubjectMeta={false} />


      
      <Card className="border shadow-sm">
        <CardHeader className={`border-b p-4 sm:p-6 ${statusPalette.header}`}>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <Package className="h-5 w-5 shrink-0" />
                <span className="truncate">{shipment.productName}</span>
              </CardTitle>
              <CardDescription className="mt-1 break-words text-xs text-slate-600 sm:text-sm">
                {shipment.id} | {t("containerLabel")}: {shipment.containerNo || t("containerUnknown")}
              </CardDescription>
            </div>
            <div className="self-start sm:self-auto">
              {getStatusBadge(shipment.status)}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 px-3 pt-3 sm:space-y-6 sm:px-4 md:px-6">
          
          <div className={`rounded-lg border p-3 sm:p-4 ${statusPalette.location}`}>
            <div className="mb-2 flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full animate-pulse ${statusPalette.locationDot}`} />
              <span className="text-sm font-medium sm:text-base">{t("currentLocation")}</span>
            </div>
            <p className={`break-words text-base font-semibold sm:text-lg ${statusPalette.locationText}`}>
              {shipment.currentLocation}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Vị trí ước tính từ trạng thái và tuyến, không phải dữ liệu GPS của hãng vận chuyển.
            </p>
          </div>

          
          <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-left md:p-3 md:text-center">
              <div className="flex items-start gap-2.5 md:flex-col md:items-center md:gap-1">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 sm:h-5 sm:w-5" />
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">{t("departureDate")}</p>
                  <p className="text-sm font-medium text-slate-800">
                    {formatShipmentDate(shipment.departureDate, displayLocale)}
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-left md:p-3 md:text-center">
              <div className="flex items-start gap-2.5 md:flex-col md:items-center md:gap-1">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 sm:h-5 sm:w-5" />
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">{t("estimatedArrival")}</p>
                  <p className="text-sm font-medium text-slate-800">
                    {formatShipmentDateTime(shipment.estimatedArrival, displayLocale)}
                  </p>
                </div>
              </div>
            </div>
            <div className="col-span-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-left md:col-span-1 md:p-3 md:text-center">
              <div className="flex items-start gap-2.5 md:flex-col md:items-center md:gap-1">
                <Anchor className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 sm:h-5 sm:w-5" />
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">{t("carrier")}</p>
                  <p className="break-words text-sm font-medium text-slate-800 md:truncate">
                    {shipment.carrier}
                  </p>
                </div>
              </div>
            </div>
            <div className="col-span-2 rounded-lg border border-orange-200 bg-orange-50/70 p-2.5 text-left md:col-span-1 md:p-3 md:text-center">
              <div className="flex items-start gap-2.5 md:flex-col md:items-center md:gap-1">
                <div className="flex h-4 w-4 shrink-0 items-center justify-center text-[10px] font-bold text-orange-500 sm:h-5 sm:w-5 sm:text-xs">
                  CO2
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">{t("emissions")}</p>
                  <p className="text-sm font-medium text-orange-600">
                    {formatExactValue(shipment.totalCO2)} {t("units.kg")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          
          <div>
            <h4 className="mb-3 text-sm font-medium sm:mb-4 sm:text-base">{t("timeline")}</h4>
            <div className="space-y-3 sm:space-y-4">
              {shipment.legs.map((leg, index) => {
                const Icon = getModeIcon(leg.mode);
                const isComplete =
                shipment.progress >=
                (index + 1) / shipment.legs.length * 100;
                const isActive =
                shipment.progress > index / shipment.legs.length * 100 &&
                shipment.progress <
                (index + 1) / shipment.legs.length * 100;

                return (
                  <div
                    key={leg.id}
                    className="flex gap-3 rounded-lg border border-slate-200 bg-slate-50/40 p-2.5 sm:gap-4 sm:p-3">

                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full sm:h-10 sm:w-10 ${
                        isComplete ?
                        "bg-emerald-100 text-emerald-600" :
                        isActive ?
                        "bg-sky-500 text-white animate-pulse" :
                        "bg-slate-100 text-slate-500"}`
                        }>

                        <Icon className="w-5 h-5" />
                      </div>
                      {index < shipment.legs.length - 1 &&
                      <div
                        className={`w-0.5 flex-1 my-2 ${
                        isComplete ? "bg-emerald-300" : "bg-slate-200"}`
                        } />

                      }
                    </div>
                    <div className="flex-1 pb-1">
                      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <h5 className="text-sm font-medium text-slate-800 sm:text-base">
                          {t("legNumber")} {leg.legNumber}:{" "}
                          {getModeLabel(leg.mode)}
                        </h5>
                        <Badge
                          className={`${leg.type === "international" ?
                          "border border-sky-200 bg-sky-50 text-sky-700 text-xs" :
                          "border border-slate-200 bg-slate-50 text-slate-700 text-xs"} self-start sm:self-auto`}
                        >
                          {t("legNumber")} {leg.legNumber ?? index + 1}
                        </Badge>
                      </div>
                      <p className="mt-1 break-words text-xs text-slate-600 sm:text-sm">
                        {leg.origin.name} {"->"} {leg.destination.name}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 sm:gap-x-4">
                        <span>{formatDistanceKm(leg.distanceKm)} {t("units.km")}</span>
                        <span className="text-orange-600">
                          {formatExactValue(leg.co2Kg)} {t("units.kgCo2")}
                        </span>
                      </div>
                    </div>
                  </div>);

              })}
            </div>
          </div>

          
          <div className="flex flex-col gap-2 pt-4 sm:flex-row sm:gap-3">
            <div className="grid grid-cols-2 gap-2 sm:contents">
            <Button
              variant="outline"
              className="w-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50 sm:flex-1"
              onClick={() => {
                if (appRoutes.isDemo) {
                  if (shipment.productId) {
                    router.push(appRoutes.toSummaryPath(shipment.productId));
                    return;
                  }
                  router.push(appRoutes.toAppPath("/logistics"));
                  return;
                }

                const params = new URLSearchParams();

                if (shipment.shipmentId) {
                  params.set("shipmentId", shipment.shipmentId);
                }
                if (shipment.productId) {
                  params.set("productId", shipment.productId);
                }
                if (shipment.productName) {
                  params.set("productName", shipment.productName);
                }
                if (shipment.sku) {
                  params.set("productCode", shipment.sku);
                }

                router.push(
                  params.toString().length > 0 ? `/transport?${params.toString()}` : "/transport"
                );
              }}>

              {t("viewLogistics")}
            </Button>
            <Button
              className="w-full !bg-emerald-600 !text-white hover:!bg-emerald-700 sm:flex-1"
              onClick={() => {
                if (appRoutes.isDemo) {
                  if (shipment.productId) {
                    router.push(appRoutes.toSummaryPath(shipment.productId));
                    return;
                  }
                  router.push(appRoutes.toAppPath("/products"));
                  return;
                }

                if (shipment.productId) {
                  router.push(
                    `/calculation-history?productId=${encodeURIComponent(shipment.productId)}`
                  );
                  return;
                }
                router.push("/calculation-history");
              }}>
              
              {t("viewCarbonHistory")}
            </Button>
            </div>
            {canCancel &&
            <Button
              variant="destructive"
              className="w-full sm:flex-1"
              onClick={() => {
                void handleCancelShipment();
              }}
              disabled={isCancelling}>
                {isCancelling ? t("cancelling") : t("cancelShipment")}
              </Button>
            }
          </div>
        </CardContent>
      </Card>
    </div>);

};

export default ShipmentDetails;
