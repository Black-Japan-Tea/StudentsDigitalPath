import { expect, type Page } from "@playwright/test";

export const demoPassword = "Demo2026!";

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
