import { CheckCircle2 } from "lucide-react";
import { StudentSkillOrigin } from "@prisma/client";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { skillLevelLabel } from "@/lib/profile/skill-level";
import { cn } from "@/lib/utils";
import { ru } from "@/locales/ru";

export interface DisplaySkill {
  name: string;
  level?: number | string;
  verified?: boolean;
  origin?: StudentSkillOrigin;
}

interface SkillVerificationMarkProps {
  locale?: "RU" | "EN";
  origin?: StudentSkillOrigin;
}

export function SkillVerificationMark({
  locale = "RU",
  origin,
}: SkillVerificationMarkProps): React.ReactElement {
  const verifiedByEmployer = origin === StudentSkillOrigin.EMPLOYER;
  const label = verifiedByEmployer
    ? locale === "EN"
      ? ru.resume.verifiedByEmployerEn
      : ru.profile.verifiedByEmployer
    : locale === "EN"
      ? ru.resume.verifiedByDepartmentEn
      : ru.profile.verifiedByDepartment;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          aria-label={label}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success"
          data-skill-verified="true"
          type="button"
        >
          <CheckCircle2 aria-hidden className="h-4 w-4" />
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

interface SkillListProps {
  skills: readonly DisplaySkill[];
  className?: string;
  layout?: "stacked" | "responsive" | "compact";
  locale?: "RU" | "EN";
  tone?: "default" | "resume";
}

export function SkillList({
  skills,
  className,
  layout = "stacked",
  locale = "RU",
  tone = "default",
}: SkillListProps): React.ReactElement {
  const compact = layout === "compact";
  return (
    <ul
      className={cn(
        compact ? "flex flex-wrap gap-2.5" : "grid gap-2.5",
        layout === "responsive" && "md:grid-cols-2",
        className,
      )}
    >
      {skills.map((skill, index) => {
        const level =
          typeof skill.level === "number"
            ? skillLevelLabel(skill.level)
            : skill.level;
        return (
          <li
            className={cn(
              "min-w-0 border",
              compact
                ? "inline-flex max-w-full items-center gap-2 rounded-lg px-3 py-1.5"
                : "flex items-start gap-3 rounded-lg px-3 py-2.5",
              tone === "resume"
                ? "border-slate-200 bg-white text-slate-900"
                : "border-border bg-background text-foreground",
            )}
            key={`${skill.name}-${index}`}
          >
            <span className="min-w-0 flex-1 text-sm leading-snug">
              <span className="break-words font-medium">{skill.name}</span>
              {level !== undefined && level.length > 0 ? (
                <span
                  className={cn(
                    compact ? "ml-1" : "mt-1 block text-xs",
                    tone === "resume"
                      ? "text-slate-500"
                      : "text-muted-foreground",
                  )}
                >
                  {compact ? "· " : null}
                  {level}
                </span>
              ) : null}
            </span>
            {skill.verified ? (
              <SkillVerificationMark locale={locale} origin={skill.origin} />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
