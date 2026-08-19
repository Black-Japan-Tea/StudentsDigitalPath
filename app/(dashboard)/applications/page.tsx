import Link from "next/link";
import { ApplicationStatus } from "@prisma/client";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  MessageSquareText,
  X,
  XCircle,
} from "lucide-react";
import { respondToInvitationAction } from "@/app/(dashboard)/vacancies/actions";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  listApplicationsForStudent,
  listInvitationsForStudent,
} from "@/lib/repositories/vacancy-repository";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { ru } from "@/locales/ru";

const statusLabels: Readonly<Record<ApplicationStatus, string>> = {
  ...ru.applications.statuses,
};
const statusIcons = {
  NEW: Clock3,
  VIEWED: Eye,
  INVITED: MessageSquareText,
  REJECTED: XCircle,
  ACCEPTED: CheckCircle2,
} as const;

export default async function ApplicationsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const [applications, invitations] = await Promise.all([
    listApplicationsForStudent(user),
    listInvitationsForStudent(user),
  ]);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.nav.applications}</h1>
        <p className="page-subtitle">{ru.applications.subtitle}</p>
      </div>
      {invitations.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{ru.applications.invitations}</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {invitations.map((invitation) => (
              <div
                className="flex flex-col justify-between gap-4 py-4 lg:flex-row lg:items-center"
                key={invitation.id}
              >
                <div>
                  <p className="font-semibold">
                    {invitation.vacancyTitle} · {invitation.company}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {invitation.message}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {formatDate(invitation.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    description={
                      ru.statusDescriptions.invitation[invitation.status]
                    }
                    label={ru.statusLabels.invitation[invitation.status]}
                  />
                  {invitation.status === "SENT" ? (
                    <>
                      <MutationForm action={respondToInvitationAction}>
                        <input
                          type="hidden"
                          name="invitationId"
                          value={invitation.id}
                        />
                        <input type="hidden" name="response" value="accept" />
                        <Button size="sm" type="submit">
                          <Check className="h-4 w-4" />
                          {ru.applications.accept}
                        </Button>
                      </MutationForm>
                      <MutationForm action={respondToInvitationAction}>
                        <input
                          type="hidden"
                          name="invitationId"
                          value={invitation.id}
                        />
                        <input type="hidden" name="response" value="decline" />
                        <Button
                          size="icon"
                          variant="outline"
                          type="submit"
                          aria-label={ru.applications.declineInvitation}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </MutationForm>
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Object.values(ApplicationStatus).map((status) => {
          const Icon = statusIcons[status];
          const count = applications.filter(
            (item) => item.status === status,
          ).length;
          return (
            <Card key={status}>
              <CardContent className="flex items-center gap-4 p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-2xl font-bold">{count}</p>
                  <p className="text-xs text-muted-foreground">
                    {statusLabels[status]}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <div className="space-y-4">
        {applications.map((application) => (
          <Card key={application.id}>
            <CardContent className="flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <span className="rounded-xl bg-secondary p-3 text-primary">
                  <BriefcaseBusiness className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-semibold">{application.vacancyTitle}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {application.company}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {ru.applications.sent} {formatDate(application.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge
                  description={
                    ru.statusDescriptions.application[application.status]
                  }
                  label={statusLabels[application.status]}
                  variant={
                    application.status === ApplicationStatus.REJECTED
                      ? "destructive"
                      : application.status === ApplicationStatus.ACCEPTED
                        ? "success"
                        : "default"
                  }
                />
                <Button asChild size="icon" variant="outline">
                  <Link
                    aria-label={`${ru.common.open}: ${application.vacancyTitle}`}
                    href={`/vacancies/${application.vacancyId}`}
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
