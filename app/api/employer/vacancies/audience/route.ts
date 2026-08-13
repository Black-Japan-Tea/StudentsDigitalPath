import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { AuthorizationError } from "@/lib/authz";
import { candidateAudienceCount } from "@/lib/repositories/employer-vacancy-repository";
import { vacancyAudienceSchema } from "@/lib/validation/vacancy";
import { ru } from "@/locales/ru";
import { z } from "zod";

export async function POST(request: Request): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: ru.auth.required }, { status: 401 });
  }
  try {
    const body: unknown = await request.json();
    const input = vacancyAudienceSchema.parse(body);
    const count = await candidateAudienceCount(
      {
        id: session.user.id,
        role: session.user.role,
        studentId: session.user.studentId,
        employerId: session.user.employerId,
        facultyId: session.user.facultyId,
      },
      input,
    );
    return NextResponse.json({ count });
  } catch (error: unknown) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : ru.common.unknownError,
      },
      { status: 500 },
    );
  }
}
