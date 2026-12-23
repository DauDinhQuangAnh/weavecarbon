import Client from "@/components/dashboard/industrial/FacilityProcessClient";
import FacilitySectionTabs from "@/components/dashboard/industrial/FacilitySectionTabs";

export default function Page() {
  return (
    <div>
      <FacilitySectionTabs />
      <Client mode="facilities" demo />
    </div>
  );
}
