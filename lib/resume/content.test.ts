import {
  AchievementType,
  InternshipStatus,
  ResumeLocale,
  ResumeTemplate,
  StudentSkillOrigin,
  StudentWorkType,
} from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  buildResumeContent,
  mergeResumeSkillVerification,
  parseResumeContent,
} from "@/lib/resume/content";
import type { StudentProfileData } from "@/lib/privacy/types";

const profile: StudentProfileData = {
  id: "student-1",
  sequenceNumber: 1,
  firstName: "Мария",
  lastName: "Кузнецова",
  middleName: "Александровна",
  photoUrl: null,
  groupCode: "Э-301",
  phone: null,
  personalEmail: null,
  program: { code: "38.03.01", title: "Экономика", level: "BACHELOR" },
  course: 3,
  gpa: 4.7,
  disciplines: [],
  skills: [
    {
      name: "Анализ данных",
      level: 3,
      verified: true,
      origin: StudentSkillOrigin.COURSE,
    },
  ],
  projects: [],
  works: [
    {
      title: "Исследование",
      type: StudentWorkType.COURSEWORK,
      grade: "5",
    },
  ],
  experience: [
    {
      title: "Стажёр",
      employer: "Демо-компания",
      status: InternshipStatus.COMPLETED,
    },
  ],
  achievements: [
    {
      id: "achievement-1",
      title: "Финалист",
      type: AchievementType.CASE_CHAMPIONSHIP,
      date: "2026-01-01",
    },
  ],
  languages: [{ language: "Английский", level: "C1", verified: true }],
};

const legacyContent = {
  fullName: "Кузнецова Мария Александровна",
  headline: "Начинающий специалист",
  summary: "Профиль",
  education: "38.03.01 · Экономика",
  skills: ["Анализ данных · Продвинутый"],
  languages: ["Английский · C1"],
  projects: [],
  achievements: [],
  experience: [],
};

describe("снимок содержимого резюме", () => {
  it("сохраняет происхождение и подтверждение навыка", () => {
    const content = buildResumeContent(
      profile,
      ResumeLocale.RU,
      ResumeTemplate.GENERAL,
    );

    expect(content.skills).toEqual([
      {
        name: "Анализ данных",
        level: "Продвинутый",
        verified: true,
        origin: StudentSkillOrigin.COURSE,
      },
    ]);
  });

  it("читает старый строковый формат без падения", () => {
    expect(parseResumeContent(legacyContent)?.skills).toEqual([
      {
        name: "Анализ данных",
        level: "Продвинутый",
        verified: false,
        origin: StudentSkillOrigin.SELF,
      },
    ]);
  });

  it("обновляет маркер подтверждения по актуальному профилю", () => {
    const parsed = parseResumeContent(legacyContent);
    expect(parsed).not.toBeNull();

    expect(
      mergeResumeSkillVerification(parsed?.skills ?? [], profile.skills),
    ).toEqual([
      {
        name: "Анализ данных",
        level: "Продвинутый",
        verified: true,
        origin: StudentSkillOrigin.COURSE,
      },
    ]);
  });
});
