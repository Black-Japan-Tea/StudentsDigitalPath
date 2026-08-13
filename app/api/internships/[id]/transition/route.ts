import { InternshipStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { AuthorizationError } from "@/lib/authz";
import { transitionInternship } from "@/lib/repositories/internship-repository";
import { InternshipTransitionError } from "@/lib/workflow/internship";
import { ru } from "@/locales/ru";
interface Props {
  params: Promise<{ id: string }>;
}
const schema = z.object({
  targetStatus: z.nativeEnum(InternshipStatus),
  comment: z.string().max(1_000).optional(),
});
export async function POST(
  request: Request,
  { params }: Props,
): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user)
    return NextResponse.json({ error: ru.auth.required }, { status: 401 });
  const { id } = await params;
  try {
    const body: unknown = await request.json();
    const input = schema.parse(body);
    const result = await transitionInternship(
      {
        id: session.user.id,
        role: session.user.role,
        studentId: session.user.studentId,
        employerId: session.user.employerId,
        facultyId: session.user.facultyId,
      },
      { internshipId: id, ...input },
    );
    return NextResponse.json(result);
  } catch (error: unknown) {
    if (error instanceof AuthorizationError)
      return NextResponse.json({ error: error.message }, { status: 403 });
    if (
      error instanceof InternshipTransitionError ||
      error instanceof z.ZodError
    )
      return NextResponse.json({ error: error.message }, { status: 422 });
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : ru.common.unknownError,
      },
      { status: 500 },
    );
  }
}
