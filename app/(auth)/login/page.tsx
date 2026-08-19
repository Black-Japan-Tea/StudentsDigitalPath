import { Suspense } from "react";
import type { CSSProperties } from "react";
import {
  BadgeCheck,
  BriefcaseBusiness,
  ClipboardCheck,
  Compass,
  FileText,
  GraduationCap,
  Network,
  ShieldCheck,
} from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { LoginStage } from "@/components/auth/login-stage";
import {
  AcademyWordmark,
  AnimatedBrandLogo,
  BrandLogo,
} from "@/components/layout/brand-logo";
import { ru } from "@/locales/ru";

type LoginAnimationStyle = CSSProperties & {
  "--la-delay"?: string;
  "--la-dur"?: string;
};

function animationStyle(
  delay: string,
  duration?: string,
): LoginAnimationStyle {
  return {
    "--la-delay": delay,
    ...(duration ? { "--la-dur": duration } : {}),
  };
}

const heroNodes = [
  {
    icon: GraduationCap,
    label: ru.auth.pathNodeProfile,
    delay: "3.08s",
  },
  {
    icon: FileText,
    label: ru.auth.pathNodeResume,
    delay: "3.23s",
  },
  {
    icon: BriefcaseBusiness,
    label: ru.auth.pathNodeVacancy,
    delay: "3.38s",
  },
  {
    icon: ClipboardCheck,
    label: ru.auth.pathNodeInternship,
    delay: "3.53s",
  },
  {
    icon: BadgeCheck,
    label: ru.auth.pathNodeSkill,
    delay: "3.68s",
  },
] as const;

const features = [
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
] as const;

function BrandIntro(): React.ReactElement {
  return (
    <div aria-hidden className="login-intro-mark">
      <div className="login-mark-plate">
        <AnimatedBrandLogo className="login-intro-crest h-full w-full p-2 lg:p-3" />
      </div>
    </div>
  );
}

function Headline(): React.ReactElement {
  return (
    <div>
      <h1
        className="login-anim login-line max-w-2xl pb-[0.08em] text-[clamp(2rem,3.2vw,3.25rem)] font-bold leading-[1.16] tracking-tight"
        style={animationStyle("2.58s", "0.72s")}
      >
        {ru.brand.product}
      </h1>
      <span
        aria-hidden
        className="login-anim login-grow-x mt-4 block h-1 w-24 origin-left rounded-full bg-accent"
        style={animationStyle("3s", "0.42s")}
      />
    </div>
  );
}

export default function LoginPage(): React.ReactElement {
  return (
    <LoginStage className="login-stage relative min-h-dvh overflow-x-hidden lg:grid lg:h-dvh lg:grid-cols-[1.05fr_0.95fr]">
      <BrandIntro />
      <div aria-hidden className="login-blue-surface fixed inset-0" />

      <section className="login-blue-panel relative flex min-h-[23rem] flex-col overflow-hidden px-5 pb-6 pt-5 text-primary-foreground sm:min-h-[25rem] sm:px-6 sm:pt-6 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:px-10 lg:pb-6 lg:pt-6 xl:px-14">
        <div className="relative z-10 flex items-center gap-3 sm:gap-4 lg:gap-5">
          <div className="login-brand-destination shrink-0 rounded-2xl bg-white">
            <BrandLogo className="h-full w-full p-2 lg:p-3" priority />
          </div>
          <div
            className="login-anim login-fade-right min-w-0 flex-1"
            style={animationStyle("2.62s", "0.58s")}
          >
            <AcademyWordmark className="max-w-md text-white" />
          </div>
        </div>

        <div className="relative z-10 mt-8 flex flex-col gap-5 sm:mt-10 lg:mt-0 lg:flex-1 lg:justify-center lg:gap-6 lg:py-4">
          <div>
            <Headline />
            <p
              className="login-anim login-fade-up mt-5 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base xl:text-lg"
              style={animationStyle("2.82s", "0.6s")}
            >
              {ru.auth.marketingLead}
            </p>
          </div>

          <div
            className="login-progress login-anim login-fade relative hidden w-full max-w-2xl pb-1 pt-3 lg:block"
            style={animationStyle("2.88s", "0.24s")}
          >
            <div
              aria-hidden
              className="absolute left-[10%] right-[10%] top-[2.125rem] h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-white/15"
            >
              <span className="login-progress-fill block h-full w-full origin-left rounded-full bg-accent" />
            </div>
            <ol
              aria-label={ru.auth.pathProgressLabel}
              className="relative grid grid-cols-5"
            >
              {heroNodes.map((node, index) => (
                <li
                  aria-current={index === heroNodes.length - 1 ? "step" : undefined}
                  className="flex min-w-0 flex-col items-center"
                  key={node.label}
                >
                  <span
                    className={`login-progress-node login-anim login-pop relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border ${
                      index === heroNodes.length - 1
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-white/25 bg-primary text-white"
                    }`}
                    style={animationStyle(node.delay, "0.42s")}
                  >
                    <node.icon aria-hidden className="h-5 w-5" />
                  </span>
                  <span
                    className="login-anim login-fade mt-3 max-w-full whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.12em] text-white/65"
                    style={animationStyle(node.delay, "0.38s")}
                  >
                    {node.label}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="relative z-10 mt-6 hidden grid-cols-3 gap-3 lg:mt-0 lg:grid xl:gap-4">
          {features.map((item, index) => (
            <div
              className="login-feature-card login-anim login-fade-up rounded-xl border border-white/15 bg-white/10 p-4"
              key={item.title}
              style={animationStyle(`${3.18 + index * 0.13}s`, "0.58s")}
            >
              <item.icon className="h-6 w-6 text-accent" />
              <p className="mt-3 font-semibold">{item.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-white/70">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="login-white-panel relative z-20 flex min-h-[calc(100dvh-23rem)] items-center justify-center overflow-hidden px-4 py-8 sm:min-h-[calc(100dvh-25rem)] sm:px-6 sm:py-10 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:py-5">
        <div aria-hidden className="login-white-surface absolute inset-0 bg-white" />
        <div className="login-form-reveal relative w-full max-w-xl">
          <Suspense fallback={<div>{ru.common.loading}</div>}>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </LoginStage>
  );
}
