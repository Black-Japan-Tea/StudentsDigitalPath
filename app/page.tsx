import { auth } from "@/auth";
import { Role } from "@prisma/client";
import { redirect } from "next/navigation";

const destinations: Readonly<Record<Role, string>> = {
  [Role.STUDENT]: "/profile",
  [Role.EMPLOYER]: "/employer/candidates",
  [Role.DEPT]: "/office/inbox",
  [Role.CAREER]: "/analytics",
  [Role.MANAGEMENT]: "/analytics",
  [Role.ADMIN]: "/analytics",
};

export default async function HomePage(): Promise<never> {
  const session = await auth();
  redirect(session?.user ? destinations[session.user.role] : "/login");
}
