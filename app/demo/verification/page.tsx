import Client from "@/components/dashboard/industrial/EvidenceLineageClient";
import VerificationSectionTabs from "@/components/dashboard/industrial/VerificationSectionTabs";

export default function Page() {
  return (
    <div>
      <VerificationSectionTabs />
      <Client review demo />
    </div>
  );
}
