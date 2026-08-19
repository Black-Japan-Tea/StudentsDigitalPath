import { expect, test } from "@playwright/test";
import { login, selectCustomOptionByIndex } from "./helpers";

test("аналитика раскрывает нормативные формулы, фильтруется и экспортируется", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await login(page, "management@demo.vavt.ru", /\/analytics/);
  await expect(page.getByRole("heading", { name: "Карьера и трудоустройство" })).toBeVisible();
  for (const chart of [
    "Воронка отклика",
    "Карта дефицита компетенций",
    "Динамика по месяцам",
  ] as const) {
    await expect(page.getByRole("img", { name: chart, exact: true })).toBeVisible();
  }
  await expect(
    page.getByText(
      "Длина полосы показывает, насколько спрос работодателей превышает наличие навыка у студентов.",
      { exact: true },
    ),
  ).toBeVisible();
  const deficitScale = page.getByLabel("Уровни дефицита компетенций");
  await expect(deficitScale.getByText("до 10% — низкий", { exact: true })).toBeVisible();
  await expect(
    deficitScale.getByText("10–30% — заметный", { exact: true }),
  ).toBeVisible();
  await expect(
    deficitScale.getByText("более 30% — критический", { exact: true }),
  ).toBeVisible();
  const funnelSummary = page.getByRole("group", {
    name: "Показатели воронки",
  });
  for (const stage of [
    "Просмотры",
    "Отклики",
    "Приглашения",
    "Оформление",
  ] as const) {
    await expect(funnelSummary.getByText(stage, { exact: true })).toBeVisible();
  }
  await expect(funnelSummary.getByText(/Конверсия: 100\.0%/)).toBeVisible();
  for (const label of [
    "Трудоустроено по профилю",
    "Время закрытия заявки",
    "Высвобождено времени",
    "Заполненных профилей",
  ] as const) {
    const formulaHelp = page.getByRole("button", {
      name: `Формула расчёта: ${label}`,
      exact: true,
    });
    await expect(formulaHelp).toBeVisible();
    await formulaHelp.focus();
    await expect(formulaHelp).toHaveAttribute("aria-describedby", /^radix-/);
    const tooltipId = await formulaHelp.getAttribute("aria-describedby");
    expect(tooltipId).toBeTruthy();
    await expect(page.locator(`[id="${tooltipId}"]`)).toBeVisible();
  }

  const facultyId = await selectCustomOptionByIndex(
    page,
    "Факультет",
    1,
  );
  await page.getByRole("button", { name: "Применить" }).click();
  await expect(page).toHaveURL(new RegExp(`facultyId=${facultyId}`));
  await expect(page.getByText(/Application error|server-side exception/i)).toHaveCount(0);

  const [pdfDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Экспорт PDF" }).click(),
  ]);
  expect(pdfDownload.suggestedFilename()).toMatch(
    /analytics_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf/,
  );
  const [xlsxDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Экспорт XLSX" }).click(),
  ]);
  expect(xlsxDownload.suggestedFilename()).toMatch(/\.xlsx$/);

  const pdf = await page.request.get(`/api/analytics/export/pdf?facultyId=${facultyId}`);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  expect(pdf.headers()["content-disposition"]).toMatch(
    /analytics_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf/,
  );
  expect((await pdf.body()).subarray(0, 4).toString("ascii")).toBe("%PDF");

  const xlsx = await page.request.get(
    `/api/analytics/export/xlsx?facultyId=${facultyId}`,
  );
  expect(xlsx.status()).toBe(200);
  expect(xlsx.headers()["content-type"]).toContain("spreadsheetml");
  expect((await xlsx.body()).length).toBeGreaterThan(5_000);
});
