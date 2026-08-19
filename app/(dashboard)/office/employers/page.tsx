import { EmployerStatus, VacancyStatus } from "@prisma/client";
import { Archive, CheckCircle2, ShieldBan } from "lucide-react";
import {
  moderateEmployerAction,
  moderateVacancyAction,
} from "@/app/(dashboard)/office/actions";
import { Button } from "@/components/ui/button";
import { MutationForm } from "@/components/forms/mutation-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  officeEmployers,
  officeVacanciesForModeration,
} from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
import { formatRussianCount } from "@/lib/format/count";
import { organizationInitial } from "@/lib/format/initials";
import { ru } from "@/locales/ru";

export default async function OfficeEmployersPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const [employers, vacancies] = await Promise.all([
    officeEmployers(user),
    officeVacanciesForModeration(user),
  ]);
  return (
    <div className="page-shell space-y-6">
      <div>
        <h1 className="page-heading">{ru.office.employersTitle}</h1>
        <p className="page-subtitle">{ru.office.employersSubtitle}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {employers.map((employer) => (
          <Card key={employer.id}>
            <CardContent className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-lg font-bold text-primary">
                    {organizationInitial(employer.name)}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-bold">{employer.name}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {ru.office.inn} {employer.inn}
                    </p>
                  </div>
                </div>
                <StatusBadge
                  description={
                    ru.statusDescriptions.employer[employer.status]
                  }
                  label={ru.statusLabels.employer[employer.status]}
                  variant={
                    employer.status === EmployerStatus.ACTIVE
                      ? "success"
                      : employer.status === EmployerStatus.BLOCKED
                        ? "destructive"
                        : "warning"
                  }
                />
              </div>
              <p className="mt-4 text-sm">
                {formatRussianCount(
                  employer.vacancies,
                  ru.office.vacanciesForms,
                )}
              </p>
              <div className="mt-5 flex gap-2">
                <MutationForm action={moderateEmployerAction}>
                  <input type="hidden" name="id" value={employer.id} />
                  <input
                    type="hidden"
                    name="status"
                    value={EmployerStatus.ACTIVE}
                  />
                  <Button
                    disabled={employer.status === EmployerStatus.ACTIVE}
                    size="sm"
                    type="submit"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {ru.office.activate}
                  </Button>
                </MutationForm>
                <MutationForm action={moderateEmployerAction}>
                  <input type="hidden" name="id" value={employer.id} />
                  <input
                    type="hidden"
                    name="status"
                    value={EmployerStatus.BLOCKED}
                  />
                  <Button size="sm" variant="outline" type="submit">
                    <ShieldBan className="h-4 w-4" />
                    {ru.office.block}
                  </Button>
                </MutationForm>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{ru.office.vacancyModeration}</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {vacancies.map((vacancy) => (
            <div
              className="flex flex-col justify-between gap-4 py-4 md:flex-row md:items-center"
              key={vacancy.id}
            >
              <div>
                <p className="font-semibold">{vacancy.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {vacancy.employer}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge
                  description={ru.statusDescriptions.vacancy[vacancy.status]}
                  label={ru.statusLabels.vacancy[vacancy.status]}
                  variant={
                    vacancy.status === VacancyStatus.PUBLISHED
                      ? "success"
                      : vacancy.status === VacancyStatus.MODERATION
                        ? "warning"
                        : "secondary"
                  }
                />
                <MutationForm action={moderateVacancyAction}>
                  <input type="hidden" name="id" value={vacancy.id} />
                  <input
                    type="hidden"
                    name="status"
                    value={VacancyStatus.PUBLISHED}
                  />
                  <Button size="sm" type="submit">
                    <CheckCircle2 className="h-4 w-4" />
                    {ru.office.publish}
                  </Button>
                </MutationForm>
                <MutationForm action={moderateVacancyAction}>
                  <input type="hidden" name="id" value={vacancy.id} />
                  <input
                    type="hidden"
                    name="status"
                    value={VacancyStatus.ARCHIVED}
                  />
                  <Button
                    size="icon"
                    variant="outline"
                    type="submit"
                    aria-label={ru.office.archiveVacancy}
                  >
                    <Archive className="h-4 w-4" />
                  </Button>
                </MutationForm>
              </div>
            </div>
          ))}
          {vacancies.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {ru.office.noVacanciesForModeration}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
