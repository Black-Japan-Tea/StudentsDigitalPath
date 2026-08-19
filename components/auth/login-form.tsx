"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  GraduationCap,
  Landmark,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ru } from "@/locales/ru";
import { Role } from "@prisma/client";

const demoUsers = [
  {
    email: "student@demo.vavt.ru",
    label: ru.roles.STUDENT,
    icon: GraduationCap,
    destination: "/profile",
  },
  {
    email: "employer@demo.vavt.ru",
    label: ru.roles.EMPLOYER,
    icon: Building2,
    destination: "/employer/vacancies",
  },
  {
    email: "dept@demo.vavt.ru",
    label: ru.roles.DEPT,
    icon: Users,
    destination: "/office/inbox",
  },
  {
    email: "career@demo.vavt.ru",
    label: ru.roles.CAREER,
    icon: Landmark,
    destination: "/analytics",
  },
  {
    email: "management@demo.vavt.ru",
    label: ru.roles.MANAGEMENT,
    icon: ShieldCheck,
    destination: "/analytics",
  },
  {
    email: "admin@demo.vavt.ru",
    label: ru.roles.ADMIN,
    icon: UserCog,
    destination: "/analytics",
  },
] as const;

const roleDestination: Readonly<Record<Role, string>> = {
  [Role.STUDENT]: "/profile",
  [Role.EMPLOYER]: "/employer/vacancies",
  [Role.DEPT]: "/office/inbox",
  [Role.CAREER]: "/analytics",
  [Role.MANAGEMENT]: "/analytics",
  [Role.ADMIN]: "/analytics",
};

function sessionRole(value: unknown): Role | undefined {
  if (!value || typeof value !== "object" || !("user" in value))
    return undefined;
  const user = value.user;
  if (!user || typeof user !== "object" || !("role" in user)) return undefined;
  return typeof user.role === "string"
    ? Object.values(Role).find((role) => role === user.role)
    : undefined;
}

export function LoginForm(): React.ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState<string>(demoUsers[0].email);
  const [password, setPassword] = useState("Demo2026!");
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);

  async function login(
    selectedEmail: string = email,
    fallbackDestination = "/",
  ): Promise<void> {
    setPending(true);
    setError(false);
    const result = await signIn("credentials", {
      email: selectedEmail,
      password,
      redirect: false,
    });
    if (result?.error) {
      setError(true);
      setPending(false);
      return;
    }
    const sessionResponse = await fetch("/api/auth/session", {
      cache: "no-store",
    });
    const session: unknown = await sessionResponse.json();
    const currentRole = sessionRole(session);
    router.push(
      searchParams.get("callbackUrl") ??
        (currentRole ? roleDestination[currentRole] : fallbackDestination),
    );
    router.refresh();
  }

  return (
    <div className="w-full max-w-xl rounded-2xl border border-border bg-card p-6 lg:p-8">
      <div className="mb-5">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
          <span className="h-2 w-2 rounded-full bg-accent" />
          {ru.brand.pilot}
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{ru.auth.title}</h1>
        <p className="mt-1 text-muted-foreground">{ru.auth.subtitle}</p>
      </div>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void login();
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="email">{ru.auth.email}</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">{ru.auth.password}</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error ? (
          <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" />
            {ru.auth.invalid}
          </div>
        ) : null}
        <Button className="w-full" size="lg" disabled={pending} type="submit">
          {pending ? ru.common.loading : ru.auth.submit}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="my-5 flex items-center gap-4 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {ru.auth.demoAccess}
        <span className="h-px flex-1 bg-border" />
      </div>
      <p className="mb-3 text-sm text-muted-foreground">{ru.auth.demoHint}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {demoUsers.map((user, index) => (
          <button
            className="login-anim login-fade-up flex h-12 items-center gap-3 rounded-xl border border-border bg-background px-3 text-left text-sm font-medium transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            key={user.email}
            style={
              {
                "--la-delay": `calc(var(--login-form-delay) + ${0.12 + index * 0.04}s)`,
                "--la-dur": "0.38s",
              } as React.CSSProperties
            }
            type="button"
            onClick={() => {
              setEmail(user.email);
              void login(user.email, user.destination);
            }}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
              <user.icon className="h-4 w-4" />
            </span>
            <span>{user.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
