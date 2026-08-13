import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("анонимный студент видим без ФИО, приватный исчезает из поиска тем же запросом", async ({ browser }) => {
  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  await login(studentPage, "student@demo.vavt.ru", /\/profile/);
  await studentPage.goto("/privacy");
  await studentPage.getByRole("button", { name: /Анонимный/ }).click();
  await expect(studentPage.getByText(/Студент Э-/).first()).toBeVisible();

  const employerContext = await browser.newContext();
  const employerPage = await employerContext.newPage();
  await login(employerPage, "employer@demo.vavt.ru", /\/employer\/candidates/);
  const query = "/employer/candidates?skill=SQL&minGpa=2&sort=score";
  await employerPage.goto(query);
  await expect(employerPage.getByText(/Студент Э-/).first()).toBeVisible();
  await expect(employerPage.getByText("Кузнецова Мария")).toHaveCount(0);

  await studentPage.getByRole("button", { name: /Закрыт/ }).click();
  await expect(studentPage.getByText("Профиль не участвует в поиске работодателей").last()).toBeVisible();
  await employerPage.reload();
  await expect(
    employerPage.getByText(/Студент Э-40[0-9]-1/, { exact: true }),
  ).toHaveCount(0);
  await Promise.all([studentContext.close(), employerContext.close()]);
});
