import {
  InternshipDocumentStatus,
  InternshipStatus,
  PrismaClient,
  StudentSkillOrigin,
} from "@prisma/client";

const fullCycleInternshipId = "internship-010";
const fullCycleStatuses = [
  InternshipStatus.DRAFT,
  InternshipStatus.SUBMITTED,
  InternshipStatus.DEPT_REVIEW,
  InternshipStatus.CONTRACT,
  InternshipStatus.ASSIGNMENT,
  InternshipStatus.IN_PROGRESS,
  InternshipStatus.REPORT,
  InternshipStatus.EVALUATION,
  InternshipStatus.COMPLETED,
] as const;

export async function prepareFullCycleInternship(
  prisma: PrismaClient,
): Promise<void> {
  const internship = await prisma.internship.findUniqueOrThrow({
    where: { id: fullCycleInternshipId },
    select: { id: true },
  });

  await prisma.$transaction([
    prisma.internshipEvaluation.deleteMany({
      where: { internshipId: internship.id },
    }),
    prisma.internshipEvent.deleteMany({
      where: {
        internshipId: internship.id,
        action: { not: "CASE_CREATED" },
      },
    }),
    prisma.internshipDocument.updateMany({
      where: { internshipId: internship.id },
      data: {
        status: InternshipDocumentStatus.NOT_READY,
        signedAt: null,
        signedByUserId: null,
        signatureHash: null,
        filePath: null,
        deletedAt: null,
      },
    }),
    prisma.internship.update({
      where: { id: internship.id },
      data: {
        status: InternshipStatus.DRAFT,
        currentStepIndex: 0,
        universitySupervisorName: null,
        closedAt: null,
        slaDueAt: null,
        deletedAt: null,
      },
    }),
  ]);
}

export async function restoreFullCycleInternship(
  prisma: PrismaClient,
): Promise<void> {
  const internship = await prisma.internship.findUniqueOrThrow({
    where: { id: fullCycleInternshipId },
    include: {
      student: { select: { id: true, userId: true } },
      documents: { select: { id: true, type: true } },
    },
  });
  const eventBaseTime = new Date("2026-04-10T06:00:00.000Z");

  await prisma.$transaction([
    prisma.internshipEvaluation.deleteMany({
      where: { internshipId: internship.id },
    }),
    prisma.internshipEvent.deleteMany({
      where: { internshipId: internship.id },
    }),
    prisma.internshipEvent.createMany({
      data: fullCycleStatuses.map((status, step) => ({
        id: `internship-event-10-${step}`,
        internshipId: internship.id,
        actorUserId: internship.student.userId,
        action: step === 0 ? "CASE_CREATED" : "STATUS_TRANSITION",
        fromStatus: step > 0 ? (fullCycleStatuses[step - 1] ?? null) : null,
        toStatus: status,
        comment: "Детерминированная история демонстрационного кейса",
        at: new Date(eventBaseTime.getTime() + step * 5 * 60_000),
        deletedAt: null,
      })),
    }),
    ...internship.documents.map((document) =>
      prisma.internshipDocument.update({
        where: { id: document.id },
        data: {
          status: InternshipDocumentStatus.SIGNED,
          generatedFromTemplate: true,
          signedAt: null,
          signedByUserId: null,
          signatureHash: null,
          filePath: `/storage/internships/${internship.id}/${document.type.toLowerCase()}.pdf`,
          deletedAt: null,
        },
      }),
    ),
    prisma.studentSkill.deleteMany({
      where: {
        studentId: internship.student.id,
        origin: StudentSkillOrigin.EMPLOYER,
      },
    }),
    prisma.matchScoreCache.updateMany({
      where: { studentId: internship.student.id },
      data: { deletedAt: null },
    }),
    prisma.notification.deleteMany({
      where: { linkUrl: `/internships/${internship.id}` },
    }),
    prisma.internship.update({
      where: { id: internship.id },
      data: {
        status: InternshipStatus.COMPLETED,
        currentStepIndex: 8,
        universitySupervisorName: "Наталья Сергеевна Романова",
        employerSupervisorName: "Андрей Олегович Поляков",
        slaDueAt: new Date("2026-09-01T15:00:00.000Z"),
        closedAt: new Date("2026-08-12T09:00:00.000Z"),
        deletedAt: null,
      },
    }),
  ]);
}
