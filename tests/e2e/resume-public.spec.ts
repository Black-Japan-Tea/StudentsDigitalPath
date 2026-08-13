import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("студент видит RU/EN резюме, публикует ссылку и публичная страница скрывает контакты", async ({ page, context }) => {
  await login(page, "student@demo.vavt.ru", /\/profile/);
  await page.getByText("Добавить проект").click();
  const projectForm = page.getByText("Добавить проект").locator("xpath=following-sibling::form[1]");
  await projectForm.locator('input[name="title"]').fill("E2E-проект по внешней торговле");
  await projectForm.locator('input[name="role"]').fill("Аналитик");
  await projectForm.locator('textarea[name="description"]').fill("Подготовил проверяемую модель экспортного проекта для демонстрации полного сценария.");
  await projectForm.getByRole("button", { name: "Сохранить проект" }).click();
  await expect(page.getByText("E2E-проект по внешней торговле")).toBeVisible();
  await page.goto("/privacy");
  await page.getByRole("button", { name: /Публичный/ }).click();
  await page.goto("/resume");
  await expect(page.getByText("Основное резюме")).toBeVisible();
  await expect(page.getByText("International resume")).toBeVisible();
  for (const resumeId of ["resume-1-ru", "resume-1-en"] as const) {
    await page.goto(`/resume/${resumeId}`);
    const applyChanges = page.getByRole("button", { name: /Применить .* изменений/ });
    if (await applyChanges.count()) await applyChanges.click();
    const pdfResponse = await page.request.get(`/api/resume/${resumeId}/pdf`);
    expect(pdfResponse.status()).toBe(200);
    expect(pdfResponse.headers()["content-type"]).toContain("application/pdf");
    const pdf = await pdfResponse.body();
    expect(pdf.subarray(0, 4).toString("ascii")).toBe("%PDF");
    expect(pdf.length).toBeGreaterThan(10_000);
  }
  if (await page.getByRole("button", { name: "Опубликовать" }).count() > 0) {
    await page.getByRole("button", { name: "Опубликовать" }).first().click();
  }
  await expect(page.getByRole("button", { name: "Отозвать ссылку" })).toBeVisible();
  const publicLink = page.getByRole("link", { name: "Публичная ссылка" });
  await expect(publicLink).toBeVisible();
  const publicHref = await publicLink.getAttribute("href");
  expect(publicHref).toMatch(/^\/cv\//);
  const incognito = await context.browser()?.newContext();
  expect(incognito).toBeTruthy();
  const publicPage = await incognito!.newPage();
  await publicPage.goto(publicHref!);
  await expect(publicPage.getByText("Skills", { exact: true })).toBeVisible();
  await expect(publicPage.getByText("E2E-проект по внешней торговле")).toBeVisible();
  await expect(publicPage.getByText("maria@example.test")).toHaveCount(0);
  await incognito!.close();
});
