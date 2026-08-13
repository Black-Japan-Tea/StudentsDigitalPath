import type { AnalyticsFilters } from "@/lib/repositories/analytics-repository";
import { moscowCalendarDate } from "@/lib/utils";

export function analyticsFiltersFromUrl(url: string): AnalyticsFilters {
  const params = new URL(url).searchParams;
  return {
    from: parseDate(params.get("from")),
    to: parseDate(params.get("to"), true),
    facultyId: params.get("facultyId") || undefined,
    employerId: params.get("employerId") || undefined,
  };
}
function parseDate(raw: string | null, endOfDay = false): Date | undefined {
  return raw ? moscowCalendarDate(raw, endOfDay) : undefined;
}
