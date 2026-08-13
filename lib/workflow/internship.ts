import { InternshipDocumentType, InternshipStatus, Role } from "@prisma/client";

export interface TransitionDefinition {
  from: InternshipStatus;
  to: InternshipStatus;
  roles: readonly Role[];
  requiredDocuments: readonly InternshipDocumentType[];
  slaBusinessDays: number | null;
  systemOnly?: boolean;
}

export const TRANSITIONS: readonly TransitionDefinition[] = [
  {
    from: InternshipStatus.DRAFT,
    to: InternshipStatus.SUBMITTED,
    roles: [Role.STUDENT],
    requiredDocuments: [InternshipDocumentType.APPLICATION],
    slaBusinessDays: null,
  },
  {
    from: InternshipStatus.SUBMITTED,
    to: InternshipStatus.DEPT_REVIEW,
    roles: [],
    requiredDocuments: [InternshipDocumentType.APPLICATION],
    slaBusinessDays: 3,
    systemOnly: true,
  },
  {
    from: InternshipStatus.DEPT_REVIEW,
    to: InternshipStatus.CONTRACT,
    roles: [Role.DEPT],
    requiredDocuments: [
      InternshipDocumentType.APPLICATION,
      InternshipDocumentType.DEPT_APPROVAL,
    ],
    slaBusinessDays: 5,
  },
  {
    from: InternshipStatus.CONTRACT,
    to: InternshipStatus.ASSIGNMENT,
    roles: [Role.CAREER, Role.EMPLOYER],
    requiredDocuments: [InternshipDocumentType.CONTRACT],
    slaBusinessDays: 2,
  },
  {
    from: InternshipStatus.ASSIGNMENT,
    to: InternshipStatus.IN_PROGRESS,
    roles: [Role.DEPT],
    requiredDocuments: [InternshipDocumentType.ASSIGNMENT],
    slaBusinessDays: null,
  },
  {
    from: InternshipStatus.IN_PROGRESS,
    to: InternshipStatus.REPORT,
    roles: [Role.STUDENT],
    requiredDocuments: [],
    slaBusinessDays: 5,
  },
  {
    from: InternshipStatus.REPORT,
    to: InternshipStatus.EVALUATION,
    roles: [Role.STUDENT],
    requiredDocuments: [InternshipDocumentType.REPORT],
    slaBusinessDays: 5,
  },
  {
    from: InternshipStatus.EVALUATION,
    to: InternshipStatus.COMPLETED,
    roles: [Role.ADMIN],
    requiredDocuments: [InternshipDocumentType.EVALUATION],
    slaBusinessDays: null,
    systemOnly: true,
  },
] as const;

export interface TransitionValidationInput {
  currentStatus: InternshipStatus;
  targetStatus: InternshipStatus;
  actorRole: Role | "SYSTEM";
  signedDocuments: readonly InternshipDocumentType[];
  comment?: string | null;
}

export class InternshipTransitionError extends Error {
  public readonly statusCode = 422;

  public constructor(message: string) {
    super(message);
    this.name = "InternshipTransitionError";
  }
}

export function findTransition(
  from: InternshipStatus,
  to: InternshipStatus,
): TransitionDefinition | undefined {
  return TRANSITIONS.find(
    (transition) => transition.from === from && transition.to === to,
  );
}

export function validateTransition(
  input: TransitionValidationInput,
): TransitionDefinition {
  if (input.targetStatus === InternshipStatus.CANCELLED) {
    const terminalStatuses: readonly InternshipStatus[] = [
      InternshipStatus.COMPLETED,
      InternshipStatus.REJECTED,
      InternshipStatus.CANCELLED,
    ];
    const cancellationRoles: readonly Role[] = [
      Role.STUDENT,
      Role.CAREER,
      Role.ADMIN,
    ];
    if (terminalStatuses.includes(input.currentStatus)) {
      throw new InternshipTransitionError("Завершённый кейс нельзя отменить");
    }
    if (
      input.actorRole === "SYSTEM" ||
      !cancellationRoles.includes(input.actorRole)
    ) {
      throw new InternshipTransitionError("Роль не может отменить кейс");
    }
    if (!input.comment?.trim()) {
      throw new InternshipTransitionError("Для отмены обязателен комментарий");
    }
    return {
      from: input.currentStatus,
      to: InternshipStatus.CANCELLED,
      roles: [input.actorRole],
      requiredDocuments: [],
      slaBusinessDays: null,
    };
  }

  if (input.targetStatus === InternshipStatus.REJECTED) {
    if (input.actorRole === Role.STUDENT || input.actorRole === "SYSTEM") {
      throw new InternshipTransitionError(
        "Студент и система не могут отклонить заявку",
      );
    }
    if (!input.comment?.trim()) {
      throw new InternshipTransitionError(
        "Для отклонения обязателен комментарий",
      );
    }
    return {
      from: input.currentStatus,
      to: InternshipStatus.REJECTED,
      roles: [input.actorRole],
      requiredDocuments: [],
      slaBusinessDays: null,
    };
  }

  if (
    input.currentStatus === InternshipStatus.REJECTED &&
    input.targetStatus === InternshipStatus.DRAFT
  ) {
    if (input.actorRole !== Role.STUDENT) {
      throw new InternshipTransitionError(
        "Вернуть отклонённую заявку в черновик может только студент",
      );
    }
    return {
      from: InternshipStatus.REJECTED,
      to: InternshipStatus.DRAFT,
      roles: [Role.STUDENT],
      requiredDocuments: [],
      slaBusinessDays: null,
    };
  }

  const transition = findTransition(input.currentStatus, input.targetStatus);
  if (!transition) {
    throw new InternshipTransitionError(
      `Переход ${input.currentStatus} → ${input.targetStatus} не разрешён`,
    );
  }

  if (transition.systemOnly && input.actorRole !== "SYSTEM") {
    throw new InternshipTransitionError(
      "Завершение кейса выполняется системой после оценки",
    );
  }

  if (
    !transition.systemOnly &&
    (input.actorRole === "SYSTEM" ||
      !transition.roles.includes(input.actorRole))
  ) {
    throw new InternshipTransitionError("Роль не может выполнить этот переход");
  }

  const missingDocument = transition.requiredDocuments.find(
    (type) => !input.signedDocuments.includes(type),
  );
  if (missingDocument) {
    throw new InternshipTransitionError(
      `Перед переходом требуется подписанный документ ${missingDocument}`,
    );
  }

  return transition;
}

export function addBusinessDays(from: Date, days: number): Date {
  const result = new Date(from);
  let remaining = days;
  while (remaining > 0) {
    result.setDate(result.getDate() + 1);
    const weekday = result.getDay();
    if (weekday !== 0 && weekday !== 6) {
      remaining -= 1;
    }
  }
  return result;
}
