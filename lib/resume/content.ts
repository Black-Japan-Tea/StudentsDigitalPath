import { ResumeLocale, ResumeTemplate } from "@prisma/client";
import type { StudentProfileData } from "@/lib/privacy/types";

export interface ResumeContent {
  fullName: string;
  headline: string;
  summary: string;
  education: string;
  skills: string[];
  languages: string[];
  projects: { title: string; description: string; role: string }[];
  achievements: string[];
  experience: { title: string; employer: string }[];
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
    skills: profile.skills.map((skill) => `${skill.name} · ${skill.level}/3`),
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
  const skills = input.skills.filter(
    (item): item is string => typeof item === "string",
  );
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
