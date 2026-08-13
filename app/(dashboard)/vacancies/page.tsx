import { VacancyType, WorkFormat } from "@prisma/client";
import {
  BriefcaseBusiness,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { VacancyCard } from "@/components/vacancies/vacancy-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  listVacanciesForStudent,
  vacancyFilterOptions,
} from "@/lib/repositories/vacancy-repository";
import { requireUser } from "@/lib/session";
import { ru } from "@/locales/ru";

interface VacanciesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function VacanciesPage({
  searchParams,
}: VacanciesPageProps): Promise<React.ReactElement> {
  const params = await searchParams;
  const user = await requireUser();
  const type =
    typeof params.type === "string" &&
    Object.values(VacancyType).includes(params.type as VacancyType)
      ? (params.type as VacancyType)
      : undefined;
  const workFormat =
    typeof params.workFormat === "string" &&
    Object.values(WorkFormat).includes(params.workFormat as WorkFormat)
      ? (params.workFormat as WorkFormat)
      : undefined;
  const filters = {
    type,
    city: typeof params.city === "string" ? params.city : undefined,
    workFormat,
    salaryFromRub:
      typeof params.salaryFromRub === "string" && params.salaryFromRub
        ? Number(params.salaryFromRub)
        : undefined,
    employerId:
      typeof params.employerId === "string" && params.employerId
        ? params.employerId
        : undefined,
    partnersOnly: params.partners === "1",
    recommendedOnly: params.recommended !== "0",
  };
  const [vacancies, options] = await Promise.all([
    listVacanciesForStudent(user, filters),
    vacancyFilterOptions(user),
  ]);
  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <h1 className="page-heading">{ru.vacancies.title}</h1>
          <p className="page-subtitle">{ru.vacancies.subtitle}</p>
        </div>
        <Badge variant="success" className="w-fit gap-2 px-4 py-2">
          <Sparkles className="h-4 w-4" />
          {vacancies.length} {ru.vacancies.selectedOffersSuffix}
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
            <form className="space-y-5">
              <FilterSelect
                label={ru.vacancies.type}
                name="type"
                value={type ?? ""}
                options={Object.values(VacancyType).map((item) => ({
                  value: item,
                  label: ru.statusLabels.vacancyType[item],
                }))}
              />
              <FilterSelect
                label={ru.common.city}
                name="city"
                value={filters.city ?? ""}
                options={options.cities.map((item) => ({
                  value: item,
                  label: item,
                }))}
              />
              <FilterSelect
                label={ru.common.format}
                name="workFormat"
                value={workFormat ?? ""}
                options={Object.values(WorkFormat).map((item) => ({
                  value: item,
                  label: ru.statusLabels.workFormat[item],
                }))}
              />
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="salaryFromRub">
                  {ru.vacancies.salaryFrom}
                </label>
                <Input
                  id="salaryFromRub"
                  name="salaryFromRub"
                  type="number"
                  min="0"
                  step="10000"
                  defaultValue={
                    typeof params.salaryFromRub === "string"
                      ? params.salaryFromRub
                      : ""
                  }
                />
              </div>
              <FilterSelect
                label={ru.vacancies.employer}
                name="employerId"
                value={filters.employerId ?? ""}
                options={options.employers.map((item) => ({
                  value: item.id,
                  label: item.name,
                }))}
              />
              <label className="flex items-center gap-3 rounded-lg bg-secondary/60 p-3 text-sm">
                <input
                  className="h-4 w-4 accent-primary"
                  name="partners"
                  type="checkbox"
                  value="1"
                  defaultChecked={params.partners === "1"}
                />
                {ru.vacancies.onlyPartners}
              </label>
              <label className="flex items-center gap-3 rounded-lg bg-secondary/60 p-3 text-sm">
                <input type="hidden" name="recommended" value="0" />
                <input
                  className="h-4 w-4 accent-primary"
                  name="recommended"
                  type="checkbox"
                  value="1"
                  defaultChecked={params.recommended !== "0"}
                />
                {ru.vacancies.recommended}
              </label>
              <Button className="w-full" type="submit">
                <Search className="h-4 w-4" />
                {ru.common.apply}
              </Button>
            </form>
          </CardContent>
        </Card>
        <section>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">
                {params.recommended === "0"
                  ? ru.vacancies.all
                  : ru.vacancies.recommended}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {ru.vacancies.sortByMatch}
              </p>
            </div>
            <BriefcaseBusiness className="h-6 w-6 text-primary" />
          </div>
          <div className="space-y-4">
            {vacancies.map((vacancy) => (
              <VacancyCard key={vacancy.id} vacancy={vacancy} />
            ))}
            {vacancies.length === 0 ? (
              <Card>
                <CardContent className="p-10 text-center text-muted-foreground">
                  {ru.vacancies.empty}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value: string;
  options: readonly { value: string; label: string }[];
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
        <option value="">{ru.common.all}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
