export interface ProfileCompletionInput {
  educationPresent: boolean;
  skillCount: number;
  projectCount: number;
  languageCount: number;
  achievementCount: number;
  resumeCount: number;
}

export function profileCompletion(input: ProfileCompletionInput): number {
  return (
    (input.educationPresent ? 20 : 0) +
    (input.skillCount >= 5 ? 25 : 0) +
    (input.projectCount >= 1 ? 20 : 0) +
    (input.languageCount >= 1 ? 10 : 0) +
    (input.achievementCount >= 1 ? 10 : 0) +
    (input.resumeCount >= 1 ? 15 : 0)
  );
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle];
  if (upper === undefined) {
    return null;
  }
  if (sorted.length % 2 === 1) {
    return upper;
  }
  const lower = sorted[middle - 1];
  if (lower === undefined) {
    return null;
  }
  return (lower + upper) / 2;
}

export function funnelConversion(formalized: number, views: number): number {
  return views === 0 ? 0 : (formalized / views) * 100;
}

export interface LaborSavingInput {
  baselineMinutes: number;
  actualMinutes: number;
  count: number;
}

export function laborHoursSaved(items: readonly LaborSavingInput[]): number {
  return (
    items.reduce(
      (sum, item) =>
        sum + (item.baselineMinutes - item.actualMinutes) * item.count,
      0,
    ) / 60
  );
}

export function laborSavingPercent(
  savedHours: number,
  staffInScope: number,
  months: number,
): number {
  const capacity = staffInScope * 164 * months;
  return capacity === 0 ? 0 : (savedHours / capacity) * 100;
}

export function paperSavingsRub(completedInternships: number): number {
  return completedInternships * 900;
}

export function suppressSmallGroup<T>(value: T, groupSize: number): T | "n/a" {
  return groupSize < 5 ? "n/a" : value;
}
