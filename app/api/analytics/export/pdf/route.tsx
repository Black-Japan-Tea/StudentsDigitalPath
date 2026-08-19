import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { analyticsPdf } from "@/lib/exports/analytics-pdf";
import { timestampedPdfFilename } from "@/lib/exports/filename";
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
  const buffer = await analyticsPdf(data);
  const filename = timestampedPdfFilename("analytics");
  return new NextResponse(new Blob([Buffer.from(buffer)]), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
