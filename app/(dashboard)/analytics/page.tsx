import {
  BarChart3,
  BriefcaseBusiness,
  Clock3,
  Download,
  Filter,
  Info,
  TimerReset,
  UserCheck,
} from "lucide-react";
import {
  DeficitChart,
  FunnelChart,
  TrendChart,
} from "@/components/analytics/analytics-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { SelectField } from "@/components/ui/select-field";
import {
  Tooltip as UiTooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getAnalytics } from "@/lib/repositories/analytics-repository";
import { requireUser } from "@/lib/session";
import { formatRub } from "@/lib/utils";
import { analyticsFiltersFromUrl } from "@/lib/validation/analytics-filters";
import { ru } from "@/locales/ru";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AnalyticsPage({
  searchParams,
}: Props): Promise<React.ReactElement> {
  const user = await requireUser();
  const rawParams = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(rawParams))
    if (typeof value === "string") params.set(key, value);
  const data = await getAnalytics(
    user,
    analyticsFiltersFromUrl(`http://local/?${params.toString()}`),
  );
  const exportParams = new URLSearchParams({
    from: data.filters.from,
    to: data.filters.to,
  });
  if (data.filters.facultyId)
    exportParams.set("facultyId", data.filters.facultyId);
  if (data.filters.employerId)
    exportParams.set("employerId", data.filters.employerId);
  const kpis = [
    {
      label: ru.analytics.employed,
      value:
        typeof data.kpis.employedPercent === "number"
          ? `${data.kpis.employedPercent.toFixed(1)}%`
          : data.kpis.employedPercent,
      target: ru.analytics.employedTarget,
      icon: UserCheck,
      formula: data.formulas.employed,
    },
    {
      label: ru.analytics.closingTime,
      value:
        typeof data.kpis.closingDays === "number"
          ? `${data.kpis.closingDays.toFixed(1)} ${ru.analytics.closingDaysSuffix}`
          : data.kpis.closingDays,
      target: ru.analytics.closingTarget,
      icon: Clock3,
      formula: data.formulas.closing,
    },
    {
      label: ru.analytics.laborSaved,
      value:
        typeof data.kpis.laborSavedPercent === "number"
          ? `${data.kpis.laborSavedPercent.toFixed(1)}%`
          : data.kpis.laborSavedPercent,
      target: ru.analytics.laborTarget,
      icon: TimerReset,
      formula: data.formulas.labor,
    },
    {
      label: ru.analytics.profiles,
      value: `${data.kpis.completedProfiles} ${ru.analytics.profilesOf} ${data.kpis.totalStudents}`,
      target: ru.analytics.profilesTarget,
      icon: BarChart3,
      formula: data.formulas.profiles,
    },
  ];
  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <h1 className="page-heading">{ru.analytics.title}</h1>
          <p className="page-subtitle">{ru.analytics.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <a href={`/api/analytics/export/pdf?${exportParams.toString()}`}>
              <Download className="h-4 w-4" />
              {ru.common.exportPdf}
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={`/api/analytics/export/xlsx?${exportParams.toString()}`}>
              <Download className="h-4 w-4" />
              {ru.common.exportXlsx}
            </a>
          </Button>
        </div>
      </div>
      <Card>
        <CardContent className="p-6">
          <form className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_1fr_auto]">
            <DatePicker
              ariaLabel={ru.analytics.periodFrom}
              name="from"
              defaultValue={data.filters.from}
            />
            <DatePicker
              ariaLabel={ru.analytics.periodTo}
              name="to"
              defaultValue={data.filters.to}
            />
            <SelectField
              ariaLabel={ru.common.faculty}
              name="facultyId"
              defaultValue={data.filters.facultyId ?? ""}
              options={[
                { value: "", label: ru.office.allFaculties },
                ...data.filterOptions.faculties.map((item) => ({
                  value: item.id,
                  label: item.name,
                })),
              ]}
            />
            <SelectField
              ariaLabel={ru.common.employer}
              name="employerId"
              defaultValue={data.filters.employerId ?? ""}
              options={[
                { value: "", label: ru.office.allEmployers },
                ...data.filterOptions.employers.map((item) => ({
                  value: item.id,
                  label: item.name,
                })),
              ]}
            />
            <Button type="submit">
              <Filter className="h-4 w-4" />
              {ru.common.apply}
            </Button>
          </form>
        </CardContent>
      </Card>
      {data.suppressed ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            {ru.analytics.suppressedSlice}
          </CardContent>
        </Card>
      ) : null}
      <div className="data-grid">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <span className="rounded-xl bg-primary/10 p-3 text-primary">
                  <kpi.icon className="h-5 w-5" />
                </span>
                <UiTooltip>
                  <TooltipTrigger asChild>
                    <button
                      aria-label={`${ru.analytics.formula}: ${kpi.label}`}
                      className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      type="button"
                    >
                      <Info className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{kpi.formula}</TooltipContent>
                </UiTooltip>
              </div>
              <p className="mt-5 text-3xl font-bold">{kpi.value}</p>
              <p className="mt-2 text-sm font-medium">{kpi.label}</p>
              <p className="mt-2 text-xs text-muted-foreground">{kpi.target}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      {!data.suppressed ? (
        <>
          <div className="grid gap-6 xl:grid-cols-2 xl:grid-rows-[auto_16rem]">
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>{ru.analytics.funnel}</CardTitle>
              </CardHeader>
              <CardContent>
                <FunnelChart data={data.funnel} />
                <dl
                  aria-label={ru.analytics.funnelSummary}
                  className="grid grid-cols-2 gap-2 lg:grid-cols-4"
                  role="group"
                >
                  {data.funnel.map((step) => (
                    <div
                      className="rounded-lg bg-secondary/60 p-3 text-center"
                      key={step.label}
                    >
                      <dt className="truncate text-xs font-semibold text-muted-foreground">
                        {step.label}
                      </dt>
                      <dd className="mt-1 text-xl font-bold">{step.value}</dd>
                      <dd className="mt-1 text-xs text-muted-foreground">
                        {ru.analytics.conversion}: {step.conversion.toFixed(1)}%
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
            <Card className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:self-start">
              <CardHeader className="space-y-3">
                <CardTitle>{ru.analytics.deficit}</CardTitle>
                <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                  {ru.analytics.deficitHint}
                </p>
                <div
                  aria-label={ru.analytics.deficitScale}
                  className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground"
                >
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 rounded-full bg-success"
                    />
                    {ru.analytics.deficitLow}
                  </span>
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 rounded-full bg-warning"
                    />
                    {ru.analytics.deficitMedium}
                  </span>
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 rounded-full bg-destructive"
                    />
                    {ru.analytics.deficitHigh}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <DeficitChart data={data.deficits} />
              </CardContent>
            </Card>
            <Card className="flex min-w-0 flex-col xl:col-start-1 xl:row-start-2 xl:h-full xl:overflow-hidden">
              <CardHeader className="shrink-0">
                <CardTitle>{ru.analytics.partners}</CardTitle>
              </CardHeader>
              <CardContent
                aria-label={ru.analytics.partners}
                className="min-h-0 flex-1 divide-y divide-border overflow-auto xl:[scrollbar-gutter:stable]"
                tabIndex={0}
              >
                {data.partners.map((partner) => (
                  <div
                    className="grid min-w-[24rem] grid-cols-[1fr_auto_auto_auto] items-center gap-3 py-3 text-sm"
                    key={partner.employer}
                  >
                    <span className="min-w-0 truncate font-medium">
                      {partner.employer}
                    </span>
                    <Badge variant="secondary">
                      {partner.vacancies} {ru.analytics.vacanciesShort}
                    </Badge>
                    <span>
                      {partner.applications} {ru.analytics.applicationsShort}
                    </span>
                    <span>
                      {partner.internships} {ru.analytics.internshipsShort}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>{ru.analytics.trend}</CardTitle>
            </CardHeader>
            <CardContent>
              <TrendChart data={data.trend} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <span className="rounded-xl bg-success/10 p-3 text-success">
                  <BriefcaseBusiness className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm text-muted-foreground">
                    {ru.analytics.paperSavings}
                  </p>
                  <p className="text-2xl font-bold">
                    {formatRub(data.paperSavings)}
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                {ru.analytics.paperSavingsFormula}
              </p>
              <Badge
                variant={
                  typeof data.kpis.overdueSla === "number" &&
                  data.kpis.overdueSla > 0
                    ? "warning"
                    : "secondary"
                }
              >
                {ru.analytics.overdueSla}: {data.kpis.overdueSla}
              </Badge>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
