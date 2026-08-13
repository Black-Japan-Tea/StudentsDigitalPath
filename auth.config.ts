import type { NextAuthConfig } from "next-auth";
import type { Role } from "@prisma/client";

// Prisma runtime нельзя включать в Edge middleware, поэтому значения ролей зеркалируются с compile-time проверкой типа.
export const authRole = {
  STUDENT: "STUDENT",
  EMPLOYER: "EMPLOYER",
  DEPT: "DEPT",
  CAREER: "CAREER",
  MANAGEMENT: "MANAGEMENT",
  ADMIN: "ADMIN",
} as const satisfies Record<Role, Role>;

function isRole(value: unknown): value is Role {
  return (
    typeof value === "string" &&
    Object.values(authRole).some((role) => role === value)
  );
}

function isNullableString(value: unknown): value is string | null | undefined {
  return value === null || value === undefined || typeof value === "string";
}

export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.studentId = user.studentId;
        token.employerId = user.employerId;
        token.facultyId = user.facultyId;
      }
      return token;
    },
    session({ session, token }) {
      if (
        typeof token.id !== "string" ||
        !isRole(token.role) ||
        !isNullableString(token.studentId) ||
        !isNullableString(token.employerId) ||
        !isNullableString(token.facultyId)
      ) {
        throw new Error(
          "JWT-сессия не содержит обязательные данные авторизации",
        );
      }
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.studentId = token.studentId;
      session.user.employerId = token.employerId;
      session.user.facultyId = token.facultyId;
      return session;
    },
  },
} satisfies NextAuthConfig;
