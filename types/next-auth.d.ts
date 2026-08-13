import type { DefaultSession } from "next-auth";
import type { Role } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      studentId?: string | null;
      employerId?: string | null;
      facultyId?: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    role: Role;
    studentId?: string | null;
    employerId?: string | null;
    facultyId?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    studentId?: string | null;
    employerId?: string | null;
    facultyId?: string | null;
  }
}
