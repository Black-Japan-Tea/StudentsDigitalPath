import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { CandidateCard } from "@/components/employer/candidate-card";
import { CandidateGpaFilter } from "@/components/employer/candidate-gpa-filter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SelectField } from "@/components/ui/select-field";
import {
  candidateFilterOptions,
  listCandidates,
  listEmployerVacancies,
  type CandidateFilters,
} from "@/lib/repositories/employer-repository";
import { requireUser } from "@/lib/session";
import { formatRussianCount } from "@/lib/format/count";
import { ru } from "@/locales/ru";

interface CandidatesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}
export default async function CandidatesPage({
  searchParams,
}: CandidatesPageProps): Promise<React.ReactElement> {
  const params = await searchParams;
  const user = await requireUser();
  const filters = {
    skill: textParam(params.skill),
    minGpa: numberParam(params.minGpa),
    course: numberParam(params.course),
    programId: textParam(params.programId),
    language: textParam(params.language),
    discipline: textParam(params.discipline),
    vacancyId: textParam(params.vacancyId),
    sort: params.sort === "gpa" ? ("gpa" as const) : ("score" as const),
  };
  const requestedPage = positiveIntegerParam(params.page);
  const [candidates, vacancies, options] = await Promise.all([
    listCandidates(user, filters, requestedPage),
    listEmployerVacancies(user),
    candidateFilterOptions(user),
  ]);
  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <h1 className="page-heading">{ru.nav.candidates}</h1>
          <p className="page-subtitle">{ru.employer.candidatesSubtitle}</p>
        </div>
        <Badge className="w-fit px-4 py-2">
          {formatRussianCount(candidates.total, ru.employer.candidatesForms)}
        </Badge>
      </div>
      <div className="grid gap-6 xl:grid-cols-[300px_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-primary" />
              {ru.common.filters}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4">
              <CandidateSelect
                label={ru.employer.vacancyForScore}
                name="vacancyId"
                value={filters.vacancyId ?? ""}
                options={vacancies.map((item) => ({
                  value: item.id,
                  label: item.title,
                }))}
                allowAll
              />
              <CandidateSelect
                label={ru.employer.skill}
                name="skill"
                value={filters.skill ?? ""}
                options={options.skills.map((item) => ({
                  value: item,
                  label: item,
                }))}
                allowAll
              />
              <CandidateGpaFilter
                initialValue={filters.minGpa}
                key={filters.minGpa ?? "default"}
              />
              <CandidateSelect
                label={ru.profile.course}
                name="course"
                value={filters.course?.toString() ?? ""}
                options={[1, 2, 3, 4].map((item) => ({
                  value: item.toString(),
                  label: `${item} ${ru.common.courseSuffix}`,
                }))}
                allowAll
              />
              <CandidateSelect
                label={ru.common.program}
                name="programId"
                value={filters.programId ?? ""}
                options={options.programs.map((item) => ({
                  value: item.id,
                  label: `${item.code} · ${item.title}`,
                }))}
                allowAll
              />
              <CandidateSelect
                label={ru.employer.language}
                name="language"
                value={filters.language ?? ""}
                options={options.languages.map((item) => ({
                  value: item,
                  label: item,
                }))}
                allowAll
              />
              <CandidateSelect
                label={ru.employer.completedDiscipline}
                name="discipline"
                value={filters.discipline ?? ""}
                options={options.disciplines.map((item) => ({
                  value: item,
                  label: item,
                }))}
                allowAll
              />
              <CandidateSelect
                label={ru.employer.sorting}
                name="sort"
                value={filters.sort}
                options={[
                  { value: "score", label: ru.employer.sortByScore },
                  { value: "gpa", label: ru.employer.sortByGpa },
                ]}
              />
              <Button className="w-full" type="submit">
                <Search className="h-4 w-4" />
                {ru.common.apply}
              </Button>
            </form>
          </CardContent>
        </Card>
        <div className="space-y-4">
          <section className="space-y-4">
            {candidates.items.map((candidate) => (
              <CandidateCard candidate={candidate} key={candidate.id} />
            ))}
            {candidates.total === 0 ? (
              <Card>
                <CardContent className="p-10 text-center text-muted-foreground">
                  {ru.employer.noVisibleCandidates}
                </CardContent>
              </Card>
            ) : null}
          </section>
          {candidates.totalPages > 1 ? (
            <nav
              aria-label={ru.employer.candidatePagination}
              className="flex items-center justify-between gap-4"
            >
              <Button
                asChild={candidates.page > 1}
                disabled={candidates.page <= 1}
                variant="outline"
              >
                {candidates.page > 1 ? (
                  <Link href={candidatePageHref(filters, candidates.page - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                    {ru.employer.previousPage}
                  </Link>
                ) : (
                  <span>
                    <ChevronLeft className="h-4 w-4" />
                    {ru.employer.previousPage}
                  </span>
                )}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                {ru.employer.page} {candidates.page} {ru.employer.pageOf}{" "}
                {candidates.totalPages}
              </p>
              <Button
                asChild={candidates.page < candidates.totalPages}
                disabled={candidates.page >= candidates.totalPages}
                variant="outline"
              >
                {candidates.page < candidates.totalPages ? (
                  <Link href={candidatePageHref(filters, candidates.page + 1)}>
                    {ru.employer.nextPage}
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <span>
                    {ru.employer.nextPage}
                    <ChevronRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function textParam(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function numberParam(value: string | string[] | undefined): number | undefined {
  if (typeof value !== "string" || value.length === 0) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function positiveIntegerParam(value: string | string[] | undefined): number {
  if (typeof value !== "string") return 1;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function candidatePageHref(filters: CandidateFilters, page: number): string {
  const params = new URLSearchParams();
  if (filters.vacancyId) params.set("vacancyId", filters.vacancyId);
  if (filters.skill) params.set("skill", filters.skill);
  if (filters.minGpa !== undefined) {
    params.set("minGpa", filters.minGpa.toString());
  }
  if (filters.course !== undefined) {
    params.set("course", filters.course.toString());
  }
  if (filters.programId) params.set("programId", filters.programId);
  if (filters.language) params.set("language", filters.language);
  if (filters.discipline) params.set("discipline", filters.discipline);
  if (filters.sort) params.set("sort", filters.sort);
  params.set("page", page.toString());
  return `/employer/candidates?${params.toString()}`;
}

function CandidateSelect({
  label,
  name,
  value,
  options,
  allowAll = false,
}: {
  label: string;
  name: string;
  value: string;
  options: readonly { value: string; label: string }[];
  allowAll?: boolean;
}): React.ReactElement {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium" htmlFor={name}>
        {label}
      </label>
      <SelectField
        ariaLabel={label}
        id={name}
        name={name}
        defaultValue={value}
        options={[
          ...(allowAll ? [{ value: "", label: ru.common.noLimit }] : []),
          ...options,
        ]}
      />
    </div>
  );
}
