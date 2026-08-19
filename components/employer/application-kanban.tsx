"use client";

import {
  type CSSProperties,
  type DragEvent,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApplicationStatus } from "@prisma/client";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  MessageSquareText,
  RotateCcw,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { updateApplicationStatusAction } from "@/app/(dashboard)/employer/actions";
import { canMoveApplication } from "@/lib/applications/status";
import type { EmployerApplicationItem } from "@/lib/repositories/employer-repository";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { ru } from "@/locales/ru";

const columns = [
  {
    status: ApplicationStatus.NEW,
    label: ru.employer.columns.NEW,
    icon: MessageSquareText,
  },
  {
    status: ApplicationStatus.VIEWED,
    label: ru.employer.columns.VIEWED,
    icon: Eye,
  },
  {
    status: ApplicationStatus.INVITED,
    label: ru.employer.columns.INVITED,
    icon: UserCheck,
  },
  {
    status: ApplicationStatus.ACCEPTED,
    label: ru.employer.columns.ACCEPTED,
    icon: CheckCircle2,
  },
  {
    status: ApplicationStatus.REJECTED,
    label: ru.employer.columns.REJECTED,
    icon: XCircle,
  },
] as const;

const nextStatus: Readonly<Partial<Record<ApplicationStatus, ApplicationStatus>>> = {
  [ApplicationStatus.NEW]: ApplicationStatus.VIEWED,
  [ApplicationStatus.VIEWED]: ApplicationStatus.INVITED,
  [ApplicationStatus.INVITED]: ApplicationStatus.ACCEPTED,
};

interface ApplicationKanbanProps {
  applications: readonly EmployerApplicationItem[];
}

type KanbanCardStyle = CSSProperties & {
  "--kanban-delay": string;
};

function kanbanCardStyle(
  columnIndex: number,
  itemIndex: number,
): KanbanCardStyle {
  const step = Math.min(columnIndex * 2 + itemIndex, 10);
  return { "--kanban-delay": `${step * 35}ms` };
}

export function ApplicationKanban({
  applications,
}: ApplicationKanbanProps): React.ReactElement {
  const router = useRouter();
  const { notify } = useToast();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const draggedIdRef = useRef<string | null>(null);
  const [pending, startTransition] = useTransition();
  const draggedApplication = draggedId
    ? applications.find((item) => item.id === draggedId)
    : undefined;

  function move(applicationId: string, status: ApplicationStatus): void {
    const application = applications.find((item) => item.id === applicationId);
    if (!application || !canMoveApplication(application.status, status)) return;
    const formData = new FormData();
    formData.set("applicationId", applicationId);
    formData.set("status", status);
    startTransition(() => {
      void updateApplicationStatusAction(formData)
        .then(() => {
          notify("success", ru.common.actionSucceeded);
          router.refresh();
        })
        .catch((error: unknown) => {
          console.error(ru.common.actionFailed, error);
          notify("error", ru.common.actionFailed);
        });
    });
  }

  function drop(event: DragEvent<HTMLElement>, status: ApplicationStatus): void {
    event.preventDefault();
    const applicationId =
      event.dataTransfer.getData("text/plain") || draggedIdRef.current;
    if (applicationId) move(applicationId, status);
    draggedIdRef.current = null;
    setDraggedId(null);
  }

  return (
    <div
      aria-busy={pending}
      className="overflow-x-auto rounded-2xl bg-secondary/60"
    >
      <div className="grid min-w-[76rem] grid-cols-5 items-start">
        {columns.map((column, columnIndex) => {
          const items = applications.filter(
            (item) => item.status === column.status,
          );
          const canReceive = draggedApplication
            ? canMoveApplication(draggedApplication.status, column.status)
            : false;
          const headingId = `application-column-${column.status.toLowerCase()}`;

          return (
            <section
              aria-labelledby={headingId}
              className={cn(
                "min-w-0 px-3 py-4 transition-colors sm:px-4",
                columnIndex > 0 && "border-l border-border/70",
                canReceive && "bg-primary/[0.045]",
              )}
              data-application-status={column.status}
              key={column.status}
              onDragOver={(event) => {
                if (canReceive) event.preventDefault();
              }}
              onDrop={(event) => drop(event, column.status)}
            >
              <header className="mb-4 flex items-center justify-between gap-3 px-1">
                <h2
                  className="flex min-w-0 items-center gap-2 text-sm font-semibold"
                  id={headingId}
                >
                  <column.icon
                    aria-hidden
                    className="h-4 w-4 shrink-0 text-primary"
                  />
                  <span className="truncate">{column.label}</span>
                </h2>
                <Badge className="bg-background" variant="secondary">
                  {items.length}
                </Badge>
              </header>

              <div className="space-y-3" role="list">
                {items.map((item, itemIndex) => {
                  const forward = nextStatus[item.status];
                  return (
                    <article
                      className={cn(
                        "kanban-card kanban-card-enter rounded-xl bg-card p-4 transition-[transform,box-shadow,opacity] duration-200 hover:-translate-y-0.5 hover:shadow-md",
                        draggedId === item.id && "opacity-45",
                      )}
                      data-application-id={item.id}
                      draggable={!pending}
                      key={item.id}
                      onDragEnd={() => {
                        draggedIdRef.current = null;
                        setDraggedId(null);
                      }}
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", item.id);
                        draggedIdRef.current = item.id;
                        setDraggedId(item.id);
                      }}
                      role="listitem"
                      style={kanbanCardStyle(columnIndex, itemIndex)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {item.profileAvailable ? (
                            <Link
                              className="font-semibold text-primary underline-offset-4 hover:underline"
                              href={`/employer/candidates/${item.studentId}`}
                            >
                              {item.student}
                            </Link>
                          ) : (
                            <p className="font-semibold">{item.student}</p>
                          )}
                          {item.anonymous ? (
                            <Badge className="mt-2" variant="secondary">
                              {ru.privacy.ANONYMOUS}
                            </Badge>
                          ) : null}
                        </div>
                        {item.status !== ApplicationStatus.REJECTED &&
                        item.status !== ApplicationStatus.ACCEPTED ? (
                          <MutationForm action={updateApplicationStatusAction}>
                            <input
                              name="applicationId"
                              type="hidden"
                              value={item.id}
                            />
                            <input
                              name="status"
                              type="hidden"
                              value={ApplicationStatus.REJECTED}
                            />
                            <Button
                              aria-label={ru.employer.rejectApplication}
                              className="h-8 min-h-8 w-8 px-0 text-muted-foreground hover:text-destructive"
                              size="icon"
                              type="submit"
                              variant="ghost"
                            >
                              <X aria-hidden className="h-4 w-4" />
                            </Button>
                          </MutationForm>
                        ) : null}
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {item.vacancy}
                      </p>

                      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border/70 pt-3">
                        <div>
                          <dt className="text-[0.6875rem] text-muted-foreground">
                            {ru.employer.matchScore}
                          </dt>
                          <dd className="mt-0.5 text-base font-bold text-primary">
                            {item.score}%
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[0.6875rem] text-muted-foreground">
                            {ru.profile.gpa}
                          </dt>
                          <dd className="mt-0.5 text-base font-semibold">
                            {item.gpa?.toFixed(2) ?? ru.common.hidden}
                          </dd>
                        </div>
                      </dl>

                      {forward ? (
                        <div className="kanban-card-actions">
                          <div className="kanban-card-actions-inner">
                            <MutationForm
                              action={updateApplicationStatusAction}
                              className="w-full"
                            >
                              <input
                                name="applicationId"
                                type="hidden"
                                value={item.id}
                              />
                              <input name="status" type="hidden" value={forward} />
                              <Button
                                className="w-full"
                                disabled={pending}
                                size="sm"
                                type="submit"
                              >
                                {ru.employer.next}
                                <ArrowRight aria-hidden className="h-3.5 w-3.5" />
                              </Button>
                            </MutationForm>
                          </div>
                        </div>
                      ) : item.status === ApplicationStatus.REJECTED ? (
                        <div className="kanban-card-actions">
                          <div className="kanban-card-actions-inner">
                            <MutationForm
                              action={updateApplicationStatusAction}
                              className="w-full"
                            >
                              <input
                                name="applicationId"
                                type="hidden"
                                value={item.id}
                              />
                              <input
                                name="status"
                                type="hidden"
                                value={ApplicationStatus.NEW}
                              />
                              <Button
                                className="w-full"
                                disabled={pending}
                                size="sm"
                                type="submit"
                                variant="outline"
                              >
                                <RotateCcw aria-hidden className="h-3.5 w-3.5" />
                                {ru.employer.restoreApplication}
                              </Button>
                            </MutationForm>
                          </div>
                        </div>
                      ) : null}
                    </article>
                  );
                })}

                {items.length === 0 ? (
                  <p
                    className="flex min-h-32 items-center justify-center px-3 text-center text-xs text-muted-foreground"
                    role="status"
                  >
                    {ru.employer.emptyColumn}
                  </p>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
