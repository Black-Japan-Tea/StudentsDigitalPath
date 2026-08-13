import { Check, Circle } from "lucide-react";
import { InternshipStatus } from "@prisma/client";
import { cn } from "@/lib/utils";
import { ru } from "@/locales/ru";

const steps = [
  { status: InternshipStatus.DRAFT, label: ru.internship.steps.application },
  { status: InternshipStatus.DEPT_REVIEW, label: ru.internship.steps.approval },
  { status: InternshipStatus.CONTRACT, label: ru.internship.steps.contract },
  {
    status: InternshipStatus.ASSIGNMENT,
    label: ru.internship.steps.assignment,
  },
  { status: InternshipStatus.IN_PROGRESS, label: ru.internship.steps.practice },
  {
    status: InternshipStatus.COMPLETED,
    label: ru.internship.steps.reportAndEvaluation,
  },
] as const;
const statusProgress: Readonly<Record<InternshipStatus, number>> = {
  DRAFT: 0,
  SUBMITTED: 0,
  DEPT_REVIEW: 1,
  CONTRACT: 2,
  ASSIGNMENT: 3,
  IN_PROGRESS: 4,
  REPORT: 5,
  EVALUATION: 5,
  COMPLETED: 5,
  REJECTED: 0,
  CANCELLED: 0,
};
export function StatusStepper({
  status,
}: {
  status: InternshipStatus;
}): React.ReactElement {
  const current = statusProgress[status];
  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-[720px] items-start">
        {steps.map((step, index) => {
          const completed =
            index < current || status === InternshipStatus.COMPLETED;
          const active =
            index === current && status !== InternshipStatus.COMPLETED;
          return (
            <div
              className="relative flex flex-1 flex-col items-center text-center"
              key={step.status}
            >
              {index > 0 ? (
                <div
                  className={cn(
                    "absolute right-1/2 top-4 h-0.5 w-full",
                    index <= current ? "bg-primary" : "bg-border",
                  )}
                />
              ) : null}
              <span
                className={cn(
                  "relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 bg-card",
                  completed
                    ? "border-primary bg-primary text-white"
                    : active
                      ? "border-primary text-primary"
                      : "border-border text-muted-foreground",
                )}
              >
                {completed ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Circle className="h-3 w-3 fill-current" />
                )}
              </span>
              <span
                className={cn(
                  "mt-2 text-xs font-medium",
                  active || completed
                    ? "text-foreground"
                    : "text-muted-foreground",
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
