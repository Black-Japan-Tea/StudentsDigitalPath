import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("выпадающие списки и календарь используют проектные pop-up и закрываются внешним кликом", async ({
  page,
}) => {
  await login(page, "student@demo.vavt.ru", /\/profile/);
  await page.goto("/profile/skills");

  await expect(page.locator('select:not([aria-hidden="true"])')).toHaveCount(0);
  const skillSelect = page.locator(
    'button[aria-label="Навык из справочника"]',
  );
  await skillSelect.click();
  await expect(skillSelect).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(skillSelect.locator("[data-select-chevron]")).not.toHaveCSS(
    "transform",
    "none",
  );
  await page.mouse.click(300, 100);
  await expect(page.getByRole("listbox")).toBeHidden();

  await page.goto("/profile");
  const achievement = page.locator("details").filter({
    hasText: "Добавить достижение",
  });
  await achievement.locator("summary").click();
  await expect(achievement.locator('input[type="date"]')).toHaveCount(0);
  const datePicker = achievement.getByRole("button", {
    name: "Дата достижения",
  });
  await datePicker.click();
  await expect(page.getByRole("dialog", { name: "Выбор даты" })).toBeVisible();
  await page.getByRole("heading", { name: "Цифровой профиль" }).click();
  await expect(page.getByRole("dialog", { name: "Выбор даты" })).toBeHidden();
});

test("меню шапки закрывается кликом вне него", async ({ page }) => {
  await login(page, "student@demo.vavt.ru", /\/profile/);
  const accountMenu = page.locator("header details").nth(1);
  await accountMenu.locator("summary").click();
  await expect(accountMenu).toHaveAttribute("open", "");
  await page.getByRole("heading", { name: "Цифровой профиль" }).click();
  await expect(accountMenu).not.toHaveAttribute("open", "");
});

test("профиль использует единые инициалы и словесные уровни навыков", async ({
  page,
}) => {
  await login(page, "student@demo.vavt.ru", /\/profile/);
  await expect(page.getByText("МК", { exact: true }).first()).toBeVisible();
  await page.goto("/profile/skills");
  await expect(
    page.getByText(/^(Начальный|Уверенный|Продвинутый)$/u).filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(page.getByText(/\b[123]\s*\/\s*3\b/u)).toHaveCount(0);
});

test("статус объясняется проектным tooltip", async ({ page }) => {
  await login(page, "student@demo.vavt.ru", /\/profile/);
  await page.goto("/profile/skills");
  const help = page
    .getByRole("button", { name: /Что означает статус:/ })
    .first();
  await help.focus();
  await expect(help).toHaveAttribute("aria-describedby", /^radix-/);
  const tooltipId = await help.getAttribute("aria-describedby");
  expect(tooltipId).toBeTruthy();
  await expect(page.locator(`[id="${tooltipId}"]`)).toBeVisible();
});

test("переход между страницами возвращает прокрутку к началу", async ({
  page,
}) => {
  await login(page, "student@demo.vavt.ru", /\/profile/);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.getByRole("link", { name: "Навыки", exact: true }).click();
  await expect(page).toHaveURL(/\/profile\/skills/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});
