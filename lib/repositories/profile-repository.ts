import {
  AchievementType,
  ApplicationStatus,
  ConsentType,
  InternshipStatus,
  InvitationStatus,
  PrivacyMode,
  ProfileAccessContext,
  Role,
  SkillCandidateSourceType,
  StudentSkillOrigin,
  type ResumeLocale,
  type ResumeTemplate,
} from "@prisma/client";
import {
  Action,
  assertCan,
  PublicActorRole,
  ResourceType,
  type AuthzUser,
} from "@/lib/authz";
import { profileCompletion } from "@/lib/metrics/calculations";
import {
  defaultPrivacySections,
  filterStudentProfile,
} from "@/lib/privacy/filter";
import type {
  PrivacySections,
  StudentProfileData,
  VisibleStudentProfile,
} from "@/lib/privacy/types";
import {
  buildResumeContent,
  mergeResumeSkillVerification,
  parseResumeContent,
  type ResumeContent,
} from "@/lib/resume/content";
import { prisma } from "@/lib/prisma";

function parsePrivacySections(value: unknown): PrivacySections {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return defaultPrivacySections;
  }
  const candidate = value as Record<string, unknown>;
  const sections: Record<
    string,
    { staff: boolean; partners: boolean; public: boolean }
  > = {};
  for (const [key, fallback] of Object.entries(defaultPrivacySections)) {
    const raw = candidate[key];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      sections[key] = fallback;
      continue;
    }
    const audience = raw as Record<string, unknown>;
    sections[key] = {
      staff:
        typeof audience.staff === "boolean" ? audience.staff : fallback.staff,
      partners:
        typeof audience.partners === "boolean"
          ? audience.partners
          : fallback.partners,
      public:
        typeof audience.public === "boolean"
          ? audience.public
          : fallback.public,
    };
  }
  return sections as PrivacySections;
}

async function rawProfile(studentId: string): Promise<{
  profile: StudentProfileData;
  mode: PrivacyMode;
  sections: PrivacySections;
  facultyId: string;
  ownerUserId: string;
  profileCompletion: number;
  isPilot: boolean;
}> {
  const student = await prisma.student.findFirst({
    where: { id: studentId, deletedAt: null },
    include: {
      program: true,
      disciplines: {
        where: { deletedAt: null },
        orderBy: { semester: "desc" },
      },
      skills: {
        where: { deletedAt: null },
        include: { skill: true },
        orderBy: { level: "desc" },
      },
      projects: { where: { deletedAt: null }, orderBy: { periodFrom: "desc" } },
      works: { where: { deletedAt: null }, orderBy: { year: "desc" } },
      achievements: { where: { deletedAt: null }, orderBy: { date: "desc" } },
      internships: { where: { deletedAt: null }, include: { employer: true } },
      privacySettings: true,
      resumes: { where: { deletedAt: null }, select: { id: true } },
      languages: { where: { deletedAt: null } },
    },
  });
  if (!student) {
    throw new Error("Профиль студента не найден");
  }
  const numericSequence = Number.parseInt(
    student.extId1C.replace(/\D/g, ""),
    10,
  );
  return {
    profile: {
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
        id: item.id,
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
      experience: student.internships
        .filter(
          (item) =>
            item.status === InternshipStatus.IN_PROGRESS ||
            item.status === InternshipStatus.COMPLETED,
        )
        .map((item) => ({
          title: item.positionTitle,
          employer: item.employer.name,
          status: item.status,
        })),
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
    },
    mode: student.privacySettings?.mode ?? PrivacyMode.PRIVATE,
    sections: parsePrivacySections(student.privacySettings?.sections),
    facultyId: student.program.facultyId,
    ownerUserId: student.userId,
    profileCompletion: profileCompletion({
      educationPresent: true,
      skillCount: student.skills.length,
      projectCount: student.projects.length,
      languageCount: student.languages.length,
      achievementCount: student.achievements.length,
      resumeCount: student.resumes.length,
    }),
    isPilot: student.program.isPilot,
  };
}

export async function getOwnProfile(user: AuthzUser): Promise<{
  profile: StudentProfileData;
  completion: number;
}> {
  if (!user.studentId) {
    throw new Error("У пользователя нет профиля студента");
  }
  const data = await rawProfile(user.studentId);
  assertCan(user, Action.READ_OWN_PROFILE, {
    type: ResourceType.PROFILE,
    ownerUserId: data.ownerUserId,
    studentId: user.studentId,
  });
  return { profile: data.profile, completion: data.profileCompletion };
}

async function contactsUnlocked(
  studentId: string,
  employerId: string,
): Promise<boolean> {
  const [acceptedInvitation, invitedApplication] = await Promise.all([
    prisma.invitation.findFirst({
      where: {
        studentId,
        employerId,
        status: InvitationStatus.ACCEPTED,
        deletedAt: null,
      },
      select: { id: true },
    }),
    prisma.application.findFirst({
      where: {
        studentId,
        vacancy: { employerId },
        status: { in: [ApplicationStatus.INVITED, ApplicationStatus.ACCEPTED] },
        deletedAt: null,
      },
      select: { id: true },
    }),
  ]);
  return Boolean(acceptedInvitation || invitedApplication);
}

export async function getProfileForEmployer(
  user: AuthzUser,
  studentId: string,
  context: ProfileAccessContext,
): Promise<VisibleStudentProfile | null> {
  if (user.role !== Role.EMPLOYER || !user.employerId) {
    throw new Error("Карточка кандидата доступна работодателю");
  }
  const data = await rawProfile(studentId);
  if (!data.isPilot) {
    return null;
  }
  assertCan(user, Action.READ_STUDENT_PROFILE, {
    type: ResourceType.PROFILE,
    studentId,
    facultyId: data.facultyId,
  });
  const unlocked = await contactsUnlocked(studentId, user.employerId);
  const visible = filterStudentProfile(
    data.profile,
    { mode: data.mode, sections: data.sections },
    "partners",
    unlocked,
  );
  if (!visible) {
    return null;
  }
  const sections = Object.entries(visible)
    .filter(([, value]) => value !== null)
    .map(([key]) => key);
  await prisma.profileAccessLog.create({
    data: {
      studentId,
      viewerUserId: user.id,
      viewerRole: user.role,
      employerId: user.employerId,
      sections,
      context,
    },
  });
  return visible;
}

export async function getPublicProfileBySlug(
  slug: string,
): Promise<{
  locale: ResumeLocale;
  template: ResumeTemplate;
  content: ResumeContent;
} | null> {
  assertCan(
    {
      id: PublicActorRole.PUBLIC_LINK,
      role: PublicActorRole.PUBLIC_LINK,
    },
    Action.READ_PUBLIC_PROFILE,
    { type: ResourceType.PROFILE },
  );
  const resume = await prisma.resume.findFirst({
    where: {
      publicSlug: slug,
      isPublic: true,
      deletedAt: null,
      student: { deletedAt: null },
    },
    select: {
      studentId: true,
      locale: true,
      template: true,
      contentJson: true,
    },
  });
  if (!resume) {
    return null;
  }
  const data = await rawProfile(resume.studentId);
  const visible = filterStudentProfile(
    data.profile,
    { mode: data.mode, sections: data.sections },
    "public",
  );
  if (!visible) {
    return null;
  }
  await prisma.profileAccessLog.create({
    data: {
      studentId: resume.studentId,
      viewerRole: null,
      sections: Object.entries(visible)
        .filter(([, value]) => value !== null)
        .map(([key]) => key),
      context: ProfileAccessContext.PUBLIC_LINK,
    },
  });
  const snapshot =
    parseResumeContent(resume.contentJson) ??
    buildResumeContent(data.profile, resume.locale, resume.template);
  return {
    locale: resume.locale,
    template: resume.template,
    content: {
      ...snapshot,
      fullName:
        visible.displayName ??
        (resume.locale === "EN" ? "VAVT student" : "Студент ВАВТ"),
      education: visible.program ? snapshot.education : "",
      skills: visible.skills
        ? mergeResumeSkillVerification(snapshot.skills, visible.skills)
        : [],
      languages: visible.languages ? snapshot.languages : [],
      projects: visible.projects ? snapshot.projects : [],
      achievements: visible.achievements ? snapshot.achievements : [],
      experience: visible.experience ? snapshot.experience : [],
    },
  };
}

export async function skillFormOptions(
  user: AuthzUser,
): Promise<{ id: string; name: string }[]> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.UPDATE_OWN_PROFILE, {
    type: ResourceType.PROFILE,
    studentId: user.studentId,
  });
  return prisma.skill.findMany({
    where: { isActive: true, deletedAt: null },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
    take: 200,
  });
}
export async function addStudentSkill(
  user: AuthzUser,
  input: {
    skillId?: string;
    rawText?: string;
    level: number;
    evidenceUrl?: string;
  },
): Promise<void> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.UPDATE_OWN_PROFILE, {
    type: ResourceType.PROFILE,
    studentId: user.studentId,
  });
  if (input.skillId) {
    await prisma.$transaction([
      prisma.studentSkill.upsert({
        where: {
          studentId_skillId: {
            studentId: user.studentId,
            skillId: input.skillId,
          },
        },
        update: {
          level: input.level,
          origin: StudentSkillOrigin.SELF,
          evidenceUrl: input.evidenceUrl,
          deletedAt: null,
        },
        create: {
          studentId: user.studentId,
          skillId: input.skillId,
          level: input.level,
          origin: StudentSkillOrigin.SELF,
          evidenceUrl: input.evidenceUrl,
        },
      }),
      prisma.matchScoreCache.updateMany({
        where: { studentId: user.studentId, deletedAt: null },
        data: { deletedAt: new Date() },
      }),
    ]);
    return;
  }
  const rawText = input.rawText?.trim();
  if (!rawText)
    throw new Error("Выберите навык или укажите новую формулировку");
  await prisma.skillCandidate.create({
    data: {
      rawText,
      sourceType: SkillCandidateSourceType.STUDENT,
      sourceId: user.studentId,
    },
  });
}
export async function addStudentProject(
  user: AuthzUser,
  input: { title: string; description: string; role: string; url?: string },
): Promise<void> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.UPDATE_OWN_PROFILE, {
    type: ResourceType.PROFILE,
    studentId: user.studentId,
  });
  await prisma.studentProject.create({
    data: {
      studentId: user.studentId,
      title: input.title,
      description: input.description,
      role: input.role,
      periodFrom: new Date(),
      url: input.url,
      skillIds: [],
    },
  });
}
export async function addStudentAchievement(
  user: AuthzUser,
  input: {
    title: string;
    type: AchievementType;
    date: Date;
    evidenceUrl?: string;
  },
): Promise<void> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.UPDATE_OWN_PROFILE, {
    type: ResourceType.PROFILE,
    studentId: user.studentId,
  });
  await prisma.studentAchievement.create({
    data: {
      studentId: user.studentId,
      title: input.title,
      type: input.type,
      date: input.date,
      evidenceUrl: input.evidenceUrl,
    },
  });
}
export async function softDeleteOwnProfileItem(
  user: AuthzUser,
  kind: "project" | "achievement",
  id: string,
): Promise<void> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.UPDATE_OWN_PROFILE, {
    type: ResourceType.PROFILE,
    studentId: user.studentId,
  });
  if (kind === "project") {
    const item = await prisma.studentProject.findFirst({
      where: { id, studentId: user.studentId, deletedAt: null },
    });
    if (!item) throw new Error("Проект не найден");
    await prisma.studentProject.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return;
  }
  const item = await prisma.studentAchievement.findFirst({
    where: { id, studentId: user.studentId, deletedAt: null },
  });
  if (!item) throw new Error("Достижение не найдено");
  await prisma.studentAchievement.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}
export async function hasRequiredConsents(user: AuthzUser): Promise<boolean> {
  if (!user.studentId) return true;
  assertCan(user, Action.READ_OWN_PROFILE, {
    type: ResourceType.PROFILE,
    studentId: user.studentId,
  });
  const [personalDataConsent, partnerSharingDecision] = await Promise.all([
    prisma.consent.findFirst({
      where: {
        studentId: user.studentId,
        type: ConsentType.PDN_PROCESSING,
        revokedAt: null,
        deletedAt: null,
      },
      select: { id: true },
    }),
    prisma.consent.findFirst({
      where: {
        studentId: user.studentId,
        type: ConsentType.PARTNER_SHARING,
        deletedAt: null,
      },
      select: { id: true },
    }),
  ]);
  return personalDataConsent !== null && partnerSharingDecision !== null;
}
export async function acceptRequiredConsents(
  user: AuthzUser,
  ip: string,
): Promise<void> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.MANAGE_PRIVACY, {
    type: ResourceType.PRIVACY,
    studentId: user.studentId,
  });
  const now = new Date();
  for (const type of [
    ConsentType.PDN_PROCESSING,
    ConsentType.PARTNER_SHARING,
  ] as const) {
    const existing = await prisma.consent.findFirst({
      where: { studentId: user.studentId, type, deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
    if (existing)
      await prisma.consent.update({
        where: { id: existing.id },
        data: { acceptedAt: now, revokedAt: null, version: "1.0", ip },
      });
    else
      await prisma.consent.create({
        data: {
          studentId: user.studentId,
          type,
          acceptedAt: now,
          version: "1.0",
          ip,
        },
      });
  }
}
