import {
  EmploymentType,
  PrivacyMode,
  Prisma,
  VacancySource,
  VacancyStatus,
  VacancyType,
  WorkFormat,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import {
  privacySectionsFromUnknown,
  sectionIsVisible,
} from "@/lib/privacy/filter";
import { prisma } from "@/lib/prisma";

export interface VacancyDraftInput {
  title: string;
  type: VacancyType;
  description: string;
  city: string;
  workFormat: WorkFormat;
  salaryFromRub?: number;
  salaryToRub?: number;
  minGpa?: number;
  targetProgramIds: string[];
  targetCourses: number[];
  seats: number;
  skills: { skillId: string; isRequired: boolean; minLevel: number }[];
}
export async function vacancyFormOptions(user: AuthzUser): Promise<{
  programs: { id: string; title: string; code: string }[];
  skills: { id: string; name: string }[];
}> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.MANAGE_OWN_VACANCY, {
    type: ResourceType.VACANCY,
    employerId: user.employerId,
  });
  const [programs, skills] = await Promise.all([
    prisma.program.findMany({
      where: { isPilot: true, deletedAt: null },
      select: { id: true, title: true, code: true },
      orderBy: { code: "asc" },
    }),
    prisma.skill.findMany({
      where: { isActive: true, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
      take: 200,
    }),
  ]);
  return { programs, skills };
}
export async function createEmployerVacancy(
  user: AuthzUser,
  input: VacancyDraftInput,
): Promise<string> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  const employerId = user.employerId;
  assertCan(user, Action.MANAGE_OWN_VACANCY, {
    type: ResourceType.VACANCY,
    employerId,
  });
  const vacancy = await prisma.vacancy.create({
    data: {
      employerId,
      title: input.title,
      type: input.type,
      description: input.description,
      city: input.city,
      workFormat: input.workFormat,
      salaryFromRub: input.salaryFromRub,
      salaryToRub: input.salaryToRub,
      employment: EmploymentType.PART_TIME,
      minGpa:
        input.minGpa === undefined ? null : new Prisma.Decimal(input.minGpa),
      targetProgramIds: input.targetProgramIds,
      targetCourses: input.targetCourses,
      seats: input.seats,
      status: VacancyStatus.MODERATION,
      source: VacancySource.PARTNER,
      skills: { create: input.skills },
    },
  });
  return vacancy.id;
}
export async function candidateAudienceCount(
  user: AuthzUser,
  input: Pick<
    VacancyDraftInput,
    "minGpa" | "targetProgramIds" | "targetCourses" | "skills"
  >,
): Promise<number> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.MANAGE_OWN_VACANCY, {
    type: ResourceType.VACANCY,
    employerId: user.employerId,
  });
  const students = await prisma.student.findMany({
    where: {
      deletedAt: null,
      program: { isPilot: true, deletedAt: null },
      privacySettings: { mode: { not: PrivacyMode.PRIVATE }, deletedAt: null },
    },
    select: {
      gpa: true,
      course: true,
      programId: true,
      privacySettings: { select: { mode: true, sections: true } },
      skills: {
        where: { deletedAt: null },
        select: { skillId: true, level: true },
      },
    },
  });
  const requiredSkills = input.skills.filter((skill) => skill.isRequired);
  return students.filter((student) => {
    const privacy = student.privacySettings;
    if (!privacy) return false;
    const state = {
      mode: privacy.mode,
      sections: privacySectionsFromUnknown(privacy.sections),
    };
    if (
      input.minGpa !== undefined &&
      (!sectionIsVisible(state, "gpa", "partners") ||
        Number(student.gpa) < input.minGpa)
    )
      return false;
    if (
      (input.targetProgramIds.length > 0 || input.targetCourses.length > 0) &&
      !sectionIsVisible(state, "program", "partners")
    )
      return false;
    if (
      input.targetProgramIds.length > 0 &&
      !input.targetProgramIds.includes(student.programId)
    )
      return false;
    if (
      input.targetCourses.length > 0 &&
      !input.targetCourses.includes(student.course)
    )
      return false;
    if (
      requiredSkills.length > 0 &&
      !sectionIsVisible(state, "skills", "partners")
    )
      return false;
    return requiredSkills.every((required) =>
      student.skills.some(
        (skill) =>
          skill.skillId === required.skillId &&
          skill.level >= required.minLevel,
      ),
    );
  }).length;
}
export async function getEmployerVacancy(
  user: AuthzUser,
  id: string,
): Promise<{
  id: string;
  title: string;
  description: string;
  status: VacancyStatus;
  city: string;
  workFormat: WorkFormat;
  minGpa: number | null;
  skills: { name: string; required: boolean; minLevel: number }[];
}> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.MANAGE_OWN_VACANCY, {
    type: ResourceType.VACANCY,
    employerId: user.employerId,
  });
  const vacancy = await prisma.vacancy.findFirst({
    where: { id, employerId: user.employerId, deletedAt: null },
    include: { skills: { include: { skill: true } } },
  });
  if (!vacancy) throw new Error("Вакансия не найдена");
  return {
    id: vacancy.id,
    title: vacancy.title,
    description: vacancy.description,
    status: vacancy.status,
    city: vacancy.city,
    workFormat: vacancy.workFormat,
    minGpa: vacancy.minGpa ? Number(vacancy.minGpa) : null,
    skills: vacancy.skills.map((item) => ({
      name: item.skill.name,
      required: item.isRequired,
      minLevel: item.minLevel,
    })),
  };
}
export async function updateEmployerVacancy(
  user: AuthzUser,
  id: string,
  input: {
    title: string;
    description: string;
    city: string;
    workFormat: WorkFormat;
    minGpa?: number;
  },
): Promise<void> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.MANAGE_OWN_VACANCY, {
    type: ResourceType.VACANCY,
    employerId: user.employerId,
  });
  const vacancy = await prisma.vacancy.findFirst({
    where: { id, employerId: user.employerId, deletedAt: null },
  });
  if (!vacancy) throw new Error("Вакансия не найдена");
  await prisma.$transaction([
    prisma.vacancy.update({
      where: { id },
      data: {
        title: input.title,
        description: input.description,
        city: input.city,
        workFormat: input.workFormat,
        minGpa:
          input.minGpa === undefined ? null : new Prisma.Decimal(input.minGpa),
        status: VacancyStatus.MODERATION,
        publishedAt: null,
      },
    }),
    prisma.matchScoreCache.updateMany({
      where: { vacancyId: id, deletedAt: null },
      data: { deletedAt: new Date() },
    }),
  ]);
}
export async function archiveEmployerVacancy(
  user: AuthzUser,
  id: string,
): Promise<void> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.MANAGE_OWN_VACANCY, {
    type: ResourceType.VACANCY,
    employerId: user.employerId,
  });
  const vacancy = await prisma.vacancy.findFirst({
    where: { id, employerId: user.employerId, deletedAt: null },
  });
  if (!vacancy) throw new Error("Вакансия не найдена");
  await prisma.vacancy.update({
    where: { id },
    data: { status: VacancyStatus.ARCHIVED, publishedAt: null },
  });
}
