import {
  ConsentType,
  Prisma,
  PrivacyMode,
  ProfileAccessContext,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import {
  defaultPrivacySections,
  filterStudentProfile,
  privacyPreset,
} from "@/lib/privacy/filter";
import type {
  PrivacyAudience,
  PrivacySections,
  ProfileSectionKey,
  VisibleStudentProfile,
} from "@/lib/privacy/types";
import { profileSectionKeys } from "@/lib/privacy/types";
import { prisma } from "@/lib/prisma";
import { getOwnProfile } from "@/lib/repositories/profile-repository";

export interface PrivacyAccessLogItem {
  id: string;
  company: string;
  sections: string[];
  context: ProfileAccessContext;
  at: Date;
}

export interface PrivacyDashboard {
  mode: PrivacyMode;
  sections: PrivacySections;
  accessLog: PrivacyAccessLogItem[];
  publicResumeActive: boolean;
  partnerConsentActive: boolean;
  employerPreview: VisibleStudentProfile | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseSections(value: unknown): PrivacySections {
  if (!isRecord(value)) {
    return defaultPrivacySections;
  }
  const result = { ...defaultPrivacySections };
  for (const key of profileSectionKeys) {
    const section = value[key];
    if (!isRecord(section)) {
      continue;
    }
    result[key] = {
      staff:
        typeof section.staff === "boolean" ? section.staff : result[key].staff,
      partners:
        typeof section.partners === "boolean"
          ? section.partners
          : result[key].partners,
      public:
        typeof section.public === "boolean"
          ? section.public
          : result[key].public,
    };
  }
  return result;
}

function toJsonSections(sections: PrivacySections): Prisma.InputJsonObject {
  return Object.fromEntries(
    profileSectionKeys.map((key) => [
      key,
      {
        staff: sections[key].staff,
        partners: sections[key].partners,
        public: sections[key].public,
      },
    ]),
  );
}

export async function getPrivacyDashboard(
  user: AuthzUser,
): Promise<PrivacyDashboard> {
  if (!user.studentId) {
    throw new Error("У пользователя нет профиля студента");
  }
  const studentId = user.studentId;
  assertCan(user, Action.MANAGE_PRIVACY, {
    type: ResourceType.PRIVACY,
    studentId,
  });
  const [settings, logs, publicResume, partnerConsent, ownProfile] =
    await Promise.all([
      prisma.privacySettings.findFirst({
        where: { studentId, deletedAt: null },
      }),
      prisma.profileAccessLog.findMany({
        where: {
          studentId,
          deletedAt: null,
          at: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) },
        },
        include: { employer: { select: { name: true } } },
        orderBy: { at: "desc" },
      }),
      prisma.resume.findFirst({
        where: { studentId, isPublic: true, deletedAt: null },
        select: { id: true },
      }),
      prisma.consent.findFirst({
        where: {
          studentId,
          type: ConsentType.PARTNER_SHARING,
          revokedAt: null,
          deletedAt: null,
        },
        select: { id: true },
      }),
      getOwnProfile(user),
    ]);
  const mode = settings?.mode ?? PrivacyMode.PRIVATE;
  const sections = parseSections(settings?.sections);
  return {
    mode,
    sections,
    accessLog: logs.map((item) => ({
      id: item.id,
      company: item.employer?.name ?? "Публичная ссылка",
      sections: item.sections,
      context: item.context,
      at: item.at,
    })),
    publicResumeActive: publicResume !== null,
    partnerConsentActive: partnerConsent !== null,
    employerPreview: filterStudentProfile(
      ownProfile.profile,
      { mode, sections },
      "partners",
    ),
  };
}

export async function setPrivacyMode(
  user: AuthzUser,
  mode: Exclude<PrivacyMode, "CUSTOM">,
): Promise<void> {
  if (!user.studentId) {
    throw new Error("У пользователя нет профиля студента");
  }
  const studentId = user.studentId;
  assertCan(user, Action.MANAGE_PRIVACY, {
    type: ResourceType.PRIVACY,
    studentId,
  });
  const sections = privacyPreset(mode);
  await prisma.$transaction(async (transaction) => {
    await transaction.privacySettings.upsert({
      where: { studentId },
      update: { mode, sections: toJsonSections(sections), deletedAt: null },
      create: { studentId, mode, sections: toJsonSections(sections) },
    });
    if (mode !== PrivacyMode.PUBLIC) {
      await transaction.resume.updateMany({
        where: { studentId, deletedAt: null },
        data: { isPublic: false, publishedAt: null },
      });
    }
  });
}

export async function setSectionVisibility(
  user: AuthzUser,
  section: ProfileSectionKey,
  audience: PrivacyAudience,
  visible: boolean,
): Promise<void> {
  if (!user.studentId) {
    throw new Error("У пользователя нет профиля студента");
  }
  const studentId = user.studentId;
  assertCan(user, Action.MANAGE_PRIVACY, {
    type: ResourceType.PRIVACY,
    studentId,
  });
  const settings = await prisma.privacySettings.findFirst({
    where: { studentId, deletedAt: null },
  });
  const sections = parseSections(settings?.sections);
  sections[section] = { ...sections[section], [audience]: visible };
  await prisma.privacySettings.upsert({
    where: { studentId },
    update: {
      mode: PrivacyMode.CUSTOM,
      sections: toJsonSections(sections),
      deletedAt: null,
    },
    create: {
      studentId,
      mode: PrivacyMode.CUSTOM,
      sections: toJsonSections(sections),
    },
  });
}

export async function revokePartnerSharing(user: AuthzUser): Promise<void> {
  if (!user.studentId) {
    throw new Error("У пользователя нет профиля студента");
  }
  const studentId = user.studentId;
  assertCan(user, Action.MANAGE_PRIVACY, {
    type: ResourceType.PRIVACY,
    studentId,
  });
  const now = new Date();
  await prisma.$transaction(async (transaction) => {
    await transaction.consent.updateMany({
      where: {
        studentId,
        type: ConsentType.PARTNER_SHARING,
        revokedAt: null,
        deletedAt: null,
      },
      data: { revokedAt: now },
    });
    await transaction.privacySettings.upsert({
      where: { studentId },
      update: {
        mode: PrivacyMode.PRIVATE,
        sections: toJsonSections(privacyPreset(PrivacyMode.PRIVATE)),
      },
      create: {
        studentId,
        mode: PrivacyMode.PRIVATE,
        sections: toJsonSections(privacyPreset(PrivacyMode.PRIVATE)),
      },
    });
    await transaction.resume.updateMany({
      where: { studentId, deletedAt: null },
      data: { isPublic: false, publishedAt: null },
    });
  });
}
