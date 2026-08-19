import { expect, type Locator, type Page } from "@playwright/test";

export const demoPassword = "Demo2026!";

export async function followSortLink(
  page: Page,
  link: Locator,
  key: string,
): Promise<"asc" | "desc"> {
  const href = await link.getAttribute("href");
  if (!href) throw new Error(`У ссылки сортировки ${key} отсутствует href`);
  const direction = new URL(href, page.url()).searchParams.get("direction");
  if (direction !== "asc" && direction !== "desc") {
    throw new Error(`У ссылки сортировки ${key} некорректное направление`);
  }
  await Promise.all([
    page.waitForURL(
      (url) =>
        url.searchParams.get("sort") === key &&
        url.searchParams.get("direction") === direction,
      { timeout: 20_000 },
    ),
    link.click(),
  ]);
  return direction;
}

async function selectOpenOptionByValue(
  page: Page,
  value: string,
): Promise<void> {
  const option = page.locator(
    `[role="option"][data-option-value="${value}"]`,
  );
  await expect(option).toBeAttached();
  await option.focus();
  await option.press("Enter");
}

export async function login(page: Page, email: string, expectedPath: RegExp): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Электронная почта").fill(email);
  await page.getByLabel("Пароль").fill(demoPassword);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(expectedPath, { timeout: 30_000 });
}

export async function loginApi(baseURL: string, email: string): Promise<string> {
  const csrfResponse = await fetch(`${baseURL}/api/auth/csrf`);
  const csrf = await csrfResponse.json() as { csrfToken?: string };
  if (!csrf.csrfToken) throw new Error("Не получен CSRF-токен Auth.js");
  const response = await fetch(`${baseURL}/api/auth/callback/credentials`, { method: "POST", redirect: "manual", headers: { "Content-Type": "application/x-www-form-urlencoded", cookie: csrfResponse.headers.get("set-cookie") ?? "" }, body: new URLSearchParams({ csrfToken: csrf.csrfToken, email, password: demoPassword, json: "true" }) });
  const cookies = response.headers.getSetCookie().map((value) => value.split(";")[0]).filter((value): value is string => Boolean(value));
  if (!cookies.length) throw new Error(`Не удалось авторизовать ${email}`);
  return cookies.join("; ");
}

export async function selectCustomOption(
  page: Page,
  label: string,
  value: string,
): Promise<void> {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await selectOpenOptionByValue(page, value);
}

export async function selectCustomOptionByLabel(
  page: Page,
  fieldLabel: string,
  optionLabel: string,
): Promise<void> {
  await page.getByRole("combobox", { name: fieldLabel, exact: true }).click();
  const option = page.getByRole("option", { name: optionLabel, exact: true });
  await option.focus();
  await option.press("Enter");
}

export async function selectCustomOptionByIndex(
  page: Page,
  fieldLabel: string,
  index: number,
): Promise<string> {
  await page.getByRole("combobox", { name: fieldLabel, exact: true }).click();
  const option = page.getByRole("option").nth(index);
  const value = await option.getAttribute("data-option-value");
  if (value === null) throw new Error(`Не найдено значение поля «${fieldLabel}»`);
  await option.focus();
  await option.press("Enter");
  return value;
}

export async function selectCustomOptionWithin(
  container: Locator,
  page: Page,
  fieldLabel: string,
  value: string,
): Promise<void> {
  await container.getByRole("combobox", { name: fieldLabel, exact: true }).click();
  await selectOpenOptionByValue(page, value);
}

export async function chooseCustomDate(
  container: Locator,
  page: Page,
  fieldLabel: string,
  value: string,
): Promise<void> {
  await container.getByRole("button", { name: fieldLabel, exact: true }).click();
  await page.locator(`button[data-date-value="${value}"]`).click();
}
