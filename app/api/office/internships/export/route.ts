import { InternshipStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { createXlsxBuffer } from "@/lib/exports/xlsx";
import { listInternships } from "@/lib/repositories/internship-query-repository";
import { ru } from "@/locales/ru";

export async function GET(request: Request): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user)
    return NextResponse.json({ error: ru.auth.required }, { status: 401 });
  const searchParams = new URL(request.url).searchParams;
  const statusRaw = searchParams.get("status");
  const status = Object.values(InternshipStatus).find(
    (item) => item === statusRaw,
  );
  const user = {
    id: session.user.id,
    role: session.user.role,
    studentId: session.user.studentId,
    employerId: session.user.employerId,
    facultyId: session.user.facultyId,
  };
  const items = await listInternships(user, {
    status,
    facultyId: searchParams.get("facultyId") ?? undefined,
    employerId: searchParams.get("employerId") ?? undefined,
  });
  const buffer = createXlsxBuffer(
    ru.exports.internshipsSheet,
    items.map((item) => ({
      [ru.common.student]: item.studentName,
      [ru.common.employer]: item.employerName,
      [ru.common.faculty]: item.facultyName,
      [ru.exports.position]: item.positionTitle,
      [ru.common.status]: item.status,
      [ru.exports.start]: item.dateFrom.toISOString().slice(0, 10),
      [ru.exports.end]: item.dateTo.toISOString().slice(0, 10),
      SLA: item.slaDueAt?.toISOString() ?? "",
      [ru.exports.overdue]: item.overdue ? ru.common.yes : ru.common.no,
    })),
  );
  return new NextResponse(new Blob([Buffer.from(buffer)]), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=internships.xlsx",
      "Cache-Control": "private, no-store",
    },
  });
}
