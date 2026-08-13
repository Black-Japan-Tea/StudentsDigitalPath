import { Bell, ChevronDown } from "lucide-react";
import type { Role } from "@prisma/client";
import { signOut } from "@/auth";
import { roleIcon } from "@/components/layout/navigation";
import { Button } from "@/components/ui/button";
import { ru } from "@/locales/ru";

interface HeaderProps {
  role: Role;
  email: string;
}

export function Header({ role, email }: HeaderProps): React.ReactElement {
  const RoleIcon = roleIcon[role];
  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-border bg-background/95 px-6 lg:px-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {ru.brand.pilot}
        </p>
        <p className="mt-1 text-sm font-semibold lg:hidden">
          {ru.brand.shortProduct}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <button
          className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground"
          aria-label={ru.common.notifications}
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-accent ring-2 ring-card" />
        </button>
        <div className="hidden items-center gap-3 rounded-xl border border-border bg-card px-3 py-2 sm:flex">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RoleIcon className="h-4 w-4" />
          </div>
          <div className="max-w-48">
            <p className="truncate text-sm font-semibold">{ru.roles[role]}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </div>
        <form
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
