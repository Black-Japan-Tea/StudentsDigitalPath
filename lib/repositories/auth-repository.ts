import { Role } from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

export interface CredentialsUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: Role;
  studentId: string | null;
  employerId: string | null;
  facultyId: string | null;
}

const authenticationActor: AuthzUser = {
  id: "SYSTEM_AUTHENTICATION",
  role: Role.ADMIN,
};

function assertAuthenticationAccess(): void {
  assertCan(authenticationActor, Action.INTERNAL_MAINTENANCE, {
    type: ResourceType.SYSTEM,
  });
}

export async function findCredentialsUserByEmail(
  email: string,
): Promise<CredentialsUserRecord | null> {
  assertAuthenticationAccess();
  const user = await prisma.user.findFirst({
    where: { email, isActive: true, deletedAt: null },
    include: {
      student: { select: { id: true } },
      employerUser: { select: { employerId: true } },
      staffProfile: { select: { facultyId: true } },
    },
  });
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    passwordHash: user.passwordHash,
    role: user.role,
    studentId: user.student?.id ?? null,
    employerId: user.employerUser?.employerId ?? null,
    facultyId: user.staffProfile?.facultyId ?? null,
  };
}

export async function recordSuccessfulLogin(userId: string): Promise<void> {
  assertAuthenticationAccess();
  const result = await prisma.user.updateMany({
    where: { id: userId, isActive: true, deletedAt: null },
    data: { lastLoginAt: new Date() },
  });
  if (result.count !== 1) {
    throw new Error("Учётная запись стала недоступна во время входа");
  }
}
