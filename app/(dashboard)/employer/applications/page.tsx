import { ApplicationStatus } from "@prisma/client";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  MessageSquareText,
  UserCheck,
  XCircle,
} from "lucide-react";
import { updateApplicationStatusAction } from "@/app/(dashboard)/employer/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listEmployerApplications } from "@/lib/repositories/employer-repository";
import { requireUser } from "@/lib/session";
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

export default async function EmployerApplicationsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const applications = await listEmployerApplications(user);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.employer.candidateApplications}</h1>
        <p className="page-subtitle">
          {ru.employer.candidateApplicationsSubtitle}
        </p>
      </div>
      <div className="grid gap-4 overflow-x-auto xl:grid-cols-5">
        {columns.map((column, columnIndex) => {
          const items = applications.filter(
            (item) => item.status === column.status,
          );
          return (
            <Card className="min-w-[260px] bg-secondary/30" key={column.status}>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="flex items-center gap-2">
                    <column.icon className="h-4 w-4 text-primary" />
                    {column.label}
                  </span>
                  <Badge variant="secondary">{items.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {items.map((item) => (
                  <div
                    className="rounded-xl border border-border bg-card p-4"
                    key={item.id}
                  >
                    <p className="font-semibold">{item.student}</p>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {item.vacancy}
                    </p>
                    <div className="mt-4 flex gap-2">
                      {columnIndex < 3 ? (
                        <form action={updateApplicationStatusAction}>
                          <input
                            type="hidden"
                            name="applicationId"
                            value={item.id}
                          />
                          <input
                            type="hidden"
                            name="status"
                            value={
                              columns[columnIndex + 1]?.status ??
                              ApplicationStatus.ACCEPTED
                            }
                          />
                          <Button size="sm" type="submit">
                            <ArrowRight className="h-3.5 w-3.5" />
                            {ru.employer.next}
                          </Button>
                        </form>
                      ) : null}
                      {item.status !== ApplicationStatus.REJECTED &&
                      item.status !== ApplicationStatus.ACCEPTED ? (
                        <form action={updateApplicationStatusAction}>
                          <input
                            type="hidden"
                            name="applicationId"
                            value={item.id}
                          />
                          <input
                            type="hidden"
                            name="status"
                            value={ApplicationStatus.REJECTED}
                          />
                          <Button size="sm" variant="ghost" type="submit">
                            <XCircle className="h-3.5 w-3.5" />
                          </Button>
                        </form>
                      ) : null}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
