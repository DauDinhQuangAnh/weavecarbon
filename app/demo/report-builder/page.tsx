import AiReportsClient from "@/components/dashboard/ai-reports/AiReportsClient";
import ReportsTabs from "@/components/dashboard/reports/ReportsTabs";

export default function ReportBuilderPage() {
  return (
    <>
      <ReportsTabs />
      <AiReportsClient />
    </>
  );
}
