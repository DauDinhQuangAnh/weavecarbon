import Client from "@/components/dashboard/industrial/CarbonInsightsClient";
import EmissionsSectionTabs from "@/components/dashboard/industrial/EmissionsSectionTabs";

export default function Page() {
  return (
    <div>
      <EmissionsSectionTabs />
      <Client mode="emissions" demo />
    </div>
  );
}
