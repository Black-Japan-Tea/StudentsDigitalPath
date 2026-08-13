import {
  InternshipDocumentStatus,
  InternshipDocumentType,
  InternshipStatus,
  Role,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

export interface InternshipListItem {
  id: string;
  positionTitle: string;
  studentName: string;
  employerName: string;
  facultyName: string;
  status: InternshipStatus;
  currentStepIndex: number;
  slaDueAt: Date | null;
  overdue: boolean;
  dateFrom: Date;
  dateTo: Date;
}
export interface InternshipDetails extends InternshipListItem {
  universitySupervisorName: string | null;
  employerSupervisorName: string | null;
  documents: {
    id: string;
    type: InternshipDocumentType;
    status: InternshipDocumentStatus;
    signedAt: Date | null;
    signatureHash: string | null;
    fileReady: boolean;
  }[];
  events: {
    id: string;
    action: string;
    fromStatus: InternshipStatus | null;
    toStatus: InternshipStatus;
    comment: string | null;
    at: Date;
    actor: string;
  }[];
  vacancySkills: { id: string; name: string }[];
}
export interface InternshipFilters {
  status?: InternshipStatus;
  facultyId?: string;
  employerId?: string;
}

function allowedWhere(user: AuthzUser): object {
  if (user.role === Role.STUDENT) return { studentId: user.studentId };
  if (user.role === Role.EMPLOYER) return { employerId: user.employerId };
  if (user.role === Role.DEPT)
    return { student: { program: { facultyId: user.facultyId } } };
  return {};
}
function isTerminal(status: InternshipStatus): boolean {
  const terminal: readonly InternshipStatus[] = [
    InternshipStatus.COMPLETED,
    InternshipStatus.CANCELLED,
    InternshipStatus.REJECTED,
  ];
  return terminal.includes(status);
}

export async function listInternships(
  user: AuthzUser,
  filters: InternshipFilters = {},
): Promise<InternshipListItem[]> {
  assertCan(user, Action.READ_INTERNSHIP, { type: ResourceType.INTERNSHIP });
  const items = await prisma.internship.findMany({
    where: {
      ...allowedWhere(user),
      status: filters.status,
      employerId: filters.employerId,
      student: filters.facultyId
        ? { program: { facultyId: filters.facultyId } }
        : undefined,
      deletedAt: null,
    },
    include: {
      student: { include: { program: { include: { faculty: true } } } },
      employer: true,
    },
    orderBy: [{ slaDueAt: "asc" }, { updatedAt: "desc" }],
  });
  const now = Date.now();
  return items.map((item) => ({
    id: item.id,
    positionTitle: item.positionTitle,
    studentName: `${item.student.lastName} ${item.student.firstName}`,
    employerName: item.employer.name,
    facultyName: item.student.program.faculty.name,
    status: item.status,
    currentStepIndex: item.currentStepIndex,
    slaDueAt: item.slaDueAt,
    overdue:
      item.slaDueAt !== null &&
      item.slaDueAt.getTime() < now &&
      !isTerminal(item.status),
    dateFrom: item.dateFrom,
    dateTo: item.dateTo,
  }));
}

export async function getInternshipDetails(
  user: AuthzUser,
  id: string,
): Promise<InternshipDetails> {
  const internship = await prisma.internship.findFirst({
    where: { id, ...allowedWhere(user), deletedAt: null },
    include: {
      student: { include: { program: { include: { faculty: true } } } },
      employer: true,
      vacancy: { include: { skills: { include: { skill: true } } } },
      documents: { where: { deletedAt: null }, orderBy: { type: "asc" } },
      events: {
        where: { deletedAt: null },
        include: { actor: { include: { staffProfile: true } } },
        orderBy: { at: "desc" },
      },
    },
  });
  if (!internship) throw new Error("Кейс стажировки не найден");
  assertCan(user, Action.READ_INTERNSHIP, {
    type: ResourceType.INTERNSHIP,
    studentId: internship.studentId,
    employerId: internship.employerId,
    facultyId: internship.student.program.facultyId,
  });
  return {
    id: internship.id,
    positionTitle: internship.positionTitle,
    studentName: `${internship.student.lastName} ${internship.student.firstName}`,
    employerName: internship.employer.name,
    facultyName: internship.student.program.faculty.name,
    status: internship.status,
    currentStepIndex: internship.currentStepIndex,
    slaDueAt: internship.slaDueAt,
    overdue:
      internship.slaDueAt !== null &&
      internship.slaDueAt.getTime() < Date.now() &&
      !isTerminal(internship.status),
    dateFrom: internship.dateFrom,
    dateTo: internship.dateTo,
    universitySupervisorName: internship.universitySupervisorName,
    employerSupervisorName: internship.employerSupervisorName,
    documents: internship.documents.map((item) => ({
      id: item.id,
      type: item.type,
      status: item.status,
      signedAt: item.signedAt,
      signatureHash: item.signatureHash,
      fileReady: item.filePath !== null,
    })),
    events: internship.events.map((item) => ({
      id: item.id,
      action: item.action,
      fromStatus: item.fromStatus,
      toStatus: item.toStatus,
      comment: item.comment,
      at: item.at,
      actor:
        item.actor?.staffProfile?.fullName ?? item.actor?.email ?? "Система",
    })),
    vacancySkills: internship.vacancy.skills.map((item) => ({
      id: item.skillId,
      name: item.skill.name,
    })),
  };
}
export async function listInbox(
  user: AuthzUser,
): Promise<InternshipListItem[]> {
  const statusByRole: Partial<Record<Role, InternshipStatus[]>> = {
    [Role.DEPT]: [InternshipStatus.DEPT_REVIEW, InternshipStatus.ASSIGNMENT],
    [Role.CAREER]: [InternshipStatus.CONTRACT],
    [Role.ADMIN]: [
      InternshipStatus.DEPT_REVIEW,
      InternshipStatus.CONTRACT,
      InternshipStatus.ASSIGNMENT,
    ],
  };
  const statuses = statusByRole[user.role] ?? [];
  const all = await listInternships(user);
  return all.filter((item) => statuses.includes(item.status));
}
export async function internshipFilterOptions(user: AuthzUser): Promise<{
  faculties: { id: string; name: string }[];
  employers: { id: string; name: string }[];
}> {
  assertCan(user, Action.READ_INTERNSHIP, { type: ResourceType.INTERNSHIP });
  const [faculties, employers] = await Promise.all([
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
  return { faculties, employers };
}

export async function getInternshipDocument(
  user: AuthzUser,
  internshipId: string,
  documentId: string,
): Promise<{ type: string; filePath: string }> {
  const internship = await prisma.internship.findFirst({
    where: { id: internshipId, ...allowedWhere(user), deletedAt: null },
    include: {
      student: { include: { program: true } },
      documents: {
        where: { id: documentId, deletedAt: null },
        select: { type: true, filePath: true },
      },
    },
  });
  const document = internship?.documents[0];
  if (!internship || !document?.filePath) throw new Error("Документ не найден");
  assertCan(user, Action.READ_INTERNSHIP, {
    type: ResourceType.INTERNSHIP,
    studentId: internship.studentId,
    employerId: internship.employerId,
    facultyId: internship.student.program.facultyId,
  });
  return { type: document.type, filePath: document.filePath };
}
