import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import { QueryToast } from "@/components/ui/query-toast";
import { Suspense } from "react";
import { hasRequiredConsents } from "@/lib/repositories/profile-repository";
import { listUserNotifications } from "@/lib/repositories/notification-repository";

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
  const [hasConsents, notifications] = await Promise.all([
    session.user.studentId ? hasRequiredConsents(user) : Promise.resolve(true),
    listUserNotifications(user),
  ]);
  if (!hasConsents) {
    redirect("/consent");
  }
  return (
    <div className="min-h-screen lg:pl-72">
      <ScrollToTop />
      <Suspense fallback={null}>
        <QueryToast />
      </Suspense>
      <Sidebar role={session.user.role} />
      <Header
        role={session.user.role}
        email={session.user.email ?? ""}
        notifications={notifications}
      />
      <main>{children}</main>
    </div>
  );
}
