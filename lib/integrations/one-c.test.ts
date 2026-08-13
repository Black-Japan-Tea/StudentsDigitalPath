import { GradeType, LanguageLevel, StudentWorkType } from "@prisma/client";
import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { MockOneCAdapter } from "@/lib/integrations/one-c";

describe("MockOneCAdapter", () => {
  it("читает фиксированную XLSX-схему из четырёх листов", async () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet([
        { extId1C: "VAVT-00001", gpa: "4,71", course: 4, groupCode: "Э-401" },
      ]),
      "students",
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet([
        {
          extId1C: "VAVT-00001",
          title: "Эконометрика",
          semester: 8,
          grade: 5,
          gradeType: GradeType.EXAM,
          credits: 4,
        },
      ]),
      "disciplines",
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet([
        {
          extId1C: "VAVT-00001",
          type: StudentWorkType.COURSEWORK,
          title: "Исследование экспорта",
          supervisorName: "Научный руководитель ВАВТ",
          year: 2026,
          grade: 5,
        },
      ]),
      "works",
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet([
        {
          extId1C: "VAVT-00001",
          language: "Английский",
          level: LanguageLevel.C1,
          isVerified: true,
        },
      ]),
      "languages",
    );
    const bytes = XLSX.write(workbook, {
      type: "array",
      bookType: "xlsx",
    });
    const file = new File([bytes], "academic.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const result = await new MockOneCAdapter().run([file]);

    expect(result.students).toEqual([
      { extId1C: "VAVT-00001", gpa: 4.71, course: 4, groupCode: "Э-401" },
    ]);
    expect(result.disciplines[0]?.gradeType).toBe(GradeType.EXAM);
    expect(result.works[0]?.type).toBe(StudentWorkType.COURSEWORK);
    expect(result.languages[0]).toMatchObject({
      level: LanguageLevel.C1,
      isVerified: true,
    });
  });
});
