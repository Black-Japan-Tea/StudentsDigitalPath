import Link from "next/link";
import { Eye, FilePenLine, Plus, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { listEmployerVacancies } from "@/lib/repositories/employer-repository";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { formatRussianCount } from "@/lib/format/count";
import { ru } from "@/locales/ru";

export default async function EmployerVacanciesPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const vacancies = await listEmployerVacancies(user);
  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="page-heading">{ru.nav.employerVacancies}</h1>
          <p className="page-subtitle">{ru.employer.vacanciesSubtitle}</p>
        </div>
        <Button asChild>
          <Link href="/employer/vacancies/new">
            <Plus className="h-4 w-4" />
            {ru.employer.newVacancy}
          </Link>
        </Button>
      </div>
      <div className="space-y-4">
        {vacancies.map((vacancy) => (
          <Card key={vacancy.id}>
            <CardContent className="flex flex-col justify-between gap-5 p-6 lg:flex-row lg:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-lg font-bold">{vacancy.title}</h2>
                  <StatusBadge
                    description={ru.statusDescriptions.vacancy[vacancy.status]}
                    label={ru.statusLabels.vacancy[vacancy.status]}
                    variant={
                      vacancy.status === "PUBLISHED"
                        ? "success"
                        : vacancy.status === "MODERATION"
                          ? "warning"
                          : "secondary"
                    }
                  />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {vacancy.publishedAt
                    ? `${ru.employer.publishedAt} ${formatDate(vacancy.publishedAt)}`
                    : ru.employer.notPublished}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-2 text-sm">
                  <Eye className="h-4 w-4 text-primary" />
                  {formatRussianCount(vacancy.views, ru.employer.viewsForms)}
                </span>
                <span className="flex items-center gap-2 text-sm">
                  <UsersRound className="h-4 w-4 text-primary" />
                  {formatRussianCount(
                    vacancy.applications,
                    ru.employer.applicationsForms,
                  )}
                </span>
                <Button asChild size="icon" variant="outline">
                  <Link
                    aria-label={`${ru.common.open}: ${vacancy.title}`}
                    href={`/employer/vacancies/${vacancy.id}`}
                  >
                    <FilePenLine className="h-4 w-4" />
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
