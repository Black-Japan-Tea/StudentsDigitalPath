import { randomBytes } from "node:crypto";
import {
  ConsentType,
  Prisma,
  PrivacyMode,
  ResumeLocale,
  ResumeTemplate,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import {
  buildResumeContent,
  mergeResumeSkillVerification,
  parseResumeContent,
  type ResumeContent,
} from "@/lib/resume/content";
import { getOwnProfile } from "@/lib/repositories/profile-repository";
import { prisma } from "@/lib/prisma";

export interface ResumeListItem {
  id: string;
  title: string;
  template: ResumeTemplate;
  locale: ResumeLocale;
  version: number;
  isPublic: boolean;
  publicSlug: string | null;
  updatedAt: Date;
}

export interface ResumePublicationState {
  canPublish: boolean;
  reason: string | null;
}

export interface ResumeDetails extends ResumeListItem {
  content: ResumeContent;
  versions: {
    id: string;
    version: number;
    comment: string;
    createdAt: Date;
  }[];
}

export interface ResumeProfileDiffItem {
  section: string;
  current: string;
  next: string;
}

function contentToJson(content: ResumeContent): Prisma.InputJsonObject {
  return {
    fullName: content.fullName,
    headline: content.headline,
    summary: content.summary,
    education: content.education,
    skills: content.skills.map((skill) => ({ ...skill })),
    languages: content.languages,
    projects: content.projects.map((project) => ({ ...project })),
    achievements: content.achievements,
    experience: content.experience.map((item) => ({ ...item })),
  };
}

export async function listResumes(user: AuthzUser): Promise<ResumeListItem[]> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.MANAGE_RESUME, {
    type: ResourceType.RESUME,
    studentId: user.studentId,
  });
  return prisma.resume.findMany({
    where: { studentId: user.studentId, deletedAt: null },
    select: {
      id: true,
      title: true,
      template: true,
      locale: true,
      version: true,
      isPublic: true,
      publicSlug: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getResumePublicationState(
  user: AuthzUser,
): Promise<ResumePublicationState> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.MANAGE_RESUME, {
    type: ResourceType.RESUME,
    studentId: user.studentId,
  });
  const [privacy, publicConsent] = await Promise.all([
    prisma.privacySettings.findFirst({
      where: { studentId: user.studentId, deletedAt: null },
      select: { mode: true },
    }),
    prisma.consent.findFirst({
      where: {
        studentId: user.studentId,
        type: ConsentType.PUBLIC_RESUME,
        revokedAt: null,
        deletedAt: null,
      },
      select: { id: true },
    }),
  ]);
  if (!publicConsent) {
    return { canPublish: false, reason: "Для публикации требуется согласие на публичное резюме." };
  }
  if (
    privacy?.mode !== PrivacyMode.PUBLIC &&
    privacy?.mode !== PrivacyMode.CUSTOM
  ) {
    return {
      canPublish: false,
      reason: "Для публичной ссылки включите публичный режим профиля.",
    };
  }
  return { canPublish: true, reason: null };
}

export async function getResume(
  user: AuthzUser,
  resumeId: string,
): Promise<ResumeDetails> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  assertCan(user, Action.MANAGE_RESUME, {
    type: ResourceType.RESUME,
    studentId: user.studentId,
  });
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, studentId: user.studentId, deletedAt: null },
    include: {
      versions: { where: { deletedAt: null }, orderBy: { version: "desc" } },
    },
  });
  if (!resume) throw new Error("Резюме не найдено");
  const own = await getOwnProfile(user);
  const snapshot =
    parseResumeContent(resume.contentJson) ??
    buildResumeContent(own.profile, resume.locale, resume.template);
  const content = {
    ...snapshot,
    // Статус подтверждения — действующее удостоверение навыка, поэтому старые
    // снимки резюме получают его из актуального профиля без изменения текста.
    skills: mergeResumeSkillVerification(snapshot.skills, own.profile.skills),
  };
  return {
    ...resume,
    content,
    versions: resume.versions.map((version) => ({
      id: version.id,
      version: version.version,
      comment: version.comment,
      createdAt: version.createdAt,
    })),
  };
}

export async function createResume(
  user: AuthzUser,
  locale: ResumeLocale,
  template: ResumeTemplate,
): Promise<string> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  const studentId = user.studentId;
  assertCan(user, Action.MANAGE_RESUME, {
    type: ResourceType.RESUME,
    studentId,
  });
  const own = await getOwnProfile(user);
  const content = buildResumeContent(own.profile, locale, template);
  const title =
    locale === ResumeLocale.RU
      ? `Резюме · ${template === ResumeTemplate.GENERAL ? "общее" : "стажировка"}`
      : `Resume · ${template === ResumeTemplate.GENERAL ? "general" : "internship"}`;
  const resume = await prisma.resume.create({
    data: {
      studentId,
      template,
      locale,
      title,
      contentJson: contentToJson(content),
      version: 1,
      isPublic: false,
      versions: {
        create: {
          version: 1,
          contentJson: contentToJson(content),
          comment: "Сформировано из цифрового профиля",
        },
      },
    },
  });
  return resume.id;
}

export async function updateResumeFromProfile(
  user: AuthzUser,
  resumeId: string,
): Promise<void> {
  const resume = await getResume(user, resumeId);
  const own = await getOwnProfile(user);
  const content = buildResumeContent(
    own.profile,
    resume.locale,
    resume.template,
  );
  const nextVersion = resume.version + 1;
  await prisma.$transaction([
    prisma.resume.update({
      where: { id: resumeId },
      data: { contentJson: contentToJson(content), version: nextVersion },
    }),
    prisma.resumeVersion.create({
      data: {
        resumeId,
        version: nextVersion,
        contentJson: contentToJson(content),
        comment: "Обновлено из цифрового профиля",
      },
    }),
  ]);
}

export async function getResumeProfileDiff(
  user: AuthzUser,
  resumeId: string,
): Promise<ResumeProfileDiffItem[]> {
  const resume = await getResume(user, resumeId);
  const own = await getOwnProfile(user);
  const next = buildResumeContent(own.profile, resume.locale, resume.template);
  const comparable = [
    { section: "ФИО", current: resume.content.fullName, next: next.fullName },
    {
      section: "Образование",
      current: resume.content.education,
      next: next.education,
    },
    {
      section: "Навыки",
      current: resume.content.skills
        .map((skill) => `${skill.name} · ${skill.level}`)
        .join(", "),
      next: next.skills
        .map((skill) => `${skill.name} · ${skill.level}`)
        .join(", "),
    },
    {
      section: "Языки",
      current: resume.content.languages.join(", "),
      next: next.languages.join(", "),
    },
    {
      section: "Проекты",
      current: resume.content.projects.map((item) => item.title).join(", "),
      next: next.projects.map((item) => item.title).join(", "),
    },
    {
      section: "Достижения",
      current: resume.content.achievements.join(", "),
      next: next.achievements.join(", "),
    },
    {
      section: "Опыт",
      current: resume.content.experience
        .map((item) => `${item.title} · ${item.employer}`)
        .join(", "),
      next: next.experience
        .map((item) => `${item.title} · ${item.employer}`)
        .join(", "),
    },
  ] as const;
  return comparable.filter((item) => item.current !== item.next);
}

export async function updateResumeText(
  user: AuthzUser,
  resumeId: string,
  summary: string,
  headline: string,
): Promise<void> {
  const resume = await getResume(user, resumeId);
  const content = { ...resume.content, summary, headline };
  const nextVersion = resume.version + 1;
  await prisma.$transaction([
    prisma.resume.update({
      where: { id: resumeId },
      data: { contentJson: contentToJson(content), version: nextVersion },
    }),
    prisma.resumeVersion.create({
      data: {
        resumeId,
        version: nextVersion,
        contentJson: contentToJson(content),
        comment: "Пользовательские формулировки",
      },
    }),
  ]);
}

export async function toggleResumePublication(
  user: AuthzUser,
  resumeId: string,
): Promise<boolean> {
  if (!user.studentId) throw new Error("У пользователя нет профиля студента");
  const studentId = user.studentId;
  assertCan(user, Action.MANAGE_RESUME, {
    type: ResourceType.RESUME,
    studentId,
  });
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, studentId, deletedAt: null },
  });
  if (!resume) throw new Error("Резюме не найдено");
  if (resume.isPublic) {
    await prisma.resume.update({
      where: { id: resumeId },
      data: { isPublic: false, publishedAt: null },
    });
    return false;
  }
  const publication = await getResumePublicationState(user);
  if (!publication.canPublish) {
    return false;
  }
  await prisma.resume.update({
    where: { id: resumeId },
    data: {
      isPublic: true,
      publicSlug: resume.publicSlug ?? randomBytes(8).toString("hex"),
      publishedAt: new Date(),
    },
  });
  return true;
}

export async function rollbackResumeVersion(
  user: AuthzUser,
  resumeId: string,
  versionNumber: number,
): Promise<void> {
  const resume = await getResume(user, resumeId);
  const source = await prisma.resumeVersion.findFirst({
    where: { resumeId, version: versionNumber, deletedAt: null },
  });
  if (!source) throw new Error("Версия не найдена");
  const sourceContent = parseResumeContent(source.contentJson);
  if (!sourceContent)
    throw new Error("Версия резюме содержит некорректные данные");
  const sourceJson = contentToJson(sourceContent);
  const nextVersion = resume.version + 1;
  await prisma.$transaction([
    prisma.resume.update({
      where: { id: resumeId },
      data: { contentJson: sourceJson, version: nextVersion },
    }),
    prisma.resumeVersion.create({
      data: {
        resumeId,
        version: nextVersion,
        contentJson: sourceJson,
        comment: `Восстановлена версия ${versionNumber}`,
      },
    }),
  ]);
}
