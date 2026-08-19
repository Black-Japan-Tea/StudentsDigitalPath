import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { login } from "./helpers";

const prisma = new PrismaClient();

test.afterAll(async (): Promise<void> => {
  await prisma.$disconnect();
});

test("студент видит RU/EN резюме, публикует ссылку и публичная страница скрывает контакты", async ({ page, context }) => {
  test.setTimeout(240_000);
  const projectTitle = `E2E-проект по внешней торговле ${Date.now()}`;
  const student = await prisma.student.findUniqueOrThrow({
    where: { extId1C: "VAVT-00001" },
    select: { id: true },
  });
  try {
    await login(page, "student@demo.vavt.ru", /\/profile/);
    await page.getByText("Добавить проект").click();
    const projectForm = page.getByText("Добавить проект").locator("xpath=following-sibling::form[1]");
    await projectForm.locator('input[name="title"]').fill(projectTitle);
    await projectForm.locator('input[name="role"]').fill("Аналитик");
    await projectForm.locator('textarea[name="description"]').fill("Подготовил проверяемую модель экспортного проекта для демонстрации полного сценария.");
    await projectForm.getByRole("button", { name: "Сохранить проект" }).click();
    await expect(page.getByText(projectTitle)).toBeVisible();
    await page.goto("/privacy");
    const publicModeButton = page.getByRole("button", { name: /Публичный/ });
    await publicModeButton.click();
    await expect(publicModeButton).toHaveAttribute("aria-pressed", "true", {
      timeout: 20_000,
    });
    await page.goto("/resume");
    await expect(page.getByText("Основное резюме")).toBeVisible();
    await expect(page.getByText("International resume")).toBeVisible();
    for (const resumeId of ["resume-1-ru", "resume-1-en"] as const) {
      await page.locator(`a[href="/resume/${resumeId}"]`).first().click();
      await expect(page).toHaveURL(new RegExp(`/resume/${resumeId}$`));
      const applyChanges = page.getByRole("button", { name: /Применить \d+ измен/ });
      await expect(applyChanges).toBeVisible();
      await applyChanges.click();
      await expect(applyChanges).toHaveCount(0);
      await expect(page.getByText(projectTitle).last()).toBeVisible();
      const pdfResponse = await page.request.get(`/api/resume/${resumeId}/pdf`);
      expect(pdfResponse.status()).toBe(200);
      expect(pdfResponse.headers()["content-type"]).toContain("application/pdf");
      expect(pdfResponse.headers()["content-disposition"]).toMatch(
        /resume-(ru|en)_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf/,
      );
      const pdf = await pdfResponse.body();
      expect(pdf.subarray(0, 4).toString("ascii")).toBe("%PDF");
      expect(pdf.length).toBeGreaterThan(10_000);
      if (resumeId === "resume-1-ru") {
        await page.getByRole("link", { name: "Назад" }).click();
        await expect(page).toHaveURL(/\/resume$/);
      }
    }
    if (await page.getByRole("button", { name: "Опубликовать" }).count() > 0) {
      await page.getByRole("button", { name: "Опубликовать" }).first().click();
    }
    await expect(page.getByRole("button", { name: "Отозвать ссылку" })).toBeVisible();
    const publicLink = page.getByRole("link", { name: "Публичная ссылка" });
    await expect(publicLink).toBeVisible();
    const publicHref = await publicLink.getAttribute("href");
    expect(publicHref).toMatch(/^\/cv\//);
    const [linkedPage] = await Promise.all([
      page.context().waitForEvent("page"),
      publicLink.click(),
    ]);
    await linkedPage.waitForLoadState("domcontentloaded");
    await expect(linkedPage.getByText("Skills", { exact: true })).toBeVisible();
    await expect(
      linkedPage.locator('[data-skill-verified="true"]').first(),
    ).toBeVisible();
    await linkedPage.close();
    const incognito = await context.browser()?.newContext();
    expect(incognito).toBeTruthy();
    const publicPage = await incognito!.newPage();
    await publicPage.goto(publicHref!);
    await expect(publicPage.getByText("Skills", { exact: true })).toBeVisible();
    await expect(
      publicPage.locator('[data-skill-verified="true"]').first(),
    ).toBeVisible();
    await expect(publicPage.getByText(projectTitle)).toBeVisible();
    await expect(publicPage.getByText("maria@example.test")).toHaveCount(0);
    await incognito!.close();
  } finally {
    await prisma.studentProject.deleteMany({
      where: { studentId: student.id, title: projectTitle },
    });
  }
});
