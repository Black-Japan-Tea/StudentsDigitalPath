import {
  ResumeLocale,
  ResumeTemplate,
  StudentSkillOrigin,
} from "@prisma/client";
import type { StudentProfileData } from "@/lib/privacy/types";
import { skillLevelLabel } from "@/lib/profile/skill-level";

export interface ResumeContent {
  fullName: string;
  headline: string;
  summary: string;
  education: string;
  skills: ResumeSkillContent[];
  languages: string[];
  projects: { title: string; description: string; role: string }[];
  achievements: string[];
  experience: { title: string; employer: string }[];
}

export interface ResumeSkillContent {
  name: string;
  level: string;
  verified: boolean;
  origin: StudentSkillOrigin;
}

export function buildResumeContent(
  profile: StudentProfileData,
  locale: ResumeLocale,
  template: ResumeTemplate,
): ResumeContent {
  const isRussian = locale === ResumeLocale.RU;
  return {
    fullName: [profile.lastName, profile.firstName, profile.middleName]
      .filter(Boolean)
      .join(" "),
    headline: isRussian
      ? template === ResumeTemplate.INTERNSHIP
        ? "Кандидат на стажировку"
        : "Начинающий специалист"
      : template === ResumeTemplate.INTERNSHIP
        ? "Internship candidate"
        : "Junior professional",
    summary: isRussian
      ? `Студент ВАВТ, ${profile.course} курс. Интересуюсь прикладными задачами по направлению «${profile.program.title}».`
      : `VAVT ${profile.course}-year student focused on applied work in ${profile.program.title}.`,
    education: `${profile.program.code} · ${profile.program.title}`,
    skills: profile.skills.map((skill) => ({
      name: skill.name,
      level: skillLevelLabel(skill.level),
      verified: skill.verified,
      origin: skill.origin,
    })),
    languages: profile.languages.map(
      (language) => `${language.language} · ${language.level}`,
    ),
    projects: profile.projects.map((project) => ({ ...project })),
    achievements: profile.achievements.map((achievement) => achievement.title),
    experience: profile.experience.map((item) => ({
      title: item.title,
      employer: item.employer,
    })),
  };
}

export function mergeResumeSkillVerification(
  resumeSkills: readonly ResumeSkillContent[],
  profileSkills: StudentProfileData["skills"],
): ResumeSkillContent[] {
  const profileByName = new Map(
    profileSkills.map((skill) => [skill.name, skill] as const),
  );
  return resumeSkills.map((skill) => {
    const current = profileByName.get(skill.name);
    return current
      ? {
          ...skill,
          verified: current.verified,
          origin: current.origin,
        }
      : skill;
  });
}

function isStudentSkillOrigin(value: unknown): value is StudentSkillOrigin {
  return (
    typeof value === "string" &&
    Object.values(StudentSkillOrigin).some((origin) => origin === value)
  );
}

function legacyResumeSkill(value: string): ResumeSkillContent {
  const separator = " · ";
  const separatorIndex = value.lastIndexOf(separator);
  return {
    name:
      separatorIndex > 0 ? value.slice(0, separatorIndex).trim() : value.trim(),
    level:
      separatorIndex > 0
        ? value.slice(separatorIndex + separator.length).trim()
        : "",
    verified: false,
    origin: StudentSkillOrigin.SELF,
  };
}

function parseResumeSkills(items: unknown[]): ResumeSkillContent[] {
  return items.flatMap((item) => {
    if (typeof item === "string") {
      return [legacyResumeSkill(item)];
    }
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return [];
    }
    const skill = item as Record<string, unknown>;
    if (
      typeof skill.name !== "string" ||
      typeof skill.level !== "string" ||
      typeof skill.verified !== "boolean" ||
      !isStudentSkillOrigin(skill.origin)
    ) {
      return [];
    }
    return [
      {
        name: skill.name,
        level: skill.level,
        verified: skill.verified,
        origin: skill.origin,
      },
    ];
  });
}

export function parseResumeContent(value: unknown): ResumeContent | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const input = value as Record<string, unknown>;
  if (
    typeof input.fullName !== "string" ||
    typeof (input.headline ?? input.title) !== "string" ||
    typeof input.summary !== "string" ||
    typeof input.education !== "string" ||
    !Array.isArray(input.skills) ||
    !Array.isArray(input.languages) ||
    !Array.isArray(input.projects) ||
    !Array.isArray(input.achievements) ||
    !Array.isArray(input.experience)
  ) {
    return null;
  }
  const skills = parseResumeSkills(input.skills);
  const languages = input.languages.filter(
    (item): item is string => typeof item === "string",
  );
  const achievements = input.achievements.filter(
    (item): item is string => typeof item === "string",
  );
  const projects = input.projects.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const project = item as Record<string, unknown>;
    return typeof project.title === "string" &&
      typeof project.description === "string" &&
      typeof project.role === "string"
      ? [
          {
            title: project.title,
            description: project.description,
            role: project.role,
          },
        ]
      : [];
  });
  const experience = input.experience.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const entry = item as Record<string, unknown>;
    return typeof entry.title === "string" && typeof entry.employer === "string"
      ? [{ title: entry.title, employer: entry.employer }]
      : [];
  });
  return {
    fullName: input.fullName,
    headline:
      typeof input.headline === "string" ? input.headline : String(input.title),
    summary: input.summary,
    education: input.education,
    skills,
    languages,
    projects,
    achievements,
    experience,
  };
}
