import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { createXlsxBuffer } from "@/lib/exports/xlsx";
import { getAnalytics } from "@/lib/repositories/analytics-repository";
import { analyticsFiltersFromUrl } from "@/lib/validation/analytics-filters";
import { ru } from "@/locales/ru";

export async function GET(request: Request): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user)
    return NextResponse.json({ error: ru.auth.required }, { status: 401 });
  const data = await getAnalytics(
    {
      id: session.user.id,
      role: session.user.role,
      studentId: session.user.studentId,
      employerId: session.user.employerId,
      facultyId: session.user.facultyId,
    },
    analyticsFiltersFromUrl(request.url),
  );
  const rows: Record<string, string | number>[] = [
    {
      [ru.exports.metric]: ru.exports.employedPercent,
      [ru.exports.value]: data.kpis.employedPercent,
    },
    {
      [ru.exports.metric]: ru.exports.closingDays,
      [ru.exports.value]: data.kpis.closingDays,
    },
    {
      [ru.exports.metric]: ru.exports.laborSavedPercent,
      [ru.exports.value]: data.kpis.laborSavedPercent,
    },
    {
      [ru.exports.metric]: ru.exports.completedProfiles,
      [ru.exports.value]: data.kpis.completedProfiles,
    },
    {
      [ru.exports.metric]: ru.analytics.overdueSla,
      [ru.exports.value]: data.kpis.overdueSla,
    },
    ...data.funnel.map((item) => ({
      [ru.exports.metric]: `${ru.exports.funnelPrefix}: ${item.label}`,
      [ru.exports.value]: item.value,
    })),
  ];
  const buffer = createXlsxBuffer(ru.exports.analyticsSheet, rows);
  return new NextResponse(new Blob([Buffer.from(buffer)]), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=analytics.xlsx",
      "Cache-Control": "private, no-store",
    },
  });
}
