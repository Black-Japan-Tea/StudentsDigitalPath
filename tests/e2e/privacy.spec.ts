import { Prisma, PrismaClient, PrivacyMode } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { defaultPrivacySections } from "../../lib/privacy/filter";
import { profileSectionKeys } from "../../lib/privacy/types";
import { login } from "./helpers";

const prisma = new PrismaClient();
const defaultPrivacySectionsJson = Object.fromEntries(
  profileSectionKeys.map((key) => [key, { ...defaultPrivacySections[key] }]),
) satisfies Prisma.InputJsonObject;

test.afterAll(async (): Promise<void> => {
  await prisma.$disconnect();
});

test("анонимный студент видим без ФИО, приватный исчезает из поиска тем же запросом", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const student = await prisma.student.findUniqueOrThrow({
    where: { extId1C: "VAVT-00001" },
    select: { id: true },
  });
  const studentContext = await browser.newContext();
  const employerContext = await browser.newContext();
  try {
    const studentPage = await studentContext.newPage();
    await login(studentPage, "student@demo.vavt.ru", /\/profile/);
    await studentPage.goto("/privacy");
    await studentPage.getByRole("button", { name: /Анонимный/ }).click();
    await expect(studentPage.getByText(/Студент Э-/).first()).toBeVisible();

    const employerPage = await employerContext.newPage();
    await login(
      employerPage,
      "employer@demo.vavt.ru",
      /\/employer\/vacancies/,
    );
    const query = "/employer/candidates?skill=SQL&minGpa=2&sort=score";
    await employerPage.goto(query);
    const profileLink = employerPage.locator(
      `a[href="/employer/candidates/${student.id}"]`,
    );
    const candidateCard = profileLink.locator(
      "xpath=ancestor::div[contains(@class,'p-6')][1]",
    );
    await expect(candidateCard.getByText(/Студент Э-/)).toBeVisible();
    await expect(candidateCard.getByText("Кузнецова Мария")).toHaveCount(0);

    await studentPage.getByRole("button", { name: /Закрыт/ }).click();
    await expect(
      studentPage
        .getByText("Профиль не участвует в поиске работодателей")
        .last(),
    ).toBeVisible();
    await employerPage.reload();
    await expect(profileLink).toHaveCount(0);
  } finally {
    await prisma.privacySettings.update({
      where: { studentId: student.id },
      data: {
        mode: PrivacyMode.PUBLIC,
        sections: defaultPrivacySectionsJson,
        deletedAt: null,
      },
    });
    await Promise.all([studentContext.close(), employerContext.close()]);
  }
});
