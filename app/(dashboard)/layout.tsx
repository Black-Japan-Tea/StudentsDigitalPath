import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { hasRequiredConsents } from "@/lib/repositories/profile-repository";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): Promise<React.ReactElement> {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  const user = {
    id: session.user.id,
    role: session.user.role,
    studentId: session.user.studentId,
    employerId: session.user.employerId,
    facultyId: session.user.facultyId,
  };
  if (session.user.studentId && !(await hasRequiredConsents(user))) {
    redirect("/consent");
  }
  return (
    <div className="min-h-screen lg:pl-72">
      <Sidebar role={session.user.role} />
      <Header role={session.user.role} email={session.user.email ?? ""} />
      <main>{children}</main>
    </div>
  );
}
