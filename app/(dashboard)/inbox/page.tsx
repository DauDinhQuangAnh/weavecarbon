import Client from "@/components/dashboard/industrial/InboxClient";
import ProactiveAlertsPanel from "@/components/dashboard/ProactiveAlertsPanel";

export default function Page() {
  return (
    <div className="space-y-6">
      <ProactiveAlertsPanel />
      <Client />
    </div>
  );
}
