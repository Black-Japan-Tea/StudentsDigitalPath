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
              PDF
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={`/api/analytics/export/xlsx?${exportParams.toString()}`}>
              <Download className="h-4 w-4" />
              XLSX
            </a>
          </Button>
        </div>
      </div>
      <Card>
        <CardContent className="p-6">
          <form className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_1fr_auto]">
            <input
              className="h-11 rounded-lg border border-input bg-background px-3"
              type="date"
              name="from"
              defaultValue={data.filters.from}
              aria-label={ru.analytics.periodFrom}
            />
            <input
              className="h-11 rounded-lg border border-input bg-background px-3"
              type="date"
              name="to"
              defaultValue={data.filters.to}
              aria-label={ru.analytics.periodTo}
            />
            <select
              className="h-11 rounded-lg border border-input bg-background px-3"
              name="facultyId"
              defaultValue={data.filters.facultyId ?? ""}
            >
              <option value="">{ru.office.allFaculties}</option>
              {data.filterOptions.faculties.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              className="h-11 rounded-lg border border-input bg-background px-3"
              name="employerId"
              defaultValue={data.filters.employerId ?? ""}
            >
              <option value="">{ru.office.allEmployers}</option>
              {data.filterOptions.employers.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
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
                <span title={kpi.formula}>
                  <Info className="h-4 w-4 text-muted-foreground" />
                </span>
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
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{ru.analytics.funnel}</CardTitle>
          </CardHeader>
          <CardContent>
            <FunnelChart data={data.funnel} />
            <div className="grid grid-cols-4 gap-2">
              {data.funnel.map((step) => (
                <div
                  className="rounded-lg bg-secondary/60 p-3 text-center"
                  key={step.label}
                >
                  <p className="text-xl font-bold">{step.value}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {step.conversion.toFixed(1)}%
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{ru.analytics.deficit}</CardTitle>
          </CardHeader>
          <CardContent>
            <DeficitChart data={data.deficits} />
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>{ru.analytics.trend}</CardTitle>
          </CardHeader>
          <CardContent>
            <TrendChart data={data.trend} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{ru.analytics.partners}</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {data.partners.map((partner) => (
              <div
                className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 py-3 text-sm"
                key={partner.employer}
              >
                <span className="font-medium">{partner.employer}</span>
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
