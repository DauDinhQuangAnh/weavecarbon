"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Flame } from "lucide-react";
import { isDemoPath } from "@/lib/demo/routes";
import { cn } from "@/lib/utils";

/**
 * Thanh chuyển tab hợp nhất cho Phát thải (Scope 1–2–3) và Điểm nóng Pareto.
 */
export default function EmissionsSectionTabs() {
  const pathname = usePathname() ?? "";
  const base = isDemoPath(pathname) ? "/demo" : "";
  const tabs = [
    { href: `${base}/emissions`, label: "Phát thải (Scope 1–2–3)", icon: BarChart3 },
    { href: `${base}/hotspots`, label: "Điểm nóng Pareto", icon: Flame },
  ];
  return (
    <nav
      aria-label="Khu vực phát thải và điểm nóng"
      className="mb-4 inline-flex flex-wrap gap-1 rounded-xl border border-border/80 bg-background/80 p-1 shadow-xs"
    >
      {tabs.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
