import { EmployerStatus, VacancyStatus } from "@prisma/client";
import { Archive, CheckCircle2, ShieldBan } from "lucide-react";
import {
  moderateEmployerAction,
  moderateVacancyAction,
} from "@/app/(dashboard)/office/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  officeEmployers,
  officeVacanciesForModeration,
} from "@/lib/repositories/office-repository";
import { requireUser } from "@/lib/session";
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
                <div>
                  <h2 className="font-bold">{employer.name}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {ru.office.inn} {employer.inn}
                  </p>
                </div>
                <Badge
                  variant={
                    employer.status === EmployerStatus.ACTIVE
                      ? "success"
                      : employer.status === EmployerStatus.BLOCKED
                        ? "destructive"
                        : "warning"
                  }
                >
                  {ru.statusLabels.employer[employer.status]}
                </Badge>
              </div>
              <p className="mt-4 text-sm">
                {employer.vacancies} {ru.office.vacanciesSuffix}
              </p>
              <div className="mt-5 flex gap-2">
                <form action={moderateEmployerAction}>
                  <input type="hidden" name="id" value={employer.id} />
                  <input
                    type="hidden"
                    name="status"
                    value={EmployerStatus.ACTIVE}
                  />
                  <Button size="sm" type="submit">
                    <CheckCircle2 className="h-4 w-4" />
                    {ru.office.activate}
                  </Button>
                </form>
                <form action={moderateEmployerAction}>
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
                </form>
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
                <Badge
                  variant={
                    vacancy.status === VacancyStatus.PUBLISHED
                      ? "success"
                      : vacancy.status === VacancyStatus.MODERATION
                        ? "warning"
                        : "secondary"
                  }
                >
                  {ru.statusLabels.vacancy[vacancy.status]}
                </Badge>
                <form action={moderateVacancyAction}>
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
                </form>
                <form action={moderateVacancyAction}>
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
                </form>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
