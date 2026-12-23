"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Factory, GitBranch, Workflow } from "lucide-react";
import { isDemoPath } from "@/lib/demo/routes";
import { cn } from "@/lib/utils";

/**
 * Thanh chuyển tab hợp nhất cho cụm Cơ sở, Quy trình & Phân bổ đa cấp.
 */
export default function FacilitySectionTabs() {
  const pathname = usePathname() ?? "";
  const base = isDemoPath(pathname) ? "/demo" : "";
  const tabs = [
    { href: `${base}/facilities`, label: "Cơ sở sản xuất", icon: Factory },
    { href: `${base}/processes`, label: "Quy trình sản xuất", icon: Workflow },
    { href: `${base}/carbon-operations`, label: "Phân bổ đa cấp", icon: GitBranch },
  ];
  return (
    <nav
      aria-label="Khu vực cơ sở và quy trình"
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
