import {
  InternshipStatus,
  Prisma,
  ProgramLevel,
  StudentSkillOrigin,
  VacancyStatus,
  Role,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import {
  funnelConversion,
  median,
  paperSavingsRub,
  profileCompletion,
  suppressSmallGroup,
} from "@/lib/metrics/calculations";
import { prisma } from "@/lib/prisma";

export interface AnalyticsFilters {
  from?: Date;
  to?: Date;
  facultyId?: string;
  employerId?: string;
}
export interface AnalyticsData {
  suppressed: boolean;
  filters: {
    from: string;
    to: string;
    facultyId?: string;
    employerId?: string;
  };
  filterOptions: {
    faculties: { id: string; name: string }[];
    employers: { id: string; name: string }[];
  };
  kpis: {
    employedPercent: number | "n/a";
    closingDays: number | "n/a";
    laborSavedPercent: number | "n/a";
    overdueSla: number | "n/a";
    completedProfiles: number;
    totalStudents: number;
  };
  funnel: { label: string; value: number; conversion: number }[];
  deficits: {
    skill: string;
    demand: number;
    supply: number;
    deficit: number;
  }[];
  partners: {
    employer: string;
    vacancies: number;
    applications: number;
    internships: number;
  }[];
  trend: {
    month: string;
    applications: number;
    invitations: number;
    internships: number;
  }[];
  formulas: Record<string, string>;
  paperSavings: number;
}

function dateRange(filters: AnalyticsFilters): { from: Date; to: Date } {
  const to = filters.to ?? new Date();
  const from =
    filters.from ??
    new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() - 5, 1));
  return { from, to };
}
function stepAtLeastAssignment(status: InternshipStatus): boolean {
  const accepted: readonly InternshipStatus[] = [
    InternshipStatus.ASSIGNMENT,
    InternshipStatus.IN_PROGRESS,
    InternshipStatus.REPORT,
    InternshipStatus.EVALUATION,
    InternshipStatus.COMPLETED,
  ];
  return accepted.includes(status);
}
function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}
function monthLabel(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
}
function monthsBetween(from: Date, to: Date): { key: string; label: string }[] {
  const cursor = new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1),
  );
  const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), 1));
  const result: { key: string; label: string }[] = [];
  while (cursor <= end) {
    result.push({ key: monthKey(cursor), label: monthLabel(cursor) });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return result;
}

export async function getAnalytics(
  user: AuthzUser,
  filters: AnalyticsFilters = {},
): Promise<AnalyticsData> {
  assertCan(user, Action.READ_ANALYTICS, { type: ResourceType.ANALYTICS });
  const { from, to } = dateRange(filters);
  const studentScope = {
    deletedAt: null,
    program: { isPilot: true, facultyId: filters.facultyId },
  } satisfies Prisma.StudentWhereInput;
  const vacancyScope = {
    deletedAt: null,
    employerId: filters.employerId,
  } satisfies Prisma.VacancyWhereInput;
  const internshipScope = {
    deletedAt: null,
    employerId: filters.employerId,
    student: filters.facultyId
      ? { program: { facultyId: filters.facultyId } }
      : undefined,
  } satisfies Prisma.InternshipWhereInput;
  const [
    students,
    vacancies,
    views,
    applications,
    invitations,
    internships,
    employers,
    norms,
    staffSetting,
    faculties,
    employerOptions,
  ] = await Promise.all([
    prisma.student.findMany({
      where: studentScope,
      include: {
        skills: { where: { deletedAt: null } },
        projects: { where: { deletedAt: null } },
        languages: { where: { deletedAt: null } },
        achievements: { where: { deletedAt: null } },
        resumes: { where: { deletedAt: null } },
        program: true,
      },
    }),
    prisma.vacancy.findMany({
      where: { ...vacancyScope, status: VacancyStatus.PUBLISHED },
      include: { skills: { where: { deletedAt: null } } },
    }),
    prisma.vacancyView.findMany({
      where: {
        deletedAt: null,
        at: { gte: from, lte: to },
        vacancy: vacancyScope,
        student: studentScope,
      },
      select: { at: true },
    }),
    prisma.application.findMany({
      where: {
        deletedAt: null,
        createdAt: { gte: from, lte: to },
        vacancy: vacancyScope,
        student: studentScope,
      },
      select: { createdAt: true },
    }),
    prisma.invitation.findMany({
      where: {
        deletedAt: null,
        createdAt: { gte: from, lte: to },
        employerId: filters.employerId,
        student: studentScope,
      },
      select: { createdAt: true },
    }),
    prisma.internship.findMany({
      where: internshipScope,
      include: {
        vacancy: { include: { skills: { where: { deletedAt: null } } } },
        student: { include: { program: true } },
        events: { where: { deletedAt: null }, orderBy: { at: "asc" } },
      },
    }),
    prisma.employer.findMany({
      where: { deletedAt: null, id: filters.employerId },
      include: {
        vacancies: {
          where: { deletedAt: null },
          include: {
            applications: {
              where: {
                deletedAt: null,
                createdAt: { gte: from, lte: to },
                student: studentScope,
              },
            },
            internships: { where: { deletedAt: null, student: studentScope } },
          },
        },
      },
    }),
    prisma.laborNorm.findMany({ where: { deletedAt: null } }),
    prisma.systemSetting.findUnique({ where: { key: "staff_in_scope" } }),
    prisma.faculty.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.employer.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  const totalStudents = students.length;
  const suppressed = user.role === Role.MANAGEMENT && totalStudents < 5;
  const completedProfiles = students.filter(
    (student) =>
      profileCompletion({
        educationPresent: true,
        skillCount: student.skills.length,
        projectCount: student.projects.length,
        languageCount: student.languages.length,
        achievementCount: student.achievements.length,
        resumeCount: student.resumes.length,
      }) >= 80,
  ).length;
  const sliceStudents = students.filter(
    (student) =>
      student.course === 4 || student.program.level === ProgramLevel.MASTER,
  );
  const sliceIds = new Set(sliceStudents.map((student) => student.id));
  const programCourseSkills = new Map<string, Set<string>>();
  for (const student of students) {
    const skills =
      programCourseSkills.get(student.programId) ?? new Set<string>();
    for (const skill of student.skills.filter(
      (item) => item.origin === StudentSkillOrigin.COURSE,
    ))
      skills.add(skill.skillId);
    programCourseSkills.set(student.programId, skills);
  }
  const employedStatuses: readonly InternshipStatus[] = [
    InternshipStatus.COMPLETED,
    InternshipStatus.IN_PROGRESS,
  ];
  const terminalStatuses: readonly InternshipStatus[] = [
    InternshipStatus.COMPLETED,
    InternshipStatus.REJECTED,
    InternshipStatus.CANCELLED,
  ];
  const overdueSla = internships.filter(
    (item) =>
      item.slaDueAt !== null &&
      item.slaDueAt < to &&
      !terminalStatuses.includes(item.status),
  ).length;
  const employedStudentIds = new Set(
    internships
      .filter(
        (item) =>
          sliceIds.has(item.studentId) &&
          employedStatuses.includes(item.status),
      )
      .filter(
        (item) =>
          item.vacancy.skills.filter((skill) =>
            programCourseSkills.get(item.student.programId)?.has(skill.skillId),
          ).length >= 2,
      )
      .map((item) => item.studentId),
  );
  const closingDurations = internships.flatMap((item) => {
    const contractEvent = item.events.find(
      (event) => event.toStatus === InternshipStatus.CONTRACT,
    );
    return contractEvent && contractEvent.at >= from && contractEvent.at <= to
      ? [
          Math.max(
            0,
            (contractEvent.at.getTime() - item.createdAt.getTime()) /
              86_400_000,
          ),
        ]
      : [];
  });
  const normByTransition = new Map(
    norms.map((norm, index) => [index + 1, norm.baselineMinutes]),
  );
  let baselineMinutes = 0;
  let actualMinutes = 0;
  for (const item of internships) {
    const events = item.events.filter(
      (event) =>
        event.at >= from &&
        event.at <= to &&
        (event.fromStatus === null || event.fromStatus !== event.toStatus),
    );
    for (let index = 1; index < events.length; index += 1) {
      const current = events[index];
      const previous = events[index - 1];
      if (!current || !previous) continue;
      baselineMinutes += normByTransition.get(index) ?? 0;
      actualMinutes += Math.max(
        0,
        Math.min(
          (current.at.getTime() - previous.at.getTime()) / 60_000,
          normByTransition.get(index) ?? Number.POSITIVE_INFINITY,
        ),
      );
    }
  }
  const savedHours = Math.max(0, baselineMinutes - actualMinutes) / 60;
  const staff = Number(staffSetting?.value ?? 1);
  const monthCount = Math.max(1, monthsBetween(from, to).length);
  const laborSavedPercent =
    staff > 0 ? (savedHours / (staff * 164 * monthCount)) * 100 : 0;
  const demandCounts = new Map<string, number>();
  for (const vacancy of vacancies)
    for (const skill of vacancy.skills.filter((item) => item.isRequired))
      demandCounts.set(
        skill.skillId,
        (demandCounts.get(skill.skillId) ?? 0) + 1,
      );
  const supplyCounts = new Map<string, number>();
  for (const student of students)
    for (const skill of student.skills.filter((item) => item.level >= 2))
      supplyCounts.set(
        skill.skillId,
        (supplyCounts.get(skill.skillId) ?? 0) + 1,
      );
  const skillRecords = await prisma.skill.findMany({
    where: { id: { in: [...demandCounts.keys()] } },
    select: { id: true, name: true },
  });
  const deficits = skillRecords
    .map((skill) => {
      const demand = vacancies.length
        ? (demandCounts.get(skill.id) ?? 0) / vacancies.length
        : 0;
      const supply = totalStudents
        ? (supplyCounts.get(skill.id) ?? 0) / totalStudents
        : 0;
      return { skill: skill.name, demand, supply, deficit: demand - supply };
    })
    .sort((a, b) => b.deficit - a.deficit)
    .slice(0, 15);
  const formalized = internships.filter((item) =>
    stepAtLeastAssignment(item.status),
  ).length;
  const funnel = [
    { label: "Просмотры", value: views.length, conversion: 100 },
    {
      label: "Отклики",
      value: applications.length,
      conversion: views.length ? (applications.length / views.length) * 100 : 0,
    },
    {
      label: "Приглашения",
      value: invitations.length,
      conversion: applications.length
        ? (invitations.length / applications.length) * 100
        : 0,
    },
    {
      label: "Оформление",
      value: formalized,
      conversion: funnelConversion(formalized, views.length),
    },
  ];
  const partners = employers
    .map((employer) => ({
      employer: employer.name,
      vacancies: employer.vacancies.length,
      applications: employer.vacancies.reduce(
        (sum, vacancy) => sum + vacancy.applications.length,
        0,
      ),
      internships: employer.vacancies.reduce(
        (sum, vacancy) => sum + vacancy.internships.length,
        0,
      ),
    }))
    .sort((a, b) => b.vacancies - a.vacancies);
  const monthBuckets = monthsBetween(from, to);
  const countByMonth = (dates: readonly Date[]): Map<string, number> => {
    const map = new Map<string, number>();
    for (const date of dates)
      map.set(monthKey(date), (map.get(monthKey(date)) ?? 0) + 1);
    return map;
  };
  const applicationTrend = countByMonth(
    applications.map((item) => item.createdAt),
  );
  const invitationTrend = countByMonth(
    invitations.map((item) => item.createdAt),
  );
  const internshipTrend = countByMonth(
    internships.map((item) => item.createdAt),
  );
  const trend = monthBuckets.map((month) => ({
    month: month.label,
    applications: applicationTrend.get(month.key) ?? 0,
    invitations: invitationTrend.get(month.key) ?? 0,
    internships: internshipTrend.get(month.key) ?? 0,
  }));
  if (suppressed) {
    return {
      suppressed: true,
      filters: {
        from: from.toISOString().slice(0, 10),
        to: to.toISOString().slice(0, 10),
        facultyId: filters.facultyId,
        employerId: filters.employerId,
      },
      filterOptions: { faculties, employers: employerOptions },
      kpis: {
        employedPercent: "n/a",
        closingDays: "n/a",
        laborSavedPercent: "n/a",
        overdueSla: "n/a",
        completedProfiles: 0,
        totalStudents: 0,
      },
      funnel: [],
      deficits: [],
      partners: [],
      trend: [],
      formulas: {
        employed: "n/a",
        closing: "n/a",
        labor: "n/a",
        profiles: "n/a",
      },
      paperSavings: 0,
    };
  }
  return {
    suppressed: false,
    filters: {
      from: from.toISOString().slice(0, 10),
      to: to.toISOString().slice(0, 10),
      facultyId: filters.facultyId,
      employerId: filters.employerId,
    },
    filterOptions: { faculties, employers: employerOptions },
    kpis: {
      employedPercent: suppressSmallGroup(
        sliceStudents.length
          ? (employedStudentIds.size / sliceStudents.length) * 100
          : 0,
        sliceStudents.length,
      ),
      closingDays: suppressSmallGroup(
        median(closingDurations) ?? 0,
        closingDurations.length,
      ),
      laborSavedPercent: suppressSmallGroup(
        laborSavedPercent,
        internships.length,
      ),
      overdueSla,
      completedProfiles,
      totalStudents,
    },
    funnel,
    deficits,
    partners,
    trend,
    formulas: {
      employed:
        "уникальные студенты 4 курса и магистратуры со стажировкой COMPLETED/IN_PROGRESS и пересечением ≥2 навыков вакансии с COURSE-навыками программы / все студенты среза",
      closing:
        "медиана(Internship.createdAt → первый переход в CONTRACT) по переходам периода",
      labor:
        "Σ (baselineMinutes − actualMinutes) / 60 ÷ (сотрудники × 164 ч × месяцы)",
      profiles:
        "образование 20 + навыки 25 + проекты 20 + языки 10 + достижения 10 + резюме 15",
    },
    paperSavings: paperSavingsRub(formalized),
  };
}
