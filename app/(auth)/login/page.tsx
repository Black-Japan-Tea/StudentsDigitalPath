import { Suspense } from "react";
import { Compass, Network, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { ru } from "@/locales/ru";

export default function LoginPage(): React.ReactElement {
  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-primary px-12 py-14 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/15" />
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full border border-white/15" />
        <div className="relative">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">
            {ru.brand.academy}
          </p>
          <h2 className="mt-5 max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight">
            {ru.brand.product}
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">
            {ru.auth.marketingLead}
          </p>
        </div>
        <div className="relative grid gap-4 xl:grid-cols-3">
          {[
            {
              icon: Compass,
              title: ru.auth.featureProfileTitle,
              text: ru.auth.featureProfileText,
            },
            {
              icon: Network,
              title: ru.auth.featureMatchingTitle,
              text: ru.auth.featureMatchingText,
            },
            {
              icon: ShieldCheck,
              title: ru.auth.featureEdoTitle,
              text: ru.auth.featureEdoText,
            },
          ].map((item) => (
            <div
              className="rounded-xl border border-white/15 bg-white/10 p-5"
              key={item.title}
            >
              <item.icon className="h-6 w-6 text-orange-300" />
              <p className="mt-4 font-semibold">{item.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-white/70">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>
      <section className="flex min-h-screen items-center justify-center px-6 py-10">
        <Suspense fallback={<div>{ru.common.loading}</div>}>
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
