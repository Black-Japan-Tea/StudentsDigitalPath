import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  FileSignature,
  History,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import {
  InternshipDocumentStatus,
  InternshipStatus,
  Role,
} from "@prisma/client";
import { transitionInternshipAction } from "@/app/(dashboard)/internships/actions";
import { assignUniversitySupervisorAction } from "@/app/(dashboard)/internships/actions";
import { StatusStepper } from "@/components/internships/status-stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/ui/status-badge";
import type { InternshipDetails } from "@/lib/repositories/internship-query-repository";
import { formatDate } from "@/lib/utils";
import {
  formatDeadline,
  formatLongDateTime,
} from "@/lib/format/date-time";
import { ru } from "@/locales/ru";

const nextByStatus: Readonly<
  Partial<Record<InternshipStatus, InternshipStatus>>
> = {
  [InternshipStatus.DRAFT]: InternshipStatus.SUBMITTED,
  [InternshipStatus.DEPT_REVIEW]: InternshipStatus.CONTRACT,
  [InternshipStatus.CONTRACT]: InternshipStatus.ASSIGNMENT,
  [InternshipStatus.ASSIGNMENT]: InternshipStatus.IN_PROGRESS,
  [InternshipStatus.IN_PROGRESS]: InternshipStatus.REPORT,
  [InternshipStatus.REPORT]: InternshipStatus.EVALUATION,
  [InternshipStatus.REJECTED]: InternshipStatus.DRAFT,
};

const transitionRoles: Readonly<
  Partial<Record<InternshipStatus, readonly Role[]>>
> = {
  [InternshipStatus.DRAFT]: [Role.STUDENT],
  [InternshipStatus.DEPT_REVIEW]: [Role.DEPT],
  [InternshipStatus.CONTRACT]: [Role.CAREER, Role.EMPLOYER],
  [InternshipStatus.ASSIGNMENT]: [Role.DEPT],
  [InternshipStatus.IN_PROGRESS]: [Role.STUDENT],
  [InternshipStatus.REPORT]: [Role.STUDENT],
  [InternshipStatus.REJECTED]: [Role.STUDENT],
};

const terminalStatuses: readonly InternshipStatus[] = [
  InternshipStatus.COMPLETED,
  InternshipStatus.CANCELLED,
  InternshipStatus.REJECTED,
];
const rejectingRoles: readonly Role[] = [
  Role.DEPT,
  Role.CAREER,
  Role.EMPLOYER,
  Role.ADMIN,
];
const cancellationRoles: readonly Role[] = [
  Role.STUDENT,
  Role.CAREER,
  Role.ADMIN,
];

export function InternshipCase({
  internship,
  role,
}: {
  internship: InternshipDetails;
  role: Role;
}): React.ReactElement {
  const target = nextByStatus[internship.status];
  const canTransition =
    target !== undefined &&
    transitionRoles[internship.status]?.includes(role) === true;
  const canReject =
    rejectingRoles.includes(role) &&
    !terminalStatuses.includes(internship.status);
  const canCancel =
    cancellationRoles.includes(role) &&
    !terminalStatuses.includes(internship.status);

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <Badge>
                  {ru.internship.applicationNumber}
                  {internship.id.replace(/\D/g, "")}
                </Badge>
                <StatusBadge
                  description={
                    ru.statusDescriptions.internship[internship.status]
                  }
                  label={ru.statusLabels.internship[internship.status]}
                  variant={internship.overdue ? "destructive" : "secondary"}
                />
              </div>
              <h1 className="mt-4 text-2xl font-bold">
                {internship.positionTitle}
              </h1>
              <p className="mt-2 text-muted-foreground">
                {internship.studentName} · {internship.employerName}
              </p>
            </div>
            {internship.overdue ? (
              <div className="flex items-center gap-2 rounded-lg bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">
                <AlertTriangle className="h-4 w-4" />
                {ru.internship.overdue}
              </div>
            ) : null}
          </div>
          <div className="mt-8">
            <StatusStepper status={internship.status} />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSignature className="h-5 w-5 text-primary" />
                {ru.internship.documents}
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {internship.documents.map((document) => (
                <div
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  key={document.id}
                >
                  <div>
                    <p className="font-medium">
                      {ru.statusLabels.documentType[document.type]}
                    </p>
                    {document.signatureHash ? (
                      <p className="mt-1 max-w-md truncate text-xs text-muted-foreground">
                        {ru.internship.signature}: {document.signatureHash}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      description={
                        ru.statusDescriptions.document[document.status]
                      }
                      label={ru.statusLabels.document[document.status]}
                      variant={
                        document.status === InternshipDocumentStatus.SIGNED
                          ? "success"
                          : document.status ===
                              InternshipDocumentStatus.REJECTED
                            ? "destructive"
                            : "secondary"
                      }
                    />
                    {document.fileReady ? (
                      <Button asChild size="icon" variant="outline">
                        <a
                          href={`/api/internships/${internship.id}/documents/${document.id}`}
                          target="_blank"
                          aria-label={`${ru.internship.downloadDocument} ${ru.statusLabels.documentType[document.type]}`}
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5 text-primary" />
                {ru.internship.history}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {internship.events.map((event) => (
                <div
                  className="relative border-l-2 border-border pl-5"
                  key={event.id}
                >
                  <span className="absolute -left-[7px] top-0 h-3 w-3 rounded-full bg-primary" />
                  <p className="font-medium">
                    {event.fromStatus
                      ? `${ru.statusLabels.internship[event.fromStatus]} → `
                      : ""}
                    {ru.statusLabels.internship[event.toStatus]}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {event.actor} · {formatLongDateTime(event.at)}
                  </p>
                  {event.comment ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {event.comment}
                    </p>
                  ) : null}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{ru.internship.details}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Info
                icon={CalendarDays}
                label={ru.common.period}
                value={`${formatDate(internship.dateFrom)} — ${formatDate(internship.dateTo)}`}
              />
              <Info
                icon={UserRound}
                label={ru.internship.universitySupervisor}
                value={
                  internship.universitySupervisorName ?? ru.common.notAssigned
                }
              />
              <Info
                icon={UserRound}
                label={ru.internship.employerSupervisor}
                value={
                  internship.employerSupervisorName ?? ru.common.notAssigned
                }
              />
              {internship.slaDueAt ? (
                <Info
                  icon={Clock3}
                  label={ru.internship.sla}
                  value={formatDeadline(internship.slaDueAt)}
                />
              ) : null}
              {role === Role.DEPT &&
              internship.status === InternshipStatus.ASSIGNMENT ? (
                <MutationForm
                  action={assignUniversitySupervisorAction}
                  className="space-y-3 border-t border-border pt-4"
                >
                  <input
                    type="hidden"
                    name="internshipId"
                    value={internship.id}
                  />
                  <Label htmlFor="universitySupervisorName">
                    {ru.internship.universitySupervisor}
                  </Label>
                  <input
                    className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    id="universitySupervisorName"
                    name="supervisorName"
                    defaultValue={internship.universitySupervisorName ?? ""}
                    placeholder={ru.employer.supervisorPlaceholder}
                    required
                  />
                  <Button className="w-full" type="submit">
                    {ru.internship.assignUniversitySupervisor}
                  </Button>
                </MutationForm>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{ru.internship.simpleSignature}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-3 rounded-lg bg-primary/5 p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {ru.internship.signatureHint}
                </p>
              </div>
              {canTransition && target ? (
                <MutationForm action={transitionInternshipAction} className="mt-5">
                  <input
                    type="hidden"
                    name="internshipId"
                    value={internship.id}
                  />
                  <input type="hidden" name="targetStatus" value={target} />
                  <Button className="w-full" type="submit">
                    <CheckCircle2 className="h-4 w-4" />
                    {ru.internship.approve}
                  </Button>
                </MutationForm>
              ) : null}
              {canReject ? (
                <MutationForm
                  action={transitionInternshipAction}
                  className="mt-3 space-y-2"
                >
                  <input
                    type="hidden"
                    name="internshipId"
                    value={internship.id}
                  />
                  <input
                    type="hidden"
                    name="targetStatus"
                    value={InternshipStatus.REJECTED}
                  />
                  <textarea
                    className="min-h-20 w-full rounded-lg border border-input bg-background p-3 text-sm"
                    name="comment"
                    placeholder={ru.internship.rejectionReason}
                    required
                  />
                  <Button className="w-full" variant="outline" type="submit">
                    {ru.internship.reject}
                  </Button>
                </MutationForm>
              ) : null}
              {canCancel ? (
                <MutationForm
                  action={transitionInternshipAction}
                  className="mt-3 space-y-2"
                >
                  <input
                    type="hidden"
                    name="internshipId"
                    value={internship.id}
                  />
                  <input
                    type="hidden"
                    name="targetStatus"
                    value={InternshipStatus.CANCELLED}
                  />
                  <textarea
                    className="min-h-20 w-full rounded-lg border border-input bg-background p-3 text-sm"
                    name="comment"
                    placeholder={ru.internship.cancellationReason}
                    required
                  />
                  <Button className="w-full" variant="ghost" type="submit">
                    {ru.internship.cancel}
                  </Button>
                </MutationForm>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
}): React.ReactElement {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 text-primary" />
      <div>
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}
