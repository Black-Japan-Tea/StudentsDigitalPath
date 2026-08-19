import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { login } from "./helpers";

const prisma = new PrismaClient();

async function cleanupImportScenario(): Promise<void> {
  const student = await prisma.student.findUniqueOrThrow({
    where: { extId1C: "VAVT-00001" },
    select: { id: true },
  });
  const duplicates = await prisma.vacancy.findMany({
    where: {
      externalId: { startsWith: "AGG-MOCK-" },
    },
    select: { id: true },
  });
  const duplicateIds = duplicates.map((item) => item.id);
  if (duplicateIds.length > 0) {
    await prisma.$transaction([
      prisma.skillCandidate.deleteMany({
        where: { sourceType: "VACANCY", sourceId: { in: duplicateIds } },
      }),
      prisma.invitation.deleteMany({
        where: { vacancyId: { in: duplicateIds } },
      }),
      prisma.application.deleteMany({
        where: { vacancyId: { in: duplicateIds } },
      }),
      prisma.vacancyView.deleteMany({
        where: { vacancyId: { in: duplicateIds } },
      }),
      prisma.savedVacancy.deleteMany({
        where: { vacancyId: { in: duplicateIds } },
      }),
      prisma.matchScoreCache.deleteMany({
        where: { vacancyId: { in: duplicateIds } },
      }),
      prisma.vacancyLanguage.deleteMany({
        where: { vacancyId: { in: duplicateIds } },
      }),
      prisma.vacancySkill.deleteMany({
        where: { vacancyId: { in: duplicateIds } },
      }),
      prisma.vacancy.deleteMany({ where: { id: { in: duplicateIds } } }),
    ]);
  }
  await prisma.$transaction([
    prisma.studentDiscipline.deleteMany({
      where: {
        studentId: student.id,
        title: "Эконометрика",
        semester: 8,
      },
    }),
    prisma.studentWork.deleteMany({
      where: {
        studentId: student.id,
        title: "Исследование экспорта",
        year: 2026,
      },
    }),
    prisma.studentSyncChange.updateMany({
      where: {
        studentId: student.id,
        runId: { startsWith: "one-c-" },
        deletedAt: null,
      },
      data: { deletedAt: new Date() },
    }),
    prisma.student.update({
      where: { id: student.id },
      data: { gpa: 4.7, course: 4, groupCode: "Э-401" },
    }),
    prisma.matchScoreCache.updateMany({
      where: { studentId: student.id },
      data: { deletedAt: null },
    }),
  ]);
}

test.beforeEach(async (): Promise<void> => {
  await cleanupImportScenario();
});

test.afterEach(async (): Promise<void> => {
  await cleanupImportScenario();
});

test.afterAll(async (): Promise<void> => {
  await prisma.$disconnect();
});

test("импорт 1С обновляет GPA, формирует пустой diff и пишет историю", async ({ page }) => {
  await login(page, "admin@demo.vavt.ru", /\/analytics/);
  await page.goto("/office/integrations");
  const input = page.locator('input[type="file"]');
  await expect(page.getByText("Выбрать CSV или XLSX", { exact: true })).toBeVisible();
  await expect(input).toHaveClass(/sr-only/);
  await input.setInputFiles([
    { name: "students.csv", mimeType: "text/csv", buffer: Buffer.from("extId1C;gpa;course;groupCode\nVAVT-00001;4,71;4;Э-401\n", "utf8") },
    { name: "disciplines.csv", mimeType: "text/csv", buffer: Buffer.from("extId1C;title;semester;grade;gradeType;credits\nVAVT-00001;Эконометрика;8;5;EXAM;4\n", "utf8") },
    { name: "works.csv", mimeType: "text/csv", buffer: Buffer.from("extId1C;type;title;supervisorName;year;grade\nVAVT-00001;COURSEWORK;Исследование экспорта;Научный руководитель ВАВТ;2026;5\n", "utf8") },
    { name: "languages.csv", mimeType: "text/csv", buffer: Buffer.from("extId1C;language;level;isVerified\nVAVT-00001;Английский;C1;true\n", "utf8") },
  ]);
  await page.getByRole("button", { name: "Запустить импорт" }).first().click();
  await expect(page.getByText("Расхождений нет").first()).toBeVisible();
  const latestRun = page.getByText("Вход: 4 · создано: 2 · обновлено: 1 · без изменений: 1").first();
  await expect(latestRun).toBeVisible();
  const history = page.getByRole("heading", { name: "История изменений эталонного студента" }).locator("xpath=following::div[1]");
  await expect(history).toContainText("gpa");
  await expect(history).toContainText("4.7 → 4.71");

  await page.goto("/office/students");
  await page.getByPlaceholder("Поиск по студенту или программе").fill("VAVT-00001");
  await page.getByRole("button", { name: "Поиск" }).click();
  const studentRow = page.getByText("VAVT-00001", { exact: false }).locator("xpath=ancestor::tr[1]");
  await expect(studentRow).toContainText("4.71");

  const academicPatch = await page.request.patch("/api/students/academic", {
    data: { gpa: 5 },
  });
  expect(academicPatch.status()).toBe(403);
  await expect(academicPatch.json()).resolves.toMatchObject({
    error: expect.stringContaining("только для чтения"),
  });

  await page.goto("/office/integrations");
  const runsBefore = await prisma.integrationRun.count({
    where: { source: "HH" },
  });
  await page.getByRole("button", { name: "Запустить mock-адаптер" }).click();
  await expect.poll(
    () => prisma.integrationRun.count({ where: { source: "HH" } }),
  ).toBe(runsBefore + 1);
  await expect(page.getByText(/Вход: 40 · создано: 40 · обновлено: 0/).first()).toBeVisible();
  const importedVacancies = await prisma.vacancy.findMany({
    where: {
      externalId: { startsWith: "AGG-MOCK-" },
      deletedAt: null,
    },
    select: { source: true, externalUrl: true },
  });
  expect(importedVacancies).toHaveLength(40);
  expect(new Set(importedVacancies.map((item) => item.source))).toEqual(
    new Set(["HH", "TRUDVSEM"]),
  );
  expect(
    importedVacancies.every((item) => item.externalUrl?.startsWith("https://")),
  ).toBe(true);
});
