"use client";

import { useEffect, useState, useTransition, type MouseEvent } from "react";
import { Building2, ArrowRight, Play, Loader2 } from "lucide-react";
import Link from "next/link";
import { useLandingT } from "./LandingLanguage";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface UserTypeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const UserTypeDialog = ({ open, onOpenChange }: UserTypeDialogProps) => {
  const t = useLandingT("userType");
  const tAuth = useLandingT("auth");
  const router = useRouter();
  const { startLocalDemo } = useAuth();
  const [demoLoading, setDemoLoading] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<"b2b" | "demo-b2b" | null>(null);
  const [isNavigating, startNavigation] = useTransition();
  const busyTarget = demoLoading ? "demo-b2b" : isNavigating ? pendingTarget : null;

  useEffect(() => {
    if (!open) return;

    router.prefetch("/auth");
    router.prefetch("/demo/overview");
  }, [open, router]);

  const navigateTo = (target: NonNullable<typeof pendingTarget>, href: string) => {
    setPendingTarget(target);
    startNavigation(() => {
      router.push(href);
    });
  };

  const handleAccountLink = (
    event: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (busyTarget) return;
    navigateTo("b2b", href);
  };

  const handleDemoLogin = async () => {
    if (busyTarget) return;

    setDemoLoading(true);
    try {
      const { error } = await startLocalDemo("b2b_standard_20");
      if (error) {
        toast.error(`${tAuth("error")}: ${error.message}`);
        return;
      }

      navigateTo("demo-b2b", "/demo/overview");
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-lg p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold">
            {t("title")}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-3 py-4 sm:gap-4 sm:py-6">
          <Link
            href="/auth?type=b2b&forceLogin=1"
            onClick={(event) => handleAccountLink(event, "/auth?type=b2b&forceLogin=1")}
            aria-busy={busyTarget === "b2b"}
            className="group flex items-center gap-3 rounded-xl border-2 border-border bg-card p-4 transition-all duration-300 hover:border-primary/50 hover:bg-primary/5 sm:gap-4 sm:p-5"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:h-14 sm:w-14">
              <Building2 className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="flex-1">
              <h3 className="mb-1 text-lg font-semibold text-foreground">
                {t("b2b")}
              </h3>
              <p className="text-sm text-muted-foreground">{t("b2bDesc")}</p>
            </div>
            {busyTarget === "b2b" ?
              <Loader2 className="h-5 w-5 animate-spin text-primary" aria-label={tAuth("loading")} /> :
              <ArrowRight className="h-5 w-5 text-muted-foreground transition-colors group-hover:text-primary" />}
          </Link>

          <div className="pt-2">
            <div className="mb-3 flex items-center gap-3 text-xs uppercase tracking-[0.16em] text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              <span>{t("orTry")}</span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <button
              type="button"
              onClick={() => void handleDemoLogin()}
              disabled={busyTarget !== null}
              className="group flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-muted/30 px-5 py-4 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:pointer-events-none disabled:opacity-60"
            >
              {busyTarget === "demo-b2b" ?
                <Loader2 className="h-4 w-4 animate-spin text-primary" /> :
                <Play className="h-4 w-4 text-primary" />}
              <span>{busyTarget === "demo-b2b" ? tAuth("loading") : t("demoB2B")}</span>
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UserTypeDialog;
