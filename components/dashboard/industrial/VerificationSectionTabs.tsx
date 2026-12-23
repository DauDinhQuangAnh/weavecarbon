"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Archive, History, ShieldCheck } from "lucide-react";
import { isDemoPath } from "@/lib/demo/routes";
import { cn } from "@/lib/utils";

/**
 * Thanh chuyển tab hợp nhất cho cụm Kiểm toán & Xác minh
 * (Rà soát & Truy vết · Nhật ký thay đổi · Gói bằng chứng ZIP).
 */
export default function VerificationSectionTabs() {
  const pathname = usePathname() ?? "";
  const demo = isDemoPath(pathname);
  const base = demo ? "/demo" : "";
  const tabs = [
    {
      href: `${base}/verification`,
      label: "Rà soát & Truy vết",
      icon: ShieldCheck,
      active: pathname === `${base}/verification` || pathname === `${base}/evidence-graph`,
    },
    {
      href: `${base}/audit-trail`,
      label: "Nhật ký thay đổi",
      icon: History,
      active: pathname === `${base}/audit-trail`,
    },
    ...(!demo
      ? [
          {
            href: "/audit",
            label: "Gói bằng chứng ZIP",
            icon: Archive,
            active: pathname === "/audit",
          },
        ]
      : []),
  ];
  return (
    <nav
      aria-label="Khu vực kiểm toán và xác minh"
      className="mb-4 inline-flex flex-wrap gap-1 rounded-xl border border-border/80 bg-background/80 p-1 shadow-xs"
    >
      {tabs.map(({ href, label, icon: Icon, active }) => (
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
      ))}
    </nav>
  );
}
