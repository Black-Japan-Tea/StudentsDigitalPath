import {
  BarChart3,
  BellRing,
  BookUser,
  BriefcaseBusiness,
  Building2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  ListChecks,
  LockKeyhole,
  Network,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Waypoints,
} from "lucide-react";
import { Role } from "@prisma/client";
import { ru } from "@/locales/ru";
import type { LucideIcon } from "lucide-react";

export interface NavigationItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const studentNavigation: readonly NavigationItem[] = [
  { href: "/profile", label: ru.nav.profile, icon: GraduationCap, exact: true },
  { href: "/profile/skills", label: ru.nav.skills, icon: Network },
  { href: "/resume", label: ru.nav.resume, icon: FileText },
  { href: "/privacy", label: ru.nav.privacy, icon: LockKeyhole },
  { href: "/vacancies", label: ru.nav.vacancies, icon: BriefcaseBusiness },
  { href: "/applications", label: ru.nav.applications, icon: ListChecks },
  { href: "/internships", label: ru.nav.internships, icon: Waypoints },
];

const employerNavigation: readonly NavigationItem[] = [
  {
    href: "/employer/vacancies",
    label: ru.nav.employerVacancies,
    icon: BriefcaseBusiness,
  },
  { href: "/employer/candidates", label: ru.nav.candidates, icon: BookUser },
  {
    href: "/employer/applications",
    label: ru.nav.employerApplications,
    icon: ListChecks,
  },
];

const officeNavigation: readonly NavigationItem[] = [
  { href: "/office/inbox", label: ru.nav.inbox, icon: BellRing },
  {
    href: "/office/internships",
    label: ru.nav.officeInternships,
    icon: Waypoints,
  },
  { href: "/office/students", label: ru.nav.officeStudents, icon: Users },
  { href: "/office/employers", label: ru.nav.officeEmployers, icon: Building2 },
  { href: "/office/skills", label: ru.nav.officeSkills, icon: Network },
  { href: "/office/norms", label: ru.nav.norms, icon: SlidersHorizontal },
  { href: "/office/integrations", label: ru.nav.integrations, icon: Settings2 },
];

export function navigationForRole(role: Role): readonly NavigationItem[] {
  if (role === Role.STUDENT) {
    return studentNavigation;
  }
  if (role === Role.EMPLOYER) {
    return employerNavigation;
  }
  if (role === Role.DEPT) {
    return officeNavigation.slice(0, 3);
  }
  if (role === Role.CAREER) {
    return [
      { href: "/analytics", label: ru.nav.analytics, icon: BarChart3 },
      ...officeNavigation,
    ];
  }
  if (role === Role.MANAGEMENT) {
    return [{ href: "/analytics", label: ru.nav.analytics, icon: BarChart3 }];
  }
  return [
    { href: "/analytics", label: ru.nav.analytics, icon: LayoutDashboard },
    ...officeNavigation,
    { href: "/admin/users", label: ru.nav.users, icon: ShieldCheck },
  ];
}

export const roleIcon: Readonly<Record<Role, LucideIcon>> = {
  [Role.STUDENT]: GraduationCap,
  [Role.EMPLOYER]: Building2,
  [Role.DEPT]: ClipboardCheck,
  [Role.CAREER]: HeartHandshake,
  [Role.MANAGEMENT]: BarChart3,
  [Role.ADMIN]: ShieldCheck,
};
