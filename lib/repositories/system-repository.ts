import {
  InternshipStatus,
  NotificationType,
  Prisma,
  Role,
  VacancyStatus,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { startOfMoscowDay } from "@/lib/utils";

const systemUser: AuthzUser = { id: "SYSTEM", role: Role.ADMIN };

function assertSystemAccess(): void {
  assertCan(systemUser, Action.INTERNAL_MAINTENANCE, {
    type: ResourceType.SYSTEM,
  });
}

export async function checkDatabaseHealth(): Promise<void> {
  assertSystemAccess();
  await prisma.$queryRaw`SELECT 1`;
}
export async function snapshotMetrics(): Promise<{
  date: Date;
  students: number;
  vacancies: number;
  internships: number;
}> {
  assertSystemAccess();
  const date = startOfMoscowDay();
  const [students, vacancies, internships] = await Promise.all([
    prisma.student.count({ where: { deletedAt: null } }),
    prisma.vacancy.count({
      where: { status: VacancyStatus.PUBLISHED, deletedAt: null },
    }),
    prisma.internship.count({ where: { deletedAt: null } }),
  ]);
  for (const [metricCode, value] of Object.entries({
    students,
    vacancies,
    internships,
  }))
    await prisma.metricSnapshot.upsert({
      where: { date_metricCode_scope: { date, metricCode, scope: "pilot" } },
      update: { value: new Prisma.Decimal(value) },
      create: {
        date,
        metricCode,
        scope: "pilot",
        value: new Prisma.Decimal(value),
      },
    });
  return { date, students, vacancies, internships };
}
export async function notifyOverdueInternships(): Promise<number> {
  assertSystemAccess();
  const terminal: InternshipStatus[] = [
    InternshipStatus.COMPLETED,
    InternshipStatus.CANCELLED,
    InternshipStatus.REJECTED,
  ];
  const overdue = await prisma.internship.findMany({
    where: {
      slaDueAt: { lt: new Date() },
      status: { notIn: terminal },
      deletedAt: null,
    },
    include: { student: true },
  });
  for (const item of overdue) {
    const existing = await prisma.notification.findFirst({
      where: {
        userId: item.student.userId,
        linkUrl: `/internships/${item.id}`,
        title: "Просрочен SLA",
        deletedAt: null,
      },
    });
    if (!existing)
      await prisma.notification.create({
        data: {
          userId: item.student.userId,
          type: NotificationType.INTERNSHIP,
          title: "Просрочен SLA",
          body: `По кейсу «${item.positionTitle}» требуется действие`,
          linkUrl: `/internships/${item.id}`,
        },
      });
  }
  return overdue.length;
}
