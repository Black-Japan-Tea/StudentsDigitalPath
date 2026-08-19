import { describe, expect, it } from "vitest";
import { skillLevelLabel } from "@/lib/profile/skill-level";

describe("словесные уровни навыков", () => {
  it.each([
    [1, "Начальный"],
    [2, "Уверенный"],
    [3, "Продвинутый"],
  ])("преобразует уровень %i в понятную подпись", (level, expected) => {
    expect(skillLevelLabel(level)).toBe(expected);
  });

  it("отклоняет значение вне нормативного диапазона", () => {
    expect(() => skillLevelLabel(0)).toThrowError(
      "Уровень навыка должен быть от 1 до 3",
    );
  });
});
