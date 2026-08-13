import { Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { CandidateCard } from "@/components/employer/candidate-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  candidateFilterOptions,
  listCandidates,
  listEmployerVacancies,
} from "@/lib/repositories/employer-repository";
import { requireUser } from "@/lib/session";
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
  const [candidates, vacancies, options] = await Promise.all([
    listCandidates(user, filters),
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
        <Badge variant="success" className="w-fit gap-2 px-4 py-2">
          <Sparkles className="h-4 w-4" />
          {candidates.length} {ru.employer.candidatesSuffix}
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
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="minGpa">
                  {ru.employer.gpaFrom}
                </label>
                <Input
                  id="minGpa"
                  name="minGpa"
                  type="range"
                  step="0.1"
                  min="2"
                  max="5"
                  defaultValue={filters.minGpa ?? 2}
                />
                <p className="text-xs text-muted-foreground">
                  {ru.employer.currentValue}:{" "}
                  {filters.minGpa?.toFixed(1) ??
                    ru.common.noLimit.toLowerCase()}
                </p>
              </div>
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
        <section className="space-y-4">
          {candidates.map((candidate) => (
            <CandidateCard candidate={candidate} key={candidate.id} />
          ))}
          {candidates.length === 0 ? (
            <Card>
              <CardContent className="p-10 text-center text-muted-foreground">
                {ru.employer.noVisibleCandidates}
              </CardContent>
            </Card>
          ) : null}
        </section>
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
      <select
        className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
        id={name}
        name={name}
        defaultValue={value}
      >
        {allowAll ? <option value="">{ru.common.noLimit}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
