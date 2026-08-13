import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { AuthorizationError, type AuthzUser } from "@/lib/authz";
import { getInternshipDetails } from "@/lib/repositories/internship-query-repository";
import { evaluateAndCompleteInternship } from "@/lib/repositories/internship-repository";
import { ru } from "@/locales/ru";

interface Props {
  params: Promise<{ id: string }>;
}
const schema = z.object({
  overallScore: z.number().min(1).max(5),
  comment: z.string().min(10).max(1_000),
  wouldHire: z.boolean(),
});

export async function POST(
  request: Request,
  { params }: Props,
): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user)
    return NextResponse.json({ error: ru.auth.required }, { status: 401 });
  try {
    const body: unknown = await request.json();
    const input = schema.parse(body);
    const { id } = await params;
    const skills = await internshipEvaluationSkills(
      {
        id: session.user.id,
        role: session.user.role,
        studentId: session.user.studentId,
        employerId: session.user.employerId,
        facultyId: session.user.facultyId,
      },
      id,
    );
    const scores = Object.fromEntries(skills.map((skillId) => [skillId, 4]));
    const result = await evaluateAndCompleteInternship(
      {
        id: session.user.id,
        role: session.user.role,
        studentId: session.user.studentId,
        employerId: session.user.employerId,
        facultyId: session.user.facultyId,
      },
      { internshipId: id, scores, ...input },
    );
    return NextResponse.json({ ...result, awardedSkills: skills.length });
  } catch (error: unknown) {
    if (error instanceof AuthorizationError)
      return NextResponse.json({ error: error.message }, { status: 403 });
    if (error instanceof z.ZodError)
      return NextResponse.json({ error: error.message }, { status: 422 });
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : ru.common.unknownError,
      },
      { status: 422 },
    );
  }
}

async function internshipEvaluationSkills(
  user: AuthzUser,
  id: string,
): Promise<string[]> {
  const internship = await getInternshipDetails(user, id);
  return internship.vacancySkills.map((skill) => skill.id);
}
