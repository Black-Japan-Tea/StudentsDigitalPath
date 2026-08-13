import { describe, expect, it } from "vitest";
import {
  funnelConversion,
  laborHoursSaved,
  laborSavingPercent,
  median,
  paperSavingsRub,
  profileCompletion,
  suppressSmallGroup,
} from "@/lib/metrics/calculations";

describe("нормативные метрики", () => {
  it("считает заполненность по весам ТЗ", () => {
    expect(
      profileCompletion({
        educationPresent: true,
        skillCount: 5,
        projectCount: 1,
        languageCount: 1,
        achievementCount: 1,
        resumeCount: 1,
      }),
    ).toBe(100);
  });

  it("не начисляет частичные баллы за недостаточное число навыков", () => {
    expect(
      profileCompletion({
        educationPresent: true,
        skillCount: 4,
        projectCount: 0,
        languageCount: 0,
        achievementCount: 0,
        resumeCount: 0,
      }),
    ).toBe(20);
  });

  it("считает медиану нечётного ряда", () => {
    expect(median([8, 3, 5])).toBe(5);
  });

  it("считает медиану чётного ряда", () => {
    expect(median([1, 2, 10, 20])).toBe(6);
  });

  it("возвращает null для пустой медианы", () => {
    expect(median([])).toBeNull();
  });

  it("считает конверсию оформлено к просмотрам", () => {
    expect(funnelConversion(45, 180)).toBe(25);
  });

  it("не делит конверсию на ноль", () => {
    expect(funnelConversion(1, 0)).toBe(0);
  });

  it("считает высвобождённые часы", () => {
    expect(
      laborHoursSaved([{ baselineMinutes: 60, actualMinutes: 15, count: 4 }]),
    ).toBe(3);
  });

  it("считает долю высвобождённого времени относительно ёмкости", () => {
    expect(laborSavingPercent(164, 2, 1)).toBe(50);
  });

  it("считает экономию бумаги по нормативу 900 рублей", () => {
    expect(paperSavingsRub(50)).toBe(45_000);
  });

  it("скрывает управленческий срез меньше пяти", () => {
    expect(suppressSmallGroup(72, 4)).toBe("n/a");
    expect(suppressSmallGroup(72, 5)).toBe(72);
  });
});
