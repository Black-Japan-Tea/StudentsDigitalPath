import {
  AchievementType,
  PrivacyMode,
  StudentSkillOrigin,
} from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  defaultPrivacySections,
  filterStudentProfile,
  privacyPreset,
} from "@/lib/privacy/filter";
import type { StudentProfileData } from "@/lib/privacy/types";

const profile: StudentProfileData = {
  id: "student-1",
  sequenceNumber: 7,
  firstName: "Мария",
  lastName: "Кузнецова",
  middleName: "Александровна",
  photoUrl: "/photo.jpg",
  groupCode: "Э-402",
  phone: "+7 900 000-00-00",
  personalEmail: "maria@example.test",
  program: { code: "38.03.01", title: "Экономика", level: "BACHELOR" },
  course: 4,
  gpa: 4.7,
  disciplines: [{ id: "discipline-1", title: "Эконометрика", grade: "5" }],
  skills: [
    {
      name: "SQL",
      level: 2,
      verified: true,
      origin: StudentSkillOrigin.COURSE,
    },
  ],
  projects: [
    {
      id: "project-1",
      title: "Экспорт",
      description: "Проект",
      role: "Аналитик",
    },
  ],
  works: [{ title: "Исследование", type: "COURSEWORK", grade: "5" }],
  experience: [],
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

describe("фильтр приватности", () => {
  it("полностью исключает приватный профиль из поиска партнёра", () => {
    expect(
      filterStudentProfile(
        profile,
        {
          mode: PrivacyMode.PRIVATE,
          sections: privacyPreset(PrivacyMode.PRIVATE),
        },
        "partners",
      ),
    ).toBeNull();
  });

  it("скрывает личность и контакты в анонимном режиме", () => {
    const visible = filterStudentProfile(
      profile,
      {
        mode: PrivacyMode.ANONYMOUS,
        sections: privacyPreset(PrivacyMode.ANONYMOUS),
      },
      "partners",
    );
    expect(visible?.displayName).toBe("Студент Э-402-7");
    expect(visible?.photoUrl).toBeNull();
    expect(visible?.contacts).toBeNull();
  });

  it("сохраняет анонимность даже при устаревших разрешающих тумблерах", () => {
    const visible = filterStudentProfile(
      profile,
      {
        mode: PrivacyMode.ANONYMOUS,
        sections: defaultPrivacySections,
      },
      "partners",
    );
    expect(visible?.displayName).toBe("Студент Э-402-7");
    expect(visible?.contacts).toBeNull();
  });

  it("деанонимизирует профиль после разрешённого события", () => {
    const visible = filterStudentProfile(
      profile,
      {
        mode: PrivacyMode.ANONYMOUS,
        sections: privacyPreset(PrivacyMode.ANONYMOUS),
      },
      "partners",
      true,
    );
    expect(visible?.displayName).toBe("Кузнецова Мария Александровна");
    expect(visible?.photoUrl).toBe("/photo.jpg");
    expect(visible?.contacts?.email).toBe("maria@example.test");
    expect(visible?.hiddenSections).not.toContain("identity");
    expect(visible?.hiddenSections).not.toContain("contacts");
  });

  it("скрывает дисциплины по умолчанию", () => {
    const visible = filterStudentProfile(
      profile,
      { mode: PrivacyMode.PUBLIC, sections: defaultPrivacySections },
      "partners",
    );
    expect(visible?.disciplines).toBeNull();
  });

  it("показывает дисциплины партнёру только после явного разрешения", () => {
    const sections = structuredClone(defaultPrivacySections);
    sections.disciplines.partners = true;
    const visible = filterStudentProfile(
      profile,
      { mode: PrivacyMode.CUSTOM, sections },
      "partners",
    );
    expect(visible?.disciplines).toEqual(profile.disciplines);
  });

  it("публичной аудитории отдаёт только разрешённые разделы", () => {
    const visible = filterStudentProfile(
      profile,
      { mode: PrivacyMode.PUBLIC, sections: defaultPrivacySections },
      "public",
    );
    expect(visible?.skills).not.toBeNull();
    expect(visible?.contacts).toBeNull();
    expect(visible?.gpa).toBeNull();
    expect(visible?.disciplines).toBeNull();
  });
});
