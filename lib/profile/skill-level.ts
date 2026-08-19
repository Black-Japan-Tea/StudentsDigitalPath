import { ru } from "@/locales/ru";

const skillLevelLabels: Readonly<Record<1 | 2 | 3, string>> = {
  1: ru.profile.levelBeginnerLabel,
  2: ru.profile.levelConfidentLabel,
  3: ru.profile.levelAdvancedLabel,
};

export function skillLevelLabel(level: number): string {
  if (level !== 1 && level !== 2 && level !== 3) {
    throw new Error("Уровень навыка должен быть от 1 до 3");
  }
  return skillLevelLabels[level];
}
