import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { login } from "./helpers";

const vacancyTitle = "E2E: аналитик экспортных проектов";
const prisma = new PrismaClient();

test.afterAll(async (): Promise<void> => {
  const student = await prisma.student.findUnique({ where: { extId1C: "VAVT-00001" }, select: { id: true } });
  const vacancies = await prisma.vacancy.findMany({ where: { title: vacancyTitle }, select: { id: true, employerId: true } });
  const vacancyIds = vacancies.map((item) => item.id);
  if (vacancyIds.length > 0) {
    await prisma.$transaction([
      prisma.profileAccessLog.deleteMany({ where: { studentId: student?.id, context: "INVITATION", employerId: { in: vacancies.map((item) => item.employerId) } } }),
      prisma.invitation.deleteMany({ where: { vacancyId: { in: vacancyIds } } }),
      prisma.application.deleteMany({ where: { vacancyId: { in: vacancyIds } } }),
      prisma.vacancyView.deleteMany({ where: { vacancyId: { in: vacancyIds } } }),
      prisma.savedVacancy.deleteMany({ where: { vacancyId: { in: vacancyIds } } }),
      prisma.matchScoreCache.deleteMany({ where: { vacancyId: { in: vacancyIds } } }),
      prisma.vacancyLanguage.deleteMany({ where: { vacancyId: { in: vacancyIds } } }),
      prisma.vacancySkill.deleteMany({ where: { vacancyId: { in: vacancyIds } } }),
      prisma.vacancy.deleteMany({ where: { id: { in: vacancyIds } } }),
    ]);
  }
  await prisma.$disconnect();
});

test("работодатель публикует вакансию, приглашает кандидата и получает контакты после принятия", async ({ browser }) => {
  test.setTimeout(90_000);
  const employerContext = await browser.newContext();
  const employerPage = await employerContext.newPage();
  await login(employerPage, "employer@demo.vavt.ru", /\/employer\/candidates/);
  await employerPage.goto("/employer/vacancies/new");
  await expect(employerPage.getByRole("heading", { name: "Публикация вакансии" })).toBeVisible();
  await employerPage.getByLabel("Название").fill(vacancyTitle);
  await employerPage.getByRole("checkbox", { name: "SQL" }).check();
  await employerPage.getByRole("button", { name: "Рассчитать аудиторию" }).click();
  await expect(employerPage.getByText("Проверьте параметры вакансии перед расчётом")).toHaveCount(0);
  await expect(employerPage.locator("aside").getByText(/^\d+$/)).toBeVisible();
  await employerPage.getByRole("button", { name: "Отправить на модерацию" }).click();
  await expect(employerPage).toHaveURL(/\/employer\/vacancies\/(?!new$)[^/]+$/);
  const vacancyId = employerPage.url().split("/").at(-1);
  expect(vacancyId).toBeTruthy();
  await expect(employerPage.getByText("На модерации")).toBeVisible();

  const careerContext = await browser.newContext();
  const careerPage = await careerContext.newPage();
  await login(careerPage, "career@demo.vavt.ru", /\/analytics/);
  await careerPage.goto("/office/employers");
  const moderationRow = careerPage.getByText(vacancyTitle).locator("..").locator("..");
  await moderationRow.getByRole("button", { name: "Опубликовать" }).click();
  await expect(moderationRow.getByText("Опубликована")).toBeVisible();
  await careerContext.close();

  await employerPage.goto(`/employer/candidates?vacancyId=${vacancyId}&skill=SQL&minGpa=4.0`);
  const candidate = employerPage.getByText(/Кузнецова Мария/).first().locator("xpath=ancestor::div[contains(@class,'min-w-0')][1]");
  await expect(candidate).toBeVisible();
  await candidate.getByRole("link", { name: "Открыть профиль" }).click();
  await expect(employerPage).toHaveURL(/\/employer\/candidates\/[^?]+$/);
  const candidateUrl = employerPage.url();
  await expect(employerPage.getByText("Часть данных скрыта настройками приватности студента")).toBeVisible();
  await employerPage.getByLabel("Вакансия").selectOption({ label: vacancyTitle });
  await employerPage.getByRole("button", { name: "Пригласить" }).click();
  await expect(employerPage).toHaveURL(/\/employer\/applications/);

  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  await login(studentPage, "student@demo.vavt.ru", /\/profile/);
  await studentPage.goto("/applications");
  const invitation = studentPage.getByText(new RegExp(vacancyTitle)).locator("xpath=ancestor::div[contains(@class,'py-4')][1]");
  await invitation.getByRole("button", { name: "Принять" }).click();
  await expect(invitation.getByText("Принято")).toBeVisible();

  await employerPage.goto(candidateUrl);
  await expect(employerPage.getByRole("heading", { name: "Кузнецова Мария Александровна" })).toBeVisible();
  await expect(employerPage.getByText("portfolio1@example.test")).toBeVisible();
  await expect(employerPage.getByText("Контакты раскрыты после подтверждённого взаимодействия")).toBeVisible();

  await studentPage.goto("/privacy");
  await expect(studentPage.getByText("Российский экспортный центр").first()).toBeVisible();
  await Promise.all([employerContext.close(), studentContext.close()]);
});
