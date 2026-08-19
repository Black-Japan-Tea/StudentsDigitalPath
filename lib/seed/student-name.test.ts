import { describe, expect, it } from "vitest";
import {
  femaleStudentNames,
  maleStudentNames,
  studentNameForOrdinal,
} from "@/lib/seed/student-name";

describe("синтетические ФИО студентов", () => {
  it("согласует фамилии и отчества с женскими именами", () => {
    for (const student of femaleStudentNames) {
      expect(student.lastName).toMatch(/а$/u);
      expect(student.middleName).toMatch(/на$/u);
    }
  });

  it("не использует женские окончания для мужских имён", () => {
    for (const student of maleStudentNames) {
      expect(student.lastName).not.toMatch(/а$/u);
      expect(student.middleName).toMatch(/ич$/u);
    }
  });

  it("детерминированно согласует все 320 демо-ФИО", () => {
    for (let ordinal = 1; ordinal <= 320; ordinal += 1) {
      const student = studentNameForOrdinal(ordinal);
      if (ordinal % 2 === 1) {
        expect(student.lastName).toMatch(/а$/u);
        expect(student.middleName).toMatch(/на$/u);
      } else {
        expect(student.lastName).not.toMatch(/а$/u);
        expect(student.middleName).toMatch(/ич$/u);
      }
    }
  });

  it("создаёт 320 уникальных синтетических ФИО", () => {
    const fullNames = new Set(
      Array.from({ length: 320 }, (_, index) => {
        const student = studentNameForOrdinal(index + 1);
        return `${student.lastName} ${student.firstName} ${student.middleName}`;
      }),
    );

    expect(fullNames.size).toBe(320);
  });

  it("создаёт 320 уникальных имён в формате списка студентов", () => {
    const visibleNames = new Set(
      Array.from({ length: 320 }, (_, index) => {
        const student = studentNameForOrdinal(index + 1);
        return `${student.lastName} ${student.firstName}`;
      }),
    );

    expect(visibleNames.size).toBe(320);
  });

  it("не переиспользует имена после исчерпания уникального пула", () => {
    expect(() => studentNameForOrdinal(339)).toThrow(
      "Исчерпан пул уникальных синтетических имён студентов",
    );
  });
});
