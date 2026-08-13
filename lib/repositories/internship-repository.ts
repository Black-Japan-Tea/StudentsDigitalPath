import {
  InternshipDocumentStatus,
  InternshipDocumentType,
  InternshipStatus,
  NotificationType,
  Prisma,
  Role,
  StudentSkillOrigin,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import { generateInternshipDocument } from "@/lib/documents/internship-document";
import { prisma } from "@/lib/prisma";
import { documentSignatureProvider } from "@/lib/signatures";
import {
  addBusinessDays,
  InternshipTransitionError,
  validateTransition,
} from "@/lib/workflow/internship";

export interface TransitionInternshipInput {
  internshipId: string;
  targetStatus: InternshipStatus;
  comment?: string;
}

function stepIndex(status: InternshipStatus): number {
  const statuses = [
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
  return Math.max(0, statuses.indexOf(status as (typeof statuses)[number]));
}

function documentForTarget(
  status: InternshipStatus,
): InternshipDocumentType | null {
  const map: Readonly<
    Partial<Record<InternshipStatus, InternshipDocumentType>>
  > = {
    [InternshipStatus.SUBMITTED]: InternshipDocumentType.APPLICATION,
    [InternshipStatus.CONTRACT]: InternshipDocumentType.DEPT_APPROVAL,
    [InternshipStatus.ASSIGNMENT]: InternshipDocumentType.CONTRACT,
    [InternshipStatus.IN_PROGRESS]: InternshipDocumentType.ASSIGNMENT,
    [InternshipStatus.EVALUATION]: InternshipDocumentType.REPORT,
  };
  return map[status] ?? null;
}

async function notificationRecipients(
  transaction: Prisma.TransactionClient,
  internship: {
    student: { userId: string; program: { facultyId: string } };
    employerId: string;
  },
  targetStatus: InternshipStatus,
): Promise<string[]> {
  const departmentStatuses: readonly InternshipStatus[] = [
    InternshipStatus.SUBMITTED,
    InternshipStatus.DEPT_REVIEW,
    InternshipStatus.ASSIGNMENT,
  ];
  if (departmentStatuses.includes(targetStatus)) {
    const departmentUsers = await transaction.user.findMany({
      where: {
        role: Role.DEPT,
        staffProfile: { facultyId: internship.student.program.facultyId },
        isActive: true,
        deletedAt: null,
      },
      select: { id: true },
    });
    return departmentUsers.map((item) => item.id);
  }
  const careerStatuses: readonly InternshipStatus[] = [
    InternshipStatus.CONTRACT,
    InternshipStatus.IN_PROGRESS,
  ];
  if (careerStatuses.includes(targetStatus)) {
    const careerUsers = await transaction.user.findMany({
      where: { role: Role.CAREER, isActive: true, deletedAt: null },
      select: { id: true },
    });
    const employerUsers =
      targetStatus === InternshipStatus.CONTRACT
        ? await transaction.user.findMany({
            where: {
              employerUser: { employerId: internship.employerId },
              isActive: true,
              deletedAt: null,
            },
            select: { id: true },
          })
        : [];
    return [
      ...new Set([...careerUsers, ...employerUsers].map((item) => item.id)),
    ];
  }
  if (targetStatus === InternshipStatus.EVALUATION) {
    const employerUsers = await transaction.user.findMany({
      where: {
        employerUser: { employerId: internship.employerId },
        isActive: true,
        deletedAt: null,
      },
      select: { id: true },
    });
    return employerUsers.map((item) => item.id);
  }
  return [internship.student.userId];
}

export async function transitionInternship(
  user: AuthzUser,
  input: TransitionInternshipInput,
): Promise<{ id: string; status: InternshipStatus }> {
  const internship = await prisma.internship.findFirst({
    where: { id: input.internshipId, deletedAt: null },
    include: {
      student: { include: { program: true } },
      employer: true,
      vacancy: { include: { skills: true } },
      documents: { where: { deletedAt: null } },
      evaluation: true,
    },
  });
  if (!internship) {
    throw new Error("Кейс стажировки не найден");
  }

  assertCan(user, Action.TRANSITION_INTERNSHIP, {
    type: ResourceType.INTERNSHIP,
    studentId: internship.studentId,
    employerId: internship.employerId,
    facultyId: internship.student.program.facultyId,
  });

  const signedDocuments = internship.documents
    .filter((document) => document.status === InternshipDocumentStatus.SIGNED)
    .map((document) => document.type);
  const documentType = documentForTarget(input.targetStatus);
  const now = new Date();
  const document = documentType
    ? internship.documents.find((item) => item.type === documentType)
    : undefined;

  if (documentType && !document) {
    throw new Error(`Документ ${documentType} не создан`);
  }
  if (documentType) {
    signedDocuments.push(documentType);
  }

  const transition = validateTransition({
    currentStatus: internship.status,
    targetStatus: input.targetStatus,
    actorRole: user.role,
    signedDocuments,
    comment: input.comment,
  });
  if (
    input.targetStatus === InternshipStatus.IN_PROGRESS &&
    !internship.universitySupervisorName?.trim()
  ) {
    throw new InternshipTransitionError(
      "Перед началом практики назначьте руководителя от вуза",
    );
  }
  const generatedFilePath =
    documentType && document
      ? await generateInternshipDocument(internship.id, documentType, {
          studentName:
            `${internship.student.lastName} ${internship.student.firstName} ${internship.student.middleName ?? ""}`.trim(),
          employerName: internship.employer.name,
          positionTitle: internship.positionTitle,
          dateFrom: internship.dateFrom,
          dateTo: internship.dateTo,
          universitySupervisorName: internship.universitySupervisorName,
          employerSupervisorName: internship.employerSupervisorName,
        })
      : null;
  const signature = document
    ? await documentSignatureProvider().sign(document.id, user.id, now)
    : null;
  const slaDueAt = transition.slaBusinessDays
    ? addBusinessDays(now, transition.slaBusinessDays)
    : input.targetStatus === InternshipStatus.IN_PROGRESS
      ? internship.dateTo
      : null;

  return prisma.$transaction(async (transaction) => {
    if (document && documentType && generatedFilePath && signature) {
      await transaction.internshipDocument.update({
        where: { id: document.id },
        data: {
          status: InternshipDocumentStatus.SIGNED,
          signedByUserId: user.id,
          signedAt: signature.signedAt,
          signatureHash: signature.hash,
          generatedFromTemplate: true,
          filePath: generatedFilePath,
        },
      });
    }
    const autoReview = input.targetStatus === InternshipStatus.SUBMITTED;
    const finalStatus = autoReview
      ? InternshipStatus.DEPT_REVIEW
      : input.targetStatus;
    const updated = await transaction.internship.update({
      where: { id: internship.id },
      data: {
        status: finalStatus,
        currentStepIndex: stepIndex(finalStatus),
        slaDueAt: autoReview ? addBusinessDays(now, 3) : slaDueAt,
        closedAt:
          input.targetStatus === InternshipStatus.COMPLETED ||
          input.targetStatus === InternshipStatus.CANCELLED
            ? now
            : null,
      },
      select: { id: true, status: true },
    });

    await transaction.internshipEvent.create({
      data: {
        internshipId: internship.id,
        actorUserId: user.id,
        action: "STATUS_TRANSITION",
        fromStatus: internship.status,
        toStatus: input.targetStatus,
        comment: input.comment,
        at: now,
      },
    });
    if (autoReview) {
      await transaction.internshipEvent.create({
        data: {
          internshipId: internship.id,
          actorUserId: null,
          action: "SYSTEM_ROUTING",
          fromStatus: InternshipStatus.SUBMITTED,
          toStatus: InternshipStatus.DEPT_REVIEW,
          comment: "Заявка автоматически направлена кафедре",
          at: new Date(now.getTime() + 1),
        },
      });
    }

    const recipients = await notificationRecipients(
      transaction,
      internship,
      finalStatus,
    );
    if (recipients.length > 0) {
      await transaction.notification.createMany({
        data: recipients.map((userId) => ({
          userId,
          type: NotificationType.INTERNSHIP,
          title: "Статус стажировки изменён",
          body: `Новый статус: ${input.targetStatus}`,
          linkUrl: `/internships/${internship.id}`,
        })),
      });
    }

    return updated;
  });
}

export interface CompleteEvaluationInput {
  internshipId: string;
  scores: Readonly<Record<string, number>>;
  overallScore: number;
  comment: string;
  wouldHire: boolean;
}

export async function bulkTransitionInternships(
  user: AuthzUser,
  internshipIds: readonly string[],
): Promise<number> {
  const targetByStatus: Readonly<
    Partial<Record<InternshipStatus, InternshipStatus>>
  > = {
    [InternshipStatus.DEPT_REVIEW]: InternshipStatus.CONTRACT,
    [InternshipStatus.CONTRACT]: InternshipStatus.ASSIGNMENT,
    [InternshipStatus.ASSIGNMENT]: InternshipStatus.IN_PROGRESS,
  };
  let transitioned = 0;
  for (const internshipId of internshipIds) {
    const internship = await prisma.internship.findFirst({
      where: { id: internshipId, deletedAt: null },
      select: { status: true },
    });
    const targetStatus = internship
      ? targetByStatus[internship.status]
      : undefined;
    if (!targetStatus) continue;
    await transitionInternship(user, {
      internshipId,
      targetStatus,
      comment: "Массовое согласование из очереди",
    });
    transitioned += 1;
  }
  return transitioned;
}

export async function evaluateAndCompleteInternship(
  user: AuthzUser,
  input: CompleteEvaluationInput,
): Promise<{ id: string; status: InternshipStatus }> {
  if (user.role !== Role.EMPLOYER) {
    throw new Error("Оценку заполняет работодатель");
  }
  const internship = await prisma.internship.findFirst({
    where: { id: input.internshipId, deletedAt: null },
    include: {
      documents: { where: { deletedAt: null } },
      vacancy: { include: { skills: true } },
      student: { include: { program: true } },
      employer: true,
    },
  });
  if (!internship) {
    throw new Error("Кейс стажировки не найден");
  }
  assertCan(user, Action.TRANSITION_INTERNSHIP, {
    type: ResourceType.INTERNSHIP,
    studentId: internship.studentId,
    employerId: internship.employerId,
    facultyId: internship.student.program.facultyId,
  });
  if (internship.status !== InternshipStatus.EVALUATION) {
    throw new Error("Оценка доступна только на соответствующем этапе");
  }

  const evaluationDocument = internship.documents.find(
    (document) => document.type === InternshipDocumentType.EVALUATION,
  );
  if (!evaluationDocument) {
    throw new Error("Документ оценки не создан");
  }
  const now = new Date();
  const evaluationFilePath = await generateInternshipDocument(
    internship.id,
    InternshipDocumentType.EVALUATION,
    {
      studentName:
        `${internship.student.lastName} ${internship.student.firstName} ${internship.student.middleName ?? ""}`.trim(),
      employerName: internship.employer.name,
      positionTitle: internship.positionTitle,
      dateFrom: internship.dateFrom,
      dateTo: internship.dateTo,
      universitySupervisorName: internship.universitySupervisorName,
      employerSupervisorName: internship.employerSupervisorName,
    },
  );
  const signature = await documentSignatureProvider().sign(
    evaluationDocument.id,
    user.id,
    now,
  );

  return prisma.$transaction(async (transaction) => {
    await transaction.internshipEvaluation.upsert({
      where: { internshipId: internship.id },
      update: {
        scores: input.scores as Prisma.InputJsonObject,
        overallScore: new Prisma.Decimal(input.overallScore),
        comment: input.comment,
        wouldHire: input.wouldHire,
        evaluatedByUserId: user.id,
      },
      create: {
        internshipId: internship.id,
        scores: input.scores as Prisma.InputJsonObject,
        overallScore: new Prisma.Decimal(input.overallScore),
        comment: input.comment,
        wouldHire: input.wouldHire,
        evaluatedByUserId: user.id,
      },
    });
    await transaction.internshipDocument.update({
      where: { id: evaluationDocument.id },
      data: {
        status: InternshipDocumentStatus.SIGNED,
        signedByUserId: user.id,
        signedAt: signature.signedAt,
        signatureHash: signature.hash,
        generatedFromTemplate: true,
        filePath: evaluationFilePath,
      },
    });

    const ratedSkills = Object.entries(input.scores).filter(
      ([, score]) => score >= 4,
    );
    for (const [skillId, score] of ratedSkills) {
      await transaction.studentSkill.upsert({
        where: {
          studentId_skillId: { studentId: internship.studentId, skillId },
        },
        update: {
          level: Math.min(3, Math.max(1, Math.round(score - 2))),
          origin: StudentSkillOrigin.EMPLOYER,
          verifiedByUserId: user.id,
          verifiedAt: now,
          deletedAt: null,
        },
        create: {
          studentId: internship.studentId,
          skillId,
          level: Math.min(3, Math.max(1, Math.round(score - 2))),
          origin: StudentSkillOrigin.EMPLOYER,
          verifiedByUserId: user.id,
          verifiedAt: now,
        },
      });
    }

    validateTransition({
      currentStatus: InternshipStatus.EVALUATION,
      targetStatus: InternshipStatus.COMPLETED,
      actorRole: "SYSTEM",
      signedDocuments: [InternshipDocumentType.EVALUATION],
      comment: input.comment,
    });
    const updated = await transaction.internship.update({
      where: { id: internship.id },
      data: {
        status: InternshipStatus.COMPLETED,
        currentStepIndex: stepIndex(InternshipStatus.COMPLETED),
        slaDueAt: null,
        closedAt: now,
      },
      select: { id: true, status: true },
    });
    await transaction.internshipEvent.create({
      data: {
        internshipId: internship.id,
        actorUserId: null,
        action: "SYSTEM_COMPLETED_AFTER_EVALUATION",
        fromStatus: InternshipStatus.EVALUATION,
        toStatus: InternshipStatus.COMPLETED,
        comment: input.comment,
        at: now,
      },
    });
    await transaction.matchScoreCache.updateMany({
      where: { studentId: internship.studentId, deletedAt: null },
      data: { deletedAt: now },
    });
    await transaction.notification.create({
      data: {
        userId: internship.student.userId,
        type: NotificationType.INTERNSHIP,
        title: "Стажировка завершена",
        body: "Оценка работодателя подписана, подтверждённые навыки добавлены в профиль",
        linkUrl: `/internships/${internship.id}`,
      },
    });
    return updated;
  });
}

export async function assignEmployerSupervisor(
  user: AuthzUser,
  internshipId: string,
  supervisorName: string,
): Promise<void> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  const internship = await prisma.internship.findFirst({
    where: { id: internshipId, employerId: user.employerId, deletedAt: null },
    include: { student: { include: { program: true } } },
  });
  if (!internship) throw new Error("Кейс стажировки не найден");
  assertCan(user, Action.TRANSITION_INTERNSHIP, {
    type: ResourceType.INTERNSHIP,
    studentId: internship.studentId,
    employerId: internship.employerId,
    facultyId: internship.student.program.facultyId,
  });
  await prisma.$transaction([
    prisma.internship.update({
      where: { id: internship.id },
      data: { employerSupervisorName: supervisorName },
    }),
    prisma.internshipEvent.create({
      data: {
        internshipId: internship.id,
        actorUserId: user.id,
        action: "EMPLOYER_SUPERVISOR_ASSIGNED",
        fromStatus: internship.status,
        toStatus: internship.status,
        comment: supervisorName,
      },
    }),
  ]);
}

export async function assignUniversitySupervisor(
  user: AuthzUser,
  internshipId: string,
  supervisorName: string,
): Promise<void> {
  if (user.role !== Role.DEPT) {
    throw new Error("Руководителя от вуза назначает кафедра или деканат");
  }
  const internship = await prisma.internship.findFirst({
    where: { id: internshipId, deletedAt: null },
    include: { student: { include: { program: true } } },
  });
  if (!internship) throw new Error("Кейс стажировки не найден");
  assertCan(user, Action.TRANSITION_INTERNSHIP, {
    type: ResourceType.INTERNSHIP,
    studentId: internship.studentId,
    employerId: internship.employerId,
    facultyId: internship.student.program.facultyId,
  });
  if (internship.status !== InternshipStatus.ASSIGNMENT) {
    throw new Error("Назначение руководителя доступно на этапе направления");
  }
  await prisma.$transaction([
    prisma.internship.update({
      where: { id: internship.id },
      data: { universitySupervisorName: supervisorName },
    }),
    prisma.internshipEvent.create({
      data: {
        internshipId: internship.id,
        actorUserId: user.id,
        action: "UNIVERSITY_SUPERVISOR_ASSIGNED",
        fromStatus: internship.status,
        toStatus: internship.status,
        comment: supervisorName,
      },
    }),
  ]);
}
