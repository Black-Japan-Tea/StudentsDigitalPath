import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { login, loginApi } from "./helpers";
import {
  prepareFullCycleInternship,
  restoreFullCycleInternship,
} from "./internship-fixture";

const prisma = new PrismaClient();

test.beforeAll(async (): Promise<void> => {
  await prepareFullCycleInternship(prisma);
});

test.afterAll(async (): Promise<void> => {
  try {
    await restoreFullCycleInternship(prisma);
  } finally {
    await prisma.$disconnect();
  }
});

test("API запрещает перескок статуса ЭДО", async ({ page, request }) => {
  await login(page, "student020@demo.vavt.ru", /\/profile/);
  const cookies = await page.context().cookies();
  const response = await request.post("/api/internships/internship-010/transition", {
    headers: { cookie: cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ") },
    data: { targetStatus: "COMPLETED" },
  });
  expect(response.status()).toBe(422);
});

test("студент не может менять чужую стажировку", async ({ request, baseURL }) => {
  const origin = baseURL ?? "http://localhost:3000";
  const cookie = await loginApi(origin, "student@demo.vavt.ru");
  const response = await request.post("/api/internships/internship-010/transition", {
    headers: { cookie },
    data: { targetStatus: "SUBMITTED" },
  });
  expect(response.status()).toBe(403);
});

test("завершённая оценка работодателя замыкает маршрут и создаёт подтверждённые навыки", async ({ page }) => {
  await login(page, "employer@demo.vavt.ru", /\/employer\/vacancies/);
  await page.goto("/employer/internships/internship-004");
  await expect(page.getByRole("heading", { name: "Оценка работодателя" })).toBeVisible();
  await page.getByLabel("ФИО руководителя").fill("Алексей Сергеевич Смирнов");
  await page.getByRole("button", { name: "Назначить руководителя" }).click();
  await expect(page.getByText("Алексей Сергеевич Смирнов").first()).toBeVisible();
  await page.getByRole("button", { name: "Подписать оценку и завершить стажировку" }).click();
  await expect(page.getByText("Завершена").first()).toBeVisible();
  const evaluationLink = page.getByRole("link", { name: "Скачать Оценка руководителя" });
  await expect(evaluationLink).toBeVisible();
  const href = await evaluationLink.getAttribute("href");
  expect(href).toBeTruthy();
  const evaluationPdf = await page.request.get(href!);
  expect(evaluationPdf.status()).toBe(200);
  expect(evaluationPdf.headers()["content-type"]).toContain("application/pdf");
  expect(evaluationPdf.headers()["content-disposition"]).toMatch(
    /evaluation_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf/,
  );
  expect((await evaluationPdf.body()).subarray(0, 4).toString("ascii")).toBe("%PDF");
});

test("полный маршрут ЭДО проходит все девять основных статусов", async ({ request, baseURL, browser }) => {
  test.setTimeout(60_000);
  const origin = baseURL ?? "http://localhost:3000";
  const studentCookie = await loginApi(origin, "student020@demo.vavt.ru");
  const deptCookie = await loginApi(origin, "dept@demo.vavt.ru");
  const careerCookie = await loginApi(origin, "career@demo.vavt.ru");
  const transitions = [{ cookie: studentCookie, targetStatus: "SUBMITTED", expectedStatus: "DEPT_REVIEW" }, { cookie: deptCookie, targetStatus: "CONTRACT", expectedStatus: "CONTRACT" }, { cookie: careerCookie, targetStatus: "ASSIGNMENT", expectedStatus: "ASSIGNMENT" }] as const;
  for (const transition of transitions) {
    const response = await request.post("/api/internships/internship-010/transition", { headers: { cookie: transition.cookie }, data: { targetStatus: transition.targetStatus } });
    const body = await response.json() as { status?: string; error?: string };
    expect(response.status(), `${transition.targetStatus}: ${body.error ?? ""}`).toBe(200);
    expect(body.status).toBe(transition.expectedStatus);
  }
  const supervisorResponse = await request.post("/api/internships/internship-010/transition", { headers: { cookie: deptCookie }, data: { targetStatus: "IN_PROGRESS" } });
  expect(supervisorResponse.status()).toBe(422);
  const deptBrowser = await browser.newContext();
  const deptUi = await deptBrowser.newPage();
  await login(deptUi, "dept@demo.vavt.ru", /\/office\/inbox/);
  await deptUi.goto("/office/internships/internship-010");
  await deptUi.getByLabel("Руководитель от вуза").fill("Наталья Сергеевна Романова");
  await deptUi.getByRole("button", { name: "Назначить руководителя от вуза" }).click();
  await expect(deptUi.getByText("Наталья Сергеевна Романова").first()).toBeVisible();
  await deptBrowser.close();
  for (const transition of [{ cookie: deptCookie, targetStatus: "IN_PROGRESS" }, { cookie: studentCookie, targetStatus: "REPORT" }, { cookie: studentCookie, targetStatus: "EVALUATION" }] as const) {
    const transitionResponse = await request.post("/api/internships/internship-010/transition", { headers: { cookie: transition.cookie }, data: { targetStatus: transition.targetStatus } });
    const transitionBody = await transitionResponse.json() as { error?: string };
    expect(transitionResponse.status(), `${transition.targetStatus}: ${transitionBody.error ?? ""}`).toBe(200);
  }
  const employerCookie = await loginApi(origin, "employer@demo.vavt.ru");
  const response = await request.post("/api/internships/internship-010/evaluate", { headers: { cookie: employerCookie }, data: { overallScore: 4.5, comment: "Студент успешно завершил полный демонстрационный маршрут практики.", wouldHire: true } });
  const result = await response.json() as { status?: string; awardedSkills?: number; error?: string };
  expect(response.status(), result.error ?? "").toBe(200);
  expect(result.status).toBe("COMPLETED");
  expect(result.awardedSkills).toBeGreaterThan(0);
  const studentPage = await browser.newContext();
  const studentUi = await studentPage.newPage();
  await login(studentUi, "student020@demo.vavt.ru", /\/profile/);
  await expect(
    studentUi.getByLabel("Подтверждён работодателем").first(),
  ).toBeVisible();
  await studentUi.goto("/internships/internship-010");
  await expect(studentUi.getByText("Система").first()).toBeVisible();
  for (const transition of ["Черновик → Отправлена", "Отправлена → На согласовании кафедры", "На согласовании кафедры → Договор", "Договор → Направление", "Направление → Практика идёт", "Практика идёт → Отчёт", "Отчёт → Оценка работодателя", "Оценка работодателя → Завершена"] as const) {
    await expect(studentUi.getByText(transition, { exact: true }).first()).toBeVisible();
  }
  await studentPage.close();
});
