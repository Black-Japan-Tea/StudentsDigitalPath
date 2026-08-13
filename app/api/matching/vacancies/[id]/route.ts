import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getVacancyForStudent } from "@/lib/repositories/vacancy-repository";
import { ru } from "@/locales/ru";
interface Props {
  params: Promise<{ id: string }>;
}
export async function GET(
  _request: Request,
  { params }: Props,
): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user)
    return NextResponse.json({ error: ru.auth.required }, { status: 401 });
  const { id } = await params;
  try {
    const vacancy = await getVacancyForStudent(
      {
        id: session.user.id,
        role: session.user.role,
        studentId: session.user.studentId,
        employerId: session.user.employerId,
        facultyId: session.user.facultyId,
      },
      id,
    );
    return NextResponse.json(vacancy.match);
  } catch (error: unknown) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : ru.common.unknownError,
      },
      { status: 404 },
    );
  }
}
