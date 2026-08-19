import {
  ApplicationStatus,
  InternshipStatus,
  InvitationStatus,
  Prisma,
  ProfileAccessContext,
  Role,
  VacancySource,
  VacancyStatus,
  VacancyType,
  WorkFormat,
  ResumeLocale,
  type StudentSkillOrigin,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import { calculateMatchScore } from "@/lib/matching/score";
import type { MatchResult } from "@/lib/matching/types";
import { prisma } from "@/lib/prisma";

export interface VacancyListItem {
  id: string;
  title: string;
  company: string;
  employerId: string;
  isPartner: boolean;
  type: VacancyType;
  city: string;
  workFormat: WorkFormat;
  salaryFromRub: number | null;
  salaryToRub: number | null;
  source: VacancySource;
  score: number;
  match: MatchResult;
  requiredSkills: string[];
  verifiedProfileSkills: {
    name: string;
    origin: StudentSkillOrigin;
  }[];
  deadline: Date | null;
  isSaved: boolean;
}

export interface VacancyFilters {
  type?: VacancyType;
  city?: string;
  workFormat?: WorkFormat;
  salaryFromRub?: number;
  employerId?: string;
  partnersOnly?: boolean;
  recommendedOnly?: boolean;
}

export interface VacancyFilterOptions {
  cities: string[];
  employers: { id: string; name: string }[];
}

function matchResultJson(match: MatchResult): Prisma.InputJsonObject {
  return {
    score: match.score,
    breakdown: { ...match.breakdown },
    matchedRequired: match.matchedRequired,
    missingRequired: match.missingRequired.map((item) => ({ ...item })),
    hint: match.hint,
  };
}

export interface StudentApplicationListItem {
  id: string;
  vacancyId: string;
  vacancyTitle: string;
  company: string;
  status: ApplicationStatus;
  statusChangedAt: Date;
  createdAt: Date;
}

export interface StudentInvitationListItem {
  id: string;
  vacancyTitle: string;
  company: string;
  message: string;
  status: InvitationStatus;
  createdAt: Date;
}

export async function listVacanciesForStudent(
  user: AuthzUser,
  filters: VacancyFilters = {},
): Promise<VacancyListItem[]> {
  if (!user.studentId) {
    throw new Error("У пользователя нет профиля студента");
  }
  assertCan(user, Action.READ_VACANCY, { type: ResourceType.VACANCY });
  const student = await prisma.student.findFirst({
    where: { id: user.studentId, deletedAt: null },
    include: {
      skills: { where: { deletedAt: null }, include: { skill: true } },
      languages: { where: { deletedAt: null } },
      projects: { where: { deletedAt: null } },
      internships: {
        where: { deletedAt: null },
        include: { vacancy: { include: { skills: true } } },
      },
    },
  });
  if (!student) {
    throw new Error("Профиль студента не найден");
  }
  const vacancies = await prisma.vacancy.findMany({
    where: {
      status: VacancyStatus.PUBLISHED,
      deletedAt: null,
      type: filters.type,
      city: filters.city ? { equals: filters.city } : undefined,
      workFormat: filters.workFormat,
      OR:
        filters.salaryFromRub === undefined
          ? undefined
          : [
              { salaryToRub: { gte: filters.salaryFromRub } },
              {
                salaryToRub: null,
                salaryFromRub: { gte: filters.salaryFromRub },
              },
            ],
      employerId: filters.employerId,
      employer: filters.partnersOnly ? { isPartner: true } : undefined,
    },
    include: {
      employer: true,
      skills: { where: { deletedAt: null }, include: { skill: true } },
      languages: { where: { deletedAt: null } },
      savedBy: {
        where: { studentId: user.studentId, deletedAt: null },
        select: { id: true },
      },
    },
    orderBy: { publishedAt: "desc" },
  });

  const studentInput = {
    gpa: Number(student.gpa),
    programId: student.programId,
    course: student.course,
    skills: student.skills.map((item) => ({
      skillId: item.skillId,
      name: item.skill.name,
      level: item.level,
    })),
    languages: student.languages.map((item) => ({
      language: item.language,
      level: item.level,
    })),
    projects: student.projects.map((item) => ({
      skillIds: item.skillIds,
      completed: true,
    })),
    internships: student.internships.map((item) => ({
      skillIds: item.vacancy.skills.map((skill) => skill.skillId),
      completed: item.status === InternshipStatus.COMPLETED,
    })),
  };
  const verifiedProfileSkills = student.skills
    .filter((item) => item.verifiedAt !== null)
    .map((item) => ({
      name: item.skill.name,
      origin: item.origin,
    }));
  const result = vacancies.map((vacancy) => {
    const match = calculateMatchScore(studentInput, {
      minGpa: vacancy.minGpa ? Number(vacancy.minGpa) : null,
      targetProgramIds: vacancy.targetProgramIds,
      targetCourses: vacancy.targetCourses,
      skills: vacancy.skills.map((item) => ({
        skillId: item.skillId,
        name: item.skill.name,
        minLevel: item.minLevel,
        isRequired: item.isRequired,
      })),
      languages: vacancy.languages.map((item) => ({
        language: item.language,
        level: item.minLevel,
      })),
    });
    return {
      id: vacancy.id,
      title: vacancy.title,
      company: vacancy.employer.name,
      employerId: vacancy.employerId,
      isPartner: vacancy.employer.isPartner,
      type: vacancy.type,
      city: vacancy.city,
      workFormat: vacancy.workFormat,
      salaryFromRub: vacancy.salaryFromRub,
      salaryToRub: vacancy.salaryToRub,
      source: vacancy.source,
      score: match.score,
      match,
      requiredSkills: vacancy.skills
        .filter((item) => item.isRequired)
        .map((item) => item.skill.name),
      verifiedProfileSkills,
      deadline: vacancy.deadline,
      isSaved: vacancy.savedBy.length > 0,
    };
  });
  await Promise.all(
    result.map((item) =>
      prisma.matchScoreCache.upsert({
        where: {
          vacancyId_studentId: {
            vacancyId: item.id,
            studentId: user.studentId!,
          },
        },
        update: {
          score: item.score,
          breakdownJson: matchResultJson(item.match),
          computedAt: new Date(),
          deletedAt: null,
        },
        create: {
          vacancyId: item.id,
          studentId: user.studentId!,
          score: item.score,
          breakdownJson: matchResultJson(item.match),
        },
      }),
    ),
  );
  return result
    .filter((item) => !filters.recommendedOnly || item.score >= 60)
    .sort((left, right) => right.score - left.score);
}

export async function vacancyFilterOptions(
  user: AuthzUser,
): Promise<VacancyFilterOptions> {
  assertCan(user, Action.READ_VACANCY, { type: ResourceType.VACANCY });
  const [cities, employers] = await Promise.all([
    prisma.vacancy.findMany({
      where: { status: VacancyStatus.PUBLISHED, deletedAt: null },
      select: { city: true },
      distinct: ["city"],
      orderBy: { city: "asc" },
    }),
    prisma.employer.findMany({
      where: {
        vacancies: {
          some: { status: VacancyStatus.PUBLISHED, deletedAt: null },
        },
        deletedAt: null,
      },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return { cities: cities.map((item) => item.city), employers };
}

export async function getVacancyForStudent(
  user: AuthzUser,
  vacancyId: string,
): Promise<
  VacancyListItem & {
    description: string;
    externalUrl: string | null;
    resumes: { id: string; title: string; locale: ResumeLocale }[];
    alreadyApplied: boolean;
  }
> {
  const vacancies = await listVacanciesForStudent(user);
  const listItem = vacancies.find((vacancy) => vacancy.id === vacancyId);
  if (!listItem || !user.studentId) {
    throw new Error("Вакансия не найдена");
  }
  const [vacancy, resumes, application] = await Promise.all([
    prisma.vacancy.findFirst({
      where: {
        id: vacancyId,
        status: VacancyStatus.PUBLISHED,
        deletedAt: null,
      },
      select: { description: true, externalUrl: true },
    }),
    prisma.resume.findMany({
      where: { studentId: user.studentId, deletedAt: null },
      select: { id: true, title: true, locale: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.application.findFirst({
      where: { studentId: user.studentId, vacancyId, deletedAt: null },
      select: { id: true },
    }),
  ]);
  if (!vacancy) {
    throw new Error("Вакансия не найдена");
  }
  await prisma.vacancyView.create({
    data: { vacancyId, studentId: user.studentId },
  });
  return {
    ...listItem,
    description: vacancy.description,
    externalUrl: vacancy.externalUrl,
    resumes,
    alreadyApplied: application !== null,
  };
}

export async function applyToVacancy(
  user: AuthzUser,
  input: { vacancyId: string; resumeId: string; coverLetter: string },
): Promise<string> {
  if (!user.studentId) {
    throw new Error("У пользователя нет профиля студента");
  }
  assertCan(user, Action.MANAGE_OWN_APPLICATION, {
    type: ResourceType.APPLICATION,
    studentId: user.studentId,
  });
  const [vacancy, resume] = await Promise.all([
    prisma.vacancy.findFirst({
      where: {
        id: input.vacancyId,
        status: VacancyStatus.PUBLISHED,
        deletedAt: null,
      },
    }),
    prisma.resume.findFirst({
      where: { id: input.resumeId, studentId: user.studentId, deletedAt: null },
    }),
  ]);
  if (!vacancy || vacancy.source !== VacancySource.PARTNER) {
    throw new Error(
      "Внутренний отклик доступен только на партнёрскую вакансию",
    );
  }
  if (!resume) {
    throw new Error("Резюме не найдено");
  }
  const application = await prisma.application.create({
    data: {
      vacancyId: vacancy.id,
      studentId: user.studentId,
      coverLetter: input.coverLetter,
      resumeId: resume.id,
      status: ApplicationStatus.NEW,
      statusChangedAt: new Date(),
    },
  });
  return application.id;
}

export async function toggleSavedVacancy(
  user: AuthzUser,
  vacancyId: string,
): Promise<boolean> {
  if (!user.studentId) {
    throw new Error("У пользователя нет профиля студента");
  }
  assertCan(user, Action.READ_VACANCY, { type: ResourceType.VACANCY });
  const existing = await prisma.savedVacancy.findFirst({
    where: { vacancyId, studentId: user.studentId, deletedAt: null },
  });
  if (existing) {
    await prisma.savedVacancy.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
    return false;
  }
  await prisma.savedVacancy.upsert({
    where: { vacancyId_studentId: { vacancyId, studentId: user.studentId } },
    update: { deletedAt: null },
    create: { vacancyId, studentId: user.studentId },
  });
  return true;
}

export async function listApplicationsForStudent(
  user: AuthzUser,
): Promise<StudentApplicationListItem[]> {
  if (!user.studentId) {
    throw new Error("У пользователя нет профиля студента");
  }
  assertCan(user, Action.MANAGE_OWN_APPLICATION, {
    type: ResourceType.APPLICATION,
    studentId: user.studentId,
  });
  const applications = await prisma.application.findMany({
    where: { studentId: user.studentId, deletedAt: null },
    include: { vacancy: { include: { employer: true } } },
    orderBy: { createdAt: "desc" },
  });
  return applications.map((application) => ({
    id: application.id,
    vacancyId: application.vacancyId,
    vacancyTitle: application.vacancy.title,
    company: application.vacancy.employer.name,
    status: application.status,
    statusChangedAt: application.statusChangedAt,
    createdAt: application.createdAt,
  }));
}

export async function listInvitationsForStudent(
  user: AuthzUser,
): Promise<StudentInvitationListItem[]> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.MANAGE_INVITATION, {
    type: ResourceType.INVITATION,
    studentId: user.studentId,
  });
  const invitations = await prisma.invitation.findMany({
    where: { studentId: user.studentId, deletedAt: null },
    include: { vacancy: true, employer: true },
    orderBy: { createdAt: "desc" },
  });
  return invitations.map((invitation) => ({
    id: invitation.id,
    vacancyTitle: invitation.vacancy.title,
    company: invitation.employer.name,
    message: invitation.message,
    status: invitation.status,
    createdAt: invitation.createdAt,
  }));
}

export async function respondToInvitation(
  user: AuthzUser,
  invitationId: string,
  accepted: boolean,
): Promise<void> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.MANAGE_INVITATION, {
    type: ResourceType.INVITATION,
    studentId: user.studentId,
  });
  const invitation = await prisma.invitation.findFirst({
    where: {
      id: invitationId,
      studentId: user.studentId,
      status: InvitationStatus.SENT,
      deletedAt: null,
    },
  });
  if (!invitation) throw new Error("Активное приглашение не найдено");
  await prisma.$transaction(async (transaction) => {
    await transaction.invitation.update({
      where: { id: invitation.id },
      data: {
        status: accepted
          ? InvitationStatus.ACCEPTED
          : InvitationStatus.DECLINED,
      },
    });
    if (accepted) {
      await transaction.profileAccessLog.create({
        data: {
          studentId: user.studentId!,
          viewerUserId: null,
          viewerRole: Role.EMPLOYER,
          employerId: invitation.employerId,
          sections: ["contacts"],
          context: ProfileAccessContext.INVITATION,
        },
      });
    }
  });
}
