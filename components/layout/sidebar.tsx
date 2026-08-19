"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@prisma/client";
import { BrandLogo } from "@/components/layout/brand-logo";
import {
  navigationForRole,
  type NavigationItem,
} from "@/components/layout/navigation";
import { cn } from "@/lib/utils";
import { ru } from "@/locales/ru";

interface SidebarProps {
  role: Role;
}

interface NavigationItemLinkProps {
  closeOnNavigate: boolean;
  item: NavigationItem;
  pathname: string;
}

function NavigationItemLink({
  closeOnNavigate,
  item,
  pathname,
}: NavigationItemLinkProps): React.ReactElement {
  const active = item.exact
    ? pathname === item.href
    : pathname.startsWith(item.href);
  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-lg px-4 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
        active &&
          "bg-white text-primary shadow-sm hover:bg-white hover:text-primary",
      )}
    >
      <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      {item.label}
    </Link>
  );

  if (closeOnNavigate) {
    return <Dialog.Close asChild>{link}</Dialog.Close>;
  }

  return link;
}

interface SidebarPanelProps {
  closeOnNavigate: boolean;
  pathname: string;
  role: Role;
  showCloseButton: boolean;
}

function SidebarPanel({
  closeOnNavigate,
  pathname,
  role,
  showCloseButton,
}: SidebarPanelProps): React.ReactElement {
  return (
    <>
      <div className="relative border-b border-white/10 px-4 py-5">
        <div
          className={cn(
            "flex min-w-0 items-center gap-2.5",
            showCloseButton && "pr-11",
          )}
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white p-1">
            <BrandLogo className="max-h-full max-w-full" priority />
          </div>
          <div className="min-w-0">
            <p className="whitespace-nowrap text-[13px] font-bold leading-tight">
              {ru.brand.product}
            </p>
            <p className="mt-1 whitespace-nowrap text-[10px] leading-tight text-white/75">
              {ru.brand.academy}
            </p>
          </div>
        </div>
        {showCloseButton ? (
          <Dialog.Close asChild>
            <button
              type="button"
              className="absolute right-2 top-[1.375rem] flex h-11 w-11 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label={ru.common.closeNavigation}
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </Dialog.Close>
        ) : null}
      </div>
      <nav
        className="flex-1 space-y-1 overflow-y-auto px-4 py-6"
        aria-label={ru.common.mainNavigation}
      >
        {navigationForRole(role).map((item) => (
          <NavigationItemLink
            closeOnNavigate={closeOnNavigate}
            item={item}
            key={item.href}
            pathname={pathname}
          />
        ))}
      </nav>
      <div className="m-4 rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/70">
          {ru.brand.pilot}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-white/70">
          {ru.brand.syntheticDataHint}
        </p>
      </div>
    </>
  );
}

export function Sidebar({ role }: SidebarProps): React.ReactElement {
  const pathname = usePathname();
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-white/10 bg-primary text-primary-foreground lg:flex">
        <SidebarPanel
          closeOnNavigate={false}
          pathname={pathname}
          role={role}
          showCloseButton={false}
        />
      </aside>

      <Dialog.Root>
        <Dialog.Trigger asChild>
          <button
            type="button"
            className="fixed left-4 top-[1.125rem] z-30 flex h-11 w-11 items-center justify-center rounded-lg text-primary transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            aria-label={ru.common.openNavigation}
          >
            <Menu className="h-7 w-7" aria-hidden="true" />
          </button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/55 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-[min(20rem,calc(100vw-1rem))] flex-col border-r border-white/10 bg-primary text-primary-foreground shadow-2xl data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:slide-in-from-left">
            <Dialog.Title className="sr-only">
              {ru.common.mainNavigation}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              {ru.common.mobileNavigationDescription}
            </Dialog.Description>
            <SidebarPanel
              closeOnNavigate
              pathname={pathname}
              role={role}
              showCloseButton
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
