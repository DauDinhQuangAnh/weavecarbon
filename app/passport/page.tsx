import { Suspense } from "react";
import PassportClient from "@/components/passport/PassportClient";
import ScopedIntlProvider from "@/components/i18n/ScopedIntlProvider";
import AutoLocalizer from "@/components/i18n/AutoLocalizer";
import { DASHBOARD_PASSPORT_NAMESPACES } from "@/lib/i18n/namespaces";

function PassportLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-transparent" />
    </div>
  );
}

export default function PassportPage() {
  return (
    <ScopedIntlProvider namespaces={DASHBOARD_PASSPORT_NAMESPACES}>
      <AutoLocalizer />
      <Suspense fallback={<PassportLoading />}>
        <PassportClient />
      </Suspense>
    </ScopedIntlProvider>
  );
}
