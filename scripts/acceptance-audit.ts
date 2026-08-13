import { Role } from "@prisma/client";
import { getAnalytics } from "@/lib/repositories/analytics-repository";
import { getAcceptanceSnapshot } from "@/lib/repositories/acceptance-repository";

async function main(): Promise<void> {
  const user = { id: "acceptance-audit", role: Role.ADMIN };
  const [snapshot, analytics] = await Promise.all([
    getAcceptanceSnapshot(user),
    getAnalytics(user),
  ]);
  const labor = analytics.kpis.laborSavedPercent;
  const checks = [
    {
      name: "Студенты",
      actual: snapshot.students,
      expected: 320,
      passed: snapshot.students === 320,
    },
    {
      name: "Навыки",
      actual: snapshot.skills,
      expected: 200,
      passed: snapshot.skills === 200,
    },
    {
      name: "Работодатели",
      actual: snapshot.employers,
      expected: ">=5",
      passed: snapshot.employers >= 5,
    },
    {
      name: "Вакансии",
      actual: snapshot.vacancies,
      expected: ">=30",
      passed: snapshot.vacancies >= 30,
    },
    {
      name: "Стажировки",
      actual: snapshot.internships,
      expected: 55,
      passed: snapshot.internships === 55,
    },
    {
      name: "Маршрут >= ASSIGNMENT",
      actual: snapshot.advancedInternships,
      expected: ">=50",
      passed: snapshot.advancedInternships >= 50,
    },
    {
      name: "Активные резюме",
      actual: snapshot.resumes,
      expected: ">=300",
      passed: snapshot.resumes >= 300,
    },
    {
      name: "Заполненные профили",
      actual: Math.min(
        snapshot.completedProfiles,
        analytics.kpis.completedProfiles,
      ),
      expected: ">=300",
      passed:
        snapshot.completedProfiles >= 300 &&
        analytics.kpis.completedProfiles >= 300,
    },
    {
      name: "Расхождение эталонного импорта",
      actual: snapshot.referenceDiffPath ?? "нет",
      expected: "reference-diff.json",
      passed: snapshot.referenceImportSucceeded,
    },
    {
      name: "Высвобождено времени",
      actual: typeof labor === "number" ? `${labor.toFixed(1)}%` : labor,
      expected: ">=50%",
      passed: typeof labor === "number" && labor >= 50,
    },
  ];
  console.table(
    checks.map(({ name, actual, expected, passed }) => ({
      Проверка: name,
      Факт: actual,
      Требование: expected,
      Результат: passed ? "PASS" : "FAIL",
    })),
  );
  if (checks.some((check) => !check.passed)) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error("Приёмочный аудит завершился ошибкой", error);
  process.exitCode = 1;
});
