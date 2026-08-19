import {
  EmployerStatus,
  SkillCandidateSourceType,
  SkillCandidateStatus,
  SkillCategory,
  Role,
  VacancySource,
  VacancyStatus,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import { profileCompletion } from "@/lib/metrics/calculations";
import { prisma } from "@/lib/prisma";

type ModerationStatus =
  typeof VacancyStatus.PUBLISHED | typeof VacancyStatus.ARCHIVED;

export async function officeStudents(
  user: AuthzUser,
  query?: string,
): Promise<
  {
    id: string;
    extId1C: string;
    name: string;
    faculty: string;
    program: string;
    course: number;
    gpa: number;
    completion: number;
    resumes: number;
    lastLoginAt: Date | null;
  }[]
> {
  assertCan(user, Action.READ_STUDENT_PROFILE, { type: ResourceType.PROFILE });
  const students = await prisma.student.findMany({
    where: {
      deletedAt: null,
      program: { isPilot: true, facultyId: user.facultyId ?? undefined },
      OR: query
        ? [
            { extId1C: { contains: query, mode: "insensitive" } },
            { firstName: { contains: query, mode: "insensitive" } },
            { lastName: { contains: query, mode: "insensitive" } },
            { program: { title: { contains: query, mode: "insensitive" } } },
          ]
        : undefined,
    },
    include: {
      user: true,
      program: { include: { faculty: true } },
      skills: { where: { deletedAt: null } },
      projects: { where: { deletedAt: null } },
      languages: { where: { deletedAt: null } },
      achievements: { where: { deletedAt: null } },
      resumes: { where: { deletedAt: null } },
    },
    take: 320,
    orderBy: [{ programId: "asc" }, { lastName: "asc" }],
  });
  return students.map((student) => ({
    id: student.id,
    extId1C: student.extId1C,
    name: `${student.lastName} ${student.firstName}`,
    faculty: student.program.faculty.name,
    program: student.program.title,
    course: student.course,
    gpa: Number(student.gpa),
    completion: profileCompletion({
      educationPresent: true,
      skillCount: student.skills.length,
      projectCount: student.projects.length,
      languageCount: student.languages.length,
      achievementCount: student.achievements.length,
      resumeCount: student.resumes.length,
    }),
    resumes: student.resumes.length,
    lastLoginAt: student.user.lastLoginAt,
  }));
}
export async function officeEmployers(user: AuthzUser): Promise<
  {
    id: string;
    name: string;
    inn: string;
    status: EmployerStatus;
    partner: boolean;
    vacancies: number;
  }[]
> {
  assertCan(user, Action.MANAGE_EMPLOYERS, { type: ResourceType.EMPLOYER });
  const employers = await prisma.employer.findMany({
    where: { deletedAt: null },
    include: { vacancies: { where: { deletedAt: null } } },
    orderBy: { name: "asc" },
  });
  return employers.map((item) => ({
    id: item.id,
    name: item.name,
    inn: item.inn,
    status: item.status,
    partner: item.isPartner,
    vacancies: item.vacancies.length,
  }));
}
export async function moderateEmployer(
  user: AuthzUser,
  id: string,
  status: EmployerStatus,
): Promise<void> {
  assertCan(user, Action.MANAGE_EMPLOYERS, { type: ResourceType.EMPLOYER });
  await prisma.employer.update({
    where: { id },
    data: { status, isPartner: status === EmployerStatus.ACTIVE },
  });
}
export async function officeVacanciesForModeration(user: AuthzUser): Promise<
  {
    id: string;
    title: string;
    employer: string;
    status: VacancyStatus;
    createdAt: Date;
  }[]
> {
  assertCan(user, Action.MANAGE_VACANCY_MODERATION, {
    type: ResourceType.VACANCY,
  });
  const vacancies = await prisma.vacancy.findMany({
    where: {
      deletedAt: null,
      source: VacancySource.PARTNER,
      status: VacancyStatus.MODERATION,
    },
    include: { employer: true },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  return vacancies.map((vacancy) => ({
    id: vacancy.id,
    title: vacancy.title,
    employer: vacancy.employer.name,
    status: vacancy.status,
    createdAt: vacancy.createdAt,
  }));
}
export async function moderateVacancy(
  user: AuthzUser,
  id: string,
  status: ModerationStatus,
): Promise<void> {
  assertCan(user, Action.MANAGE_VACANCY_MODERATION, {
    type: ResourceType.VACANCY,
  });
  await prisma.vacancy.update({
    where: { id },
    data: {
      status,
      publishedAt: status === VacancyStatus.PUBLISHED ? new Date() : null,
    },
  });
}
export async function officeSkills(user: AuthzUser, query?: string): Promise<{
  skills: {
    id: string;
    name: string;
    category: SkillCategory;
    aliases: string[];
    active: boolean;
  }[];
  candidates: {
    id: string;
    rawText: string;
    sourceType: SkillCandidateSourceType;
    sourceId: string;
  }[];
}> {
  assertCan(user, Action.MANAGE_SKILLS, { type: ResourceType.SKILL });
  const [skills, candidates] = await Promise.all([
    prisma.skill.findMany({
      where: { deletedAt: null },
      orderBy: { name: "asc" },
      take: 200,
    }),
    prisma.skillCandidate.findMany({
      where: { status: SkillCandidateStatus.NEW, deletedAt: null },
      orderBy: { createdAt: "asc" },
      take: 50,
    }),
  ]);
  const normalizedQuery = query?.trim().toLocaleLowerCase("ru-RU");
  const visibleSkills = normalizedQuery
    ? skills.filter(
        (skill) =>
          skill.name.toLocaleLowerCase("ru-RU").includes(normalizedQuery) ||
          skill.aliases.some((alias) =>
            alias.toLocaleLowerCase("ru-RU").includes(normalizedQuery),
          ),
      )
    : skills;
  return {
    skills: visibleSkills.map((skill) => ({
      id: skill.id,
      name: skill.name,
      category: skill.category,
      aliases: skill.aliases,
      active: skill.isActive,
    })),
    candidates: candidates.map((candidate) => ({
      id: candidate.id,
      rawText: candidate.rawText,
      sourceType: candidate.sourceType,
      sourceId: candidate.sourceId,
    })),
  };
}
export async function createSkill(
  user: AuthzUser,
  name: string,
  category: SkillCategory,
  aliases: string[],
): Promise<void> {
  assertCan(user, Action.MANAGE_SKILLS, { type: ResourceType.SKILL });
  await prisma.skill.create({
    data: { name, category, aliases, isActive: true },
  });
}
export async function updateSkill(
  user: AuthzUser,
  id: string,
  input: {
    name: string;
    category: SkillCategory;
    aliases: string[];
    isActive: boolean;
  },
): Promise<void> {
  assertCan(user, Action.MANAGE_SKILLS, { type: ResourceType.SKILL });
  await prisma.skill.update({ where: { id }, data: input });
}
export async function mapSkillCandidate(
  user: AuthzUser,
  candidateId: string,
  skillId: string,
): Promise<void> {
  assertCan(user, Action.MANAGE_SKILLS, { type: ResourceType.SKILL });
  await prisma.skillCandidate.update({
    where: { id: candidateId },
    data: { status: SkillCandidateStatus.MAPPED, mappedSkillId: skillId },
  });
}
export async function rejectSkillCandidate(
  user: AuthzUser,
  candidateId: string,
): Promise<void> {
  assertCan(user, Action.MANAGE_SKILLS, { type: ResourceType.SKILL });
  await prisma.skillCandidate.update({
    where: { id: candidateId },
    data: { status: SkillCandidateStatus.REJECTED, mappedSkillId: null },
  });
}
export async function officeNorms(user: AuthzUser): Promise<
  {
    id: string;
    code: string;
    title: string;
    minutes: number;
    measuredAt: Date;
    comment: string;
  }[]
> {
  assertCan(user, Action.MANAGE_NORMS, { type: ResourceType.LABOR_NORM });
  const norms = await prisma.laborNorm.findMany({
    where: { deletedAt: null },
    orderBy: { operationCode: "asc" },
  });
  return norms.map((item) => ({
    id: item.id,
    code: item.operationCode,
    title: item.title,
    minutes: item.baselineMinutes,
    measuredAt: item.measuredAt,
    comment: item.comment,
  }));
}
export async function updateNorm(
  user: AuthzUser,
  id: string,
  minutes: number,
  comment: string,
): Promise<void> {
  assertCan(user, Action.MANAGE_NORMS, { type: ResourceType.LABOR_NORM });
  await prisma.laborNorm.update({
    where: { id },
    data: { baselineMinutes: minutes, measuredAt: new Date(), comment },
  });
}
interface AdminStudentIdentity {
  displayName: string;
  faculty: string;
  maskedExtId1C: string;
  program: string;
}

interface AdminUserItem {
  active: boolean;
  createdAt: Date;
  email: string;
  id: string;
  lastLoginAt: Date | null;
  role: Role;
  student: AdminStudentIdentity | null;
}

export interface AdminUsersPage {
  items: AdminUserItem[];
  page: number;
  total: number;
  totalPages: number;
}

function maskExternalStudentId(value: string): string {
  const separatorIndex = value.lastIndexOf("-");
  const prefix = separatorIndex >= 0 ? value.slice(0, separatorIndex + 1) : "";
  const identifier = separatorIndex >= 0 ? value.slice(separatorIndex + 1) : value;
  if (identifier.length <= 2) {
    return `${prefix}${"•".repeat(identifier.length)}`;
  }
  return `${prefix}${"•".repeat(Math.max(3, identifier.length - 2))}${identifier.slice(-2)}`;
}

export async function adminUsers(
  user: AuthzUser,
  requestedPage = 1,
  pageSize = 50,
): Promise<AdminUsersPage> {
  assertCan(user, Action.MANAGE_USERS, { type: ResourceType.USER });
  const total = await prisma.user.count({ where: { deletedAt: null } });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true,
      student: {
        select: {
          deletedAt: true,
          extId1C: true,
          firstName: true,
          lastName: true,
          middleName: true,
          program: {
            select: {
              title: true,
              faculty: { select: { name: true } },
            },
          },
        },
      },
    },
    orderBy: [{ role: "asc" }, { email: "asc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });
  return {
    items: users.map((item) => ({
      id: item.id,
      email: item.email,
      role: item.role,
      active: item.isActive,
      createdAt: item.createdAt,
      lastLoginAt: item.lastLoginAt,
      student:
        item.student && item.student.deletedAt === null
          ? {
              displayName: [
                item.student.lastName,
                item.student.firstName,
                item.student.middleName,
              ]
                .filter((part): part is string => Boolean(part))
                .join(" "),
              faculty: item.student.program.faculty.name,
              maskedExtId1C: maskExternalStudentId(item.student.extId1C),
              program: item.student.program.title,
            }
          : null,
    })),
    page,
    total,
    totalPages,
  };
}

export async function studentSyncHistory(
  user: AuthzUser,
  extId1C: string,
): Promise<
  {
    field: string;
    oldValue: string | null;
    newValue: string | null;
    createdAt: Date;
  }[]
> {
  assertCan(user, Action.RUN_INTEGRATION, { type: ResourceType.INTEGRATION });
  return prisma.studentSyncChange.findMany({
    where: {
      student: { extId1C, deletedAt: null },
      deletedAt: null,
    },
    select: {
      field: true,
      oldValue: true,
      newValue: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}
export async function setUserActive(
  user: AuthzUser,
  targetUserId: string,
  active: boolean,
): Promise<void> {
  assertCan(user, Action.MANAGE_USERS, { type: ResourceType.USER });
  if (user.id === targetUserId && !active)
    throw new Error("Нельзя отключить собственную учётную запись");
  const result = await prisma.user.updateMany({
    where: { id: targetUserId, deletedAt: null },
    data: { isActive: active },
  });
  if (result.count !== 1) throw new Error("Пользователь не найден");
}
