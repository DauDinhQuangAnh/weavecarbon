import DemoMitigationWorkspace from "@/components/demo/DemoMitigationWorkspace";
import ScopedIntlProvider from "@/components/i18n/ScopedIntlProvider";
import { DASHBOARD_MITIGATION_OPERATIONS_NAMESPACES } from "@/lib/i18n/namespaces";

export default function DemoMitigationOperationsPage() {
  return (
    <ScopedIntlProvider namespaces={DASHBOARD_MITIGATION_OPERATIONS_NAMESPACES}>
      <DemoMitigationWorkspace />
    </ScopedIntlProvider>
  );
}
