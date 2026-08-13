import { PrismaClient, PrivacyMode } from "@prisma/client";

export default async function globalSetup(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    const student = await prisma.student.findUnique({ where: { extId1C: "VAVT-00001" } });
    if (!student) throw new Error("Демо-студент не найден");
    await prisma.privacySettings.update({ where: { studentId: student.id }, data: { mode: PrivacyMode.PUBLIC, deletedAt: null } });
    await prisma.resume.updateMany({ where: { studentId: student.id, deletedAt: null }, data: { isPublic: false, publicSlug: null, publishedAt: null } });
    await prisma.resume.update({ where: { id: "resume-1-ru" }, data: { isPublic: true, publicSlug: "maria-kuznetsova", publishedAt: new Date(), deletedAt: null } });
    await prisma.studentProject.updateMany({
      where: { studentId: student.id, title: "E2E-проект по внешней торговле", deletedAt: null },
      data: { deletedAt: new Date() },
    });
    await prisma.student.update({
      where: { id: student.id },
      data: { gpa: 4.7, course: 4, groupCode: "Э-401" },
    });
    await prisma.studentSyncChange.updateMany({
      where: { studentId: student.id, runId: { startsWith: "one-c-" }, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    await prisma.invitation.deleteMany({ where: { id: { not: { startsWith: "invitation-" } }, studentId: student.id } });
    const priorE2eVacancies = await prisma.vacancy.findMany({ where: { title: "E2E: аналитик экспортных проектов" }, select: { id: true, employerId: true } });
    const priorE2eVacancyIds = priorE2eVacancies.map((item) => item.id);
    if (priorE2eVacancyIds.length > 0) {
      await prisma.$transaction([
        prisma.profileAccessLog.deleteMany({ where: { studentId: student.id, context: "INVITATION", employerId: { in: priorE2eVacancies.map((item) => item.employerId) } } }),
        prisma.invitation.deleteMany({ where: { vacancyId: { in: priorE2eVacancyIds } } }),
        prisma.application.deleteMany({ where: { vacancyId: { in: priorE2eVacancyIds } } }),
        prisma.vacancyView.deleteMany({ where: { vacancyId: { in: priorE2eVacancyIds } } }),
        prisma.savedVacancy.deleteMany({ where: { vacancyId: { in: priorE2eVacancyIds } } }),
        prisma.matchScoreCache.deleteMany({ where: { vacancyId: { in: priorE2eVacancyIds } } }),
        prisma.vacancyLanguage.deleteMany({ where: { vacancyId: { in: priorE2eVacancyIds } } }),
        prisma.vacancySkill.deleteMany({ where: { vacancyId: { in: priorE2eVacancyIds } } }),
        prisma.vacancy.deleteMany({ where: { id: { in: priorE2eVacancyIds } } }),
      ]);
    }
    const internship = await prisma.internship.findUnique({ where: { id: "internship-004" } });
    if (internship) {
      await prisma.$transaction([
        prisma.internshipEvaluation.deleteMany({ where: { internshipId: internship.id } }),
        prisma.internshipEvent.deleteMany({ where: { internshipId: internship.id, action: "SYSTEM_COMPLETED_AFTER_EVALUATION" } }),
        prisma.internshipDocument.updateMany({ where: { internshipId: internship.id, type: "EVALUATION" }, data: { status: "NOT_READY", signedAt: null, signedByUserId: null, signatureHash: null, filePath: null } }),
        prisma.internship.update({ where: { id: internship.id }, data: { status: "EVALUATION", currentStepIndex: 7, closedAt: null, slaDueAt: new Date("2026-09-01T15:00:00Z") } }),
      ]);
    }
    const fullCycle = await prisma.internship.findUnique({ where: { id: "internship-010" } });
    if (fullCycle) {
      await prisma.$transaction([
        prisma.internshipEvent.deleteMany({ where: { internshipId: fullCycle.id, action: { not: "CASE_CREATED" } } }),
        prisma.internshipDocument.updateMany({ where: { internshipId: fullCycle.id }, data: { status: "NOT_READY", signedAt: null, signedByUserId: null, signatureHash: null, filePath: null } }),
        prisma.internship.update({ where: { id: fullCycle.id }, data: { status: "DRAFT", currentStepIndex: 0, universitySupervisorName: null, closedAt: null, slaDueAt: null } }),
      ]);
    }
  } finally {
    await prisma.$disconnect();
  }
}
