import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { AuthzUser } from "@/lib/authz";

export async function requireUser(): Promise<AuthzUser> {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  return {
    id: session.user.id,
    role: session.user.role,
    studentId: session.user.studentId,
    employerId: session.user.employerId,
    facultyId: session.user.facultyId,
  };
}
