import { describe, expect, it } from "vitest";
import { calculateMatchScore } from "@/lib/matching/score";
import type {
  StudentMatchInput,
  VacancyMatchInput,
} from "@/lib/matching/types";

const baseStudent: StudentMatchInput = {
  gpa: 4.5,
  programId: "program-economics",
  course: 4,
  skills: [
    { skillId: "sql", name: "SQL", level: 2 },
    { skillId: "ved", name: "ВЭД", level: 3 },
    { skillId: "excel", name: "Excel", level: 2 },
  ],
  languages: [{ language: "Английский", level: "B2" }],
  projects: [],
  internships: [],
};

const baseVacancy: VacancyMatchInput = {
  minGpa: 4.2,
  targetProgramIds: ["program-economics"],
  targetCourses: [4],
  skills: [
    { skillId: "sql", name: "SQL", minLevel: 2, isRequired: true },
    { skillId: "ved", name: "ВЭД", minLevel: 2, isRequired: true },
    { skillId: "excel", name: "Excel", minLevel: 1, isRequired: false },
  ],
  languages: [{ language: "Английский", level: "B2" }],
};

describe("calculateMatchScore", () => {
  it("возвращает 95 без релевантного опыта при полном совпадении остальных компонентов", () => {
    const result = calculateMatchScore(baseStudent, baseVacancy);
    expect(result.score).toBe(95);
    expect(result.breakdown).toEqual({ R: 1, D: 1, G: 1, L: 1, P: 1, E: 0 });
  });

  it("считает обязательные навыки полностью покрытыми при отсутствии требований", () => {
    const result = calculateMatchScore(baseStudent, {
      ...baseVacancy,
      skills: baseVacancy.skills.filter((skill) => !skill.isRequired),
    });
    expect(result.breakdown.R).toBe(1);
  });

  it("даёт половинный вес навыку на один уровень ниже", () => {
    const result = calculateMatchScore(
      { ...baseStudent, skills: [{ skillId: "sql", name: "SQL", level: 1 }] },
      {
        ...baseVacancy,
        skills: [
          { skillId: "sql", name: "SQL", minLevel: 2, isRequired: true },
        ],
      },
    );
    expect(result.breakdown.R).toBe(0.5);
  });

  it("не засчитывает навык ниже требования более чем на один уровень", () => {
    const result = calculateMatchScore(
      { ...baseStudent, skills: [{ skillId: "sql", name: "SQL", level: 1 }] },
      {
        ...baseVacancy,
        skills: [
          { skillId: "sql", name: "SQL", minLevel: 3, isRequired: true },
        ],
      },
    );
    expect(result.breakdown.R).toBe(0);
  });

  it("не учитывает уровень желательного навыка", () => {
    const result = calculateMatchScore(
      {
        ...baseStudent,
        skills: [{ skillId: "excel", name: "Excel", level: 1 }],
      },
      {
        ...baseVacancy,
        skills: [
          { skillId: "excel", name: "Excel", minLevel: 3, isRequired: false },
        ],
      },
    );
    expect(result.breakdown.D).toBe(1);
  });

  it("считает желательные навыки покрытыми при отсутствии требований", () => {
    const result = calculateMatchScore(baseStudent, {
      ...baseVacancy,
      skills: baseVacancy.skills.filter((skill) => skill.isRequired),
    });
    expect(result.breakdown.D).toBe(1);
  });

  it("снижает компонент GPA на 0.3 при отставании от порога на 0.3", () => {
    const result = calculateMatchScore(
      { ...baseStudent, gpa: 3.9 },
      baseVacancy,
    );
    expect(result.breakdown.G).toBeCloseTo(0.7, 10);
  });

  it("ограничивает компонент GPA нулём", () => {
    const result = calculateMatchScore(
      { ...baseStudent, gpa: 2 },
      { ...baseVacancy, minGpa: 4.5 },
    );
    expect(result.breakdown.G).toBe(0);
  });

  it("даёт единицу GPA при отсутствии порога", () => {
    const result = calculateMatchScore(baseStudent, {
      ...baseVacancy,
      minGpa: null,
    });
    expect(result.breakdown.G).toBe(1);
  });

  it("считает языки покрытыми при отсутствии требований", () => {
    const result = calculateMatchScore(baseStudent, {
      ...baseVacancy,
      languages: [],
    });
    expect(result.breakdown.L).toBe(1);
  });

  it("сравнивает уровни языка по шкале CEFR", () => {
    const result = calculateMatchScore(baseStudent, {
      ...baseVacancy,
      languages: [{ language: "Английский", level: "C1" }],
    });
    expect(result.breakdown.L).toBe(0);
  });

  it("даёт единицу при совпадении программы и курса", () => {
    expect(calculateMatchScore(baseStudent, baseVacancy).breakdown.P).toBe(1);
  });

  it("даёт половину при совпадении только программы", () => {
    const result = calculateMatchScore(baseStudent, {
      ...baseVacancy,
      targetCourses: [3],
    });
    expect(result.breakdown.P).toBe(0.5);
  });

  it("даёт половину при единственном заданном и совпавшем измерении", () => {
    const result = calculateMatchScore(baseStudent, {
      ...baseVacancy,
      targetCourses: [],
    });
    expect(result.breakdown.P).toBe(0.5);
  });

  it("даёт единицу при отсутствии целевых программ и курсов", () => {
    const result = calculateMatchScore(baseStudent, {
      ...baseVacancy,
      targetProgramIds: [],
      targetCourses: [],
    });
    expect(result.breakdown.P).toBe(1);
  });

  it("даёт единицу опыту с пересечением по двум навыкам", () => {
    const result = calculateMatchScore(
      {
        ...baseStudent,
        projects: [{ skillIds: ["sql", "ved"], completed: true }],
      },
      baseVacancy,
    );
    expect(result.breakdown.E).toBe(1);
    expect(result.score).toBe(100);
  });

  it("даёт половину опыту с пересечением по одному навыку", () => {
    const result = calculateMatchScore(
      { ...baseStudent, projects: [{ skillIds: ["sql"], completed: true }] },
      baseVacancy,
    );
    expect(result.breakdown.E).toBe(0.5);
  });

  it("не учитывает незавершённую стажировку как опыт", () => {
    const result = calculateMatchScore(
      {
        ...baseStudent,
        internships: [{ skillIds: ["sql", "ved"], completed: false }],
      },
      baseVacancy,
    );
    expect(result.breakdown.E).toBe(0);
  });

  it("формирует объяснение отсутствующих навыков", () => {
    const result = calculateMatchScore(
      { ...baseStudent, skills: [] },
      baseVacancy,
    );
    expect(result.missingRequired).toEqual([
      { skill: "SQL", requiredLevel: 2, studentLevel: 0 },
      { skill: "ВЭД", requiredLevel: 2, studentLevel: 0 },
    ]);
    expect(result.hint).toBe("Не хватает обязательных навыков: 2");
  });

  it("округляет итоговое соответствие до целого", () => {
    const result = calculateMatchScore({ ...baseStudent, gpa: 4 }, baseVacancy);
    expect(Number.isInteger(result.score)).toBe(true);
  });
});
