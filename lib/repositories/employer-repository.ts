import {
  ApplicationStatus,
  InternshipStatus,
  InvitationStatus,
  PrivacyMode,
  ProfileAccessContext,
  VacancyStatus,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import { calculateMatchScore } from "@/lib/matching/score";
import {
  filterStudentProfile,
  privacySectionsFromUnknown,
} from "@/lib/privacy/filter";
import type {
  StudentProfileData,
  VisibleStudentProfile,
} from "@/lib/privacy/types";
import { prisma } from "@/lib/prisma";

export interface EmployerVacancyItem {
  id: string;
  title: string;
  status: VacancyStatus;
  views: number;
  applications: number;
  publishedAt: Date | null;
}

export interface CandidateListItem {
  id: string;
  displayName: string;
  program: string;
  course: number | null;
  groupCode: string;
  gpa: number | null;
  skills: string[];
  languages: string[];
  score: number;
  anonymous: boolean;
  hidden: boolean;
}

export interface CandidateFilters {
  skill?: string;
  minGpa?: number;
  course?: number;
  programId?: string;
  language?: string;
  discipline?: string;
  vacancyId?: string;
  sort?: "score" | "gpa";
}

export async function listEmployerVacancies(
  user: AuthzUser,
): Promise<EmployerVacancyItem[]> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.MANAGE_OWN_VACANCY, {
    type: ResourceType.VACANCY,
    employerId: user.employerId,
  });
  const vacancies = await prisma.vacancy.findMany({
    where: { employerId: user.employerId, deletedAt: null },
    include: {
      _count: {
        select: {
          views: { where: { deletedAt: null } },
          applications: { where: { deletedAt: null } },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });
  return vacancies.map((item) => ({
    id: item.id,
    title: item.title,
    status: item.status,
    views: item._count.views,
    applications: item._count.applications,
    publishedAt: item.publishedAt,
  }));
}

export async function listCandidates(
  user: AuthzUser,
  filters: CandidateFilters,
): Promise<CandidateListItem[]> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.SEARCH_CANDIDATES, { type: ResourceType.PROFILE });
  const vacancy = filters.vacancyId
    ? await prisma.vacancy.findFirst({
        where: {
          id: filters.vacancyId,
          employerId: user.employerId,
          deletedAt: null,
        },
        include: {
          skills: { include: { skill: true }, where: { deletedAt: null } },
          languages: { where: { deletedAt: null } },
        },
      })
    : await prisma.vacancy.findFirst({
        where: {
          employerId: user.employerId,
          status: VacancyStatus.PUBLISHED,
          deletedAt: null,
        },
        include: {
          skills: { include: { skill: true }, where: { deletedAt: null } },
          languages: { where: { deletedAt: null } },
        },
        orderBy: { publishedAt: "desc" },
      });
  const students = await prisma.student.findMany({
    where: {
      deletedAt: null,
      program: { isPilot: true, deletedAt: null },
      privacySettings: { mode: { not: PrivacyMode.PRIVATE }, deletedAt: null },
    },
    include: {
      program: true,
      privacySettings: true,
      skills: { where: { deletedAt: null }, include: { skill: true } },
      languages: { where: { deletedAt: null } },
      projects: { where: { deletedAt: null } },
      internships: {
        where: { deletedAt: null },
        include: { vacancy: { include: { skills: true } } },
      },
      disciplines: { where: { deletedAt: null } },
      works: { where: { deletedAt: null } },
      achievements: { where: { deletedAt: null } },
    },
    take: 320,
    orderBy: { gpa: "desc" },
  });
  const candidates = students.flatMap((student) => {
    const numericSequence = Number.parseInt(
      student.extId1C.replace(/\D/g, ""),
      10,
    );
    const profile: StudentProfileData = {
      id: student.id,
      sequenceNumber: Number.isFinite(numericSequence) ? numericSequence : 1,
      firstName: student.firstName,
      lastName: student.lastName,
      middleName: student.middleName,
      photoUrl: student.photoUrl,
      groupCode: student.groupCode,
      phone: student.phone,
      personalEmail: student.personalEmail,
      program: {
        code: student.program.code,
        title: student.program.title,
        level: student.program.level,
      },
      course: student.course,
      gpa: Number(student.gpa),
      disciplines: student.disciplines.map((item) => ({
        title: item.title,
        grade: item.grade,
      })),
      skills: student.skills.map((item) => ({
        name: item.skill.name,
        level: item.level,
        verified: item.verifiedAt !== null,
        origin: item.origin,
      })),
      projects: student.projects.map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        role: item.role,
      })),
      works: student.works.map((item) => ({
        title: item.title,
        type: item.type,
        grade: item.grade,
      })),
      experience: [],
      achievements: student.achievements.map((item) => ({
        id: item.id,
        title: item.title,
        type: item.type,
        date: item.date.toISOString(),
      })),
      languages: student.languages.map((item) => ({
        language: item.language,
        level: item.level,
        verified: item.isVerified,
      })),
    };
    const visible = filterStudentProfile(
      profile,
      {
        mode: student.privacySettings?.mode ?? PrivacyMode.PRIVATE,
        sections: privacySectionsFromUnknown(student.privacySettings?.sections),
      },
      "partners",
    );
    if (!visible) return [];
    const includesText = (value: string, query: string): boolean =>
      value
        .toLocaleLowerCase("ru-RU")
        .includes(query.toLocaleLowerCase("ru-RU"));
    if (
      filters.minGpa !== undefined &&
      (visible.gpa === null || visible.gpa < filters.minGpa)
    )
      return [];
    if (filters.course !== undefined && visible.course !== filters.course)
      return [];
    if (
      filters.programId &&
      (visible.program === null || student.programId !== filters.programId)
    )
      return [];
    if (
      filters.skill &&
      !visible.skills?.some((item) => includesText(item.name, filters.skill!))
    )
      return [];
    if (
      filters.language &&
      !visible.languages?.some((item) =>
        includesText(item.language, filters.language!),
      )
    )
      return [];
    if (
      filters.discipline &&
      !visible.disciplines?.some((item) =>
        includesText(item.title, filters.discipline!),
      )
    )
      return [];
    const score = vacancy
      ? calculateMatchScore(
          {
            gpa: visible.gpa ?? Number(vacancy.minGpa ?? 0),
            programId: visible.program ? student.programId : "",
            course: visible.course ?? 0,
            skills: visible.skills
              ? student.skills.map((item) => ({
                  skillId: item.skillId,
                  name: item.skill.name,
                  level: item.level,
                }))
              : [],
            languages: visible.languages
              ? student.languages.map((item) => ({
                  language: item.language,
                  level: item.level,
                }))
              : [],
            projects: visible.projects
              ? student.projects.map((item) => ({
                  skillIds: item.skillIds,
                  completed: true,
                }))
              : [],
            internships: visible.experience
              ? student.internships.map((item) => ({
                  skillIds: item.vacancy.skills.map((skill) => skill.skillId),
                  completed: item.status === InternshipStatus.COMPLETED,
                }))
              : [],
          },
          {
            minGpa:
              visible.gpa === null
                ? null
                : vacancy.minGpa
                  ? Number(vacancy.minGpa)
                  : null,
            targetProgramIds: visible.program ? vacancy.targetProgramIds : [],
            targetCourses: visible.program ? vacancy.targetCourses : [],
            skills: visible.skills
              ? vacancy.skills.map((item) => ({
                  skillId: item.skillId,
                  name: item.skill.name,
                  minLevel: item.minLevel,
                  isRequired: item.isRequired,
                }))
              : [],
            languages: visible.languages
              ? vacancy.languages.map((item) => ({
                  language: item.language,
                  level: item.minLevel,
                }))
              : [],
          },
        ).score
      : 0;
    return [
      {
        id: student.id,
        displayName:
          visible.displayName ??
          `Студент ${student.groupCode}-${Number.isFinite(numericSequence) ? numericSequence : 1}`,
        program: visible.program?.title ?? "Скрыто",
        course: visible.course,
        groupCode: student.groupCode,
        gpa: visible.gpa,
        skills: visible.skills?.map((item) => item.name) ?? [],
        languages:
          visible.languages?.map((item) => `${item.language} ${item.level}`) ??
          [],
        score,
        anonymous: student.privacySettings?.mode === PrivacyMode.ANONYMOUS,
        hidden: visible.hiddenSections.length > 0,
      },
    ];
  });
  return candidates.sort((left, right) =>
    filters.sort === "gpa"
      ? (right.gpa ?? 0) - (left.gpa ?? 0)
      : right.score - left.score,
  );
}

export async function candidateFilterOptions(user: AuthzUser): Promise<{
  programs: { id: string; title: string; code: string }[];
  skills: string[];
  languages: string[];
  disciplines: string[];
}> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.SEARCH_CANDIDATES, { type: ResourceType.PROFILE });
  const [programs, skills, languages, disciplines] = await Promise.all([
    prisma.program.findMany({
      where: { isPilot: true, deletedAt: null },
      select: { id: true, title: true, code: true },
      orderBy: { code: "asc" },
    }),
    prisma.skill.findMany({
      where: { isActive: true, deletedAt: null },
      select: { name: true },
      orderBy: { name: "asc" },
      take: 200,
    }),
    prisma.studentLanguage.findMany({
      where: { deletedAt: null },
      select: { language: true },
      distinct: ["language"],
      orderBy: { language: "asc" },
    }),
    prisma.studentDiscipline.findMany({
      where: { deletedAt: null },
      select: { title: true },
      distinct: ["title"],
      orderBy: { title: "asc" },
    }),
  ]);
  return {
    programs,
    skills: skills.map((item) => item.name),
    languages: languages.map((item) => item.language),
    disciplines: disciplines.map((item) => item.title),
  };
}

export async function getCandidateDetails(
  user: AuthzUser,
  studentId: string,
): Promise<VisibleStudentProfile> {
  const { getProfileForEmployer } =
    await import("@/lib/repositories/profile-repository");
  const profile = await getProfileForEmployer(
    user,
    studentId,
    ProfileAccessContext.SEARCH,
  );
  if (!profile) throw new Error("Профиль недоступен");
  return profile;
}

export async function inviteCandidate(
  user: AuthzUser,
  studentId: string,
  vacancyId: string,
  message: string,
): Promise<string> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.MANAGE_INVITATION, {
    type: ResourceType.INVITATION,
    employerId: user.employerId,
  });
  const [student, vacancy] = await Promise.all([
    prisma.student.findFirst({
      where: { id: studentId, deletedAt: null },
      include: { privacySettings: true },
    }),
    prisma.vacancy.findFirst({
      where: { id: vacancyId, employerId: user.employerId, deletedAt: null },
    }),
  ]);
  if (!student || student.privacySettings?.mode === PrivacyMode.PRIVATE)
    throw new Error("Кандидат недоступен");
  if (!vacancy) throw new Error("Вакансия не найдена");
  const invitation = await prisma.invitation.create({
    data: {
      employerId: user.employerId,
      studentId,
      vacancyId,
      message,
      status: InvitationStatus.SENT,
    },
  });
  return invitation.id;
}

export async function listEmployerApplications(user: AuthzUser): Promise<
  {
    id: string;
    student: string;
    vacancy: string;
    status: ApplicationStatus;
    createdAt: Date;
  }[]
> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.MANAGE_INVITATION, {
    type: ResourceType.APPLICATION,
    employerId: user.employerId,
  });
  const applications = await prisma.application.findMany({
    where: { vacancy: { employerId: user.employerId }, deletedAt: null },
    include: { student: true, vacancy: true },
    orderBy: { createdAt: "desc" },
  });
  return applications.map((item) => ({
    id: item.id,
    student: `${item.student.lastName} ${item.student.firstName}`,
    vacancy: item.vacancy.title,
    status: item.status,
    createdAt: item.createdAt,
  }));
}

export async function updateApplicationStatus(
  user: AuthzUser,
  applicationId: string,
  status: ApplicationStatus,
): Promise<void> {
  if (!user.employerId) throw new Error("У пользователя нет работодателя");
  assertCan(user, Action.MANAGE_INVITATION, {
    type: ResourceType.APPLICATION,
    employerId: user.employerId,
  });
  const application = await prisma.application.findFirst({
    where: {
      id: applicationId,
      vacancy: { employerId: user.employerId },
      deletedAt: null,
    },
  });
  if (!application) throw new Error("Отклик не найден");
  await prisma.application.update({
    where: { id: applicationId },
    data: { status, statusChangedAt: new Date() },
  });
}
