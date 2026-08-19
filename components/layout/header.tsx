import Link from "next/link";
import { Bell, ChevronDown, ExternalLink } from "lucide-react";
import type { Role } from "@prisma/client";
import { signOut } from "@/auth";
import { roleIcon } from "@/components/layout/navigation";
import { Button } from "@/components/ui/button";
import { DismissibleDetails } from "@/components/ui/dismissible-details";
import type { UserNotification } from "@/lib/repositories/notification-repository";
import { formatDateTime } from "@/lib/utils";
import { ru } from "@/locales/ru";

interface HeaderProps {
  role: Role;
  email: string;
  notifications: readonly UserNotification[];
}

export function Header({
  role,
  email,
  notifications,
}: HeaderProps): React.ReactElement {
  const RoleIcon = roleIcon[role];
  const unreadCount = notifications.filter(
    (notification) => notification.readAt === null,
  ).length;
  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-border bg-background/95 pl-20 pr-4 md:pr-6 lg:px-10">
      <div className="hidden min-w-0 md:block">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {ru.brand.pilot}
        </p>
        <p className="mt-1 text-sm font-semibold lg:hidden">
          {ru.brand.product}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <DismissibleDetails className="group relative">
          <summary
            className="relative flex h-[3.375rem] w-[3.375rem] cursor-pointer list-none items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden"
            aria-label={ru.common.notifications}
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unreadCount > 0 ? (
              <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-accent ring-2 ring-card" />
            ) : null}
          </summary>
          <div className="absolute right-0 top-14 z-40 w-[min(24rem,calc(100vw-3rem))] overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <p className="font-semibold">{ru.common.notifications}</p>
              <span className="text-xs text-muted-foreground">{unreadCount}</span>
            </div>
            {notifications.length > 0 ? (
              <div className="max-h-96 overflow-y-auto">
                {notifications.map((notification) => {
                  const content = (
                    <>
                      <span className="flex items-start justify-between gap-3">
                        <span className="font-semibold text-foreground">
                          {notification.title}
                        </span>
                        {notification.readAt === null ? (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                        ) : null}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                        {notification.body}
                      </span>
                      <span className="mt-2 block text-xs text-muted-foreground">
                        {formatDateTime(notification.createdAt)}
                      </span>
                    </>
                  );
                  return notification.linkUrl ? (
                    <Link
                      className="block border-b border-border px-5 py-4 transition-colors last:border-0 hover:bg-muted"
                      href={notification.linkUrl}
                      key={notification.id}
                    >
                      {content}
                    </Link>
                  ) : (
                    <div
                      className="border-b border-border px-5 py-4 last:border-0"
                      key={notification.id}
                    >
                      {content}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                {ru.common.noNotifications}
              </p>
            )}
          </div>
        </DismissibleDetails>
        <DismissibleDetails className="group relative hidden sm:block">
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl border border-border bg-card px-3 py-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <RoleIcon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="max-w-48 text-left">
              <span className="block truncate text-sm font-semibold">
                {ru.roles[role]}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {email}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="absolute right-0 top-14 z-40 w-72 rounded-xl border border-border bg-card p-3 shadow-card">
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {ru.common.account}
            </p>
            <p className="truncate px-3 text-sm font-semibold">{email}</p>
            <Button asChild className="mt-3 w-full justify-start" variant="ghost">
              <Link href="/">
                <ExternalLink className="h-4 w-4" />
                {ru.common.openDashboard}
              </Link>
            </Button>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <Button className="w-full justify-start" variant="ghost" type="submit">
                {ru.nav.signOut}
              </Button>
            </form>
          </div>
        </DismissibleDetails>
        <form
          className="sm:hidden"
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <Button variant="ghost" type="submit">
            {ru.nav.signOut}
          </Button>
        </form>
      </div>
    </header>
  );
}
