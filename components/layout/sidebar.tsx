"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@prisma/client";
import { navigationForRole } from "@/components/layout/navigation";
import { cn } from "@/lib/utils";
import { ru } from "@/locales/ru";

interface SidebarProps {
  role: Role;
}

export function Sidebar({ role }: SidebarProps): React.ReactElement {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-white/10 bg-primary text-primary-foreground lg:flex">
      <div className="border-b border-white/10 px-7 py-7">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl font-black text-primary">
            {ru.brand.monogram}
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">
              {ru.brand.shortProduct}
            </p>
            <p className="mt-1 text-xs text-white/60">{ru.brand.academy}</p>
          </div>
        </div>
      </div>
      <nav
        className="flex-1 space-y-1 overflow-y-auto px-4 py-6"
        aria-label={ru.common.mainNavigation}
      >
        {navigationForRole(role).map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg px-4 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white",
                active &&
                  "bg-white text-primary shadow-sm hover:bg-white hover:text-primary",
              )}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="m-4 rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/50">
          {ru.brand.pilot}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-white/70">
          {ru.brand.syntheticDataHint}
        </p>
      </div>
    </aside>
  );
}
