import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";
import { login } from "./helpers";

const prisma = new PrismaClient();

test.afterAll(async (): Promise<void> => {
  await prisma.$disconnect();
});

async function expectHealthyPage(page: Page, href: string): Promise<void> {
  const response = await page.goto(href);
  expect(response?.status(), href).toBeLessThan(500);
  await expect(page.getByText(/Application error|server-side exception/i)).toHaveCount(0);
  await expect(page.locator("main")).toBeVisible();
}

const quickLoginRoles = [
  ["Студент", /\/profile/],
  ["Работодатель", /\/employer\/vacancies/],
  ["Кафедра / деканат", /\/office\/inbox/],
  ["Отдел карьеры", /\/analytics/],
  ["Руководство", /\/analytics/],
  ["Администратор", /\/analytics/],
] as const;

test("стартовый экран помещается на desktop и использует единый знак Академии", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/login");

  await expect(page.getByAltText("Логотип ВАВТ")).toHaveCount(1);
  await expect(
    page.getByText("Всероссийская академия внешней торговли", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Министерства экономического развития Российской Федерации",
      { exact: true },
    ),
  ).toBeVisible();
  const logoHeight = await page
    .getByAltText("Логотип ВАВТ")
    .evaluate((logo) => logo.getBoundingClientRect().height);
  expect(logoHeight).toBeGreaterThanOrEqual(150);
  for (const [label] of quickLoginRoles) {
    await expect(page.getByRole("button", { name: label, exact: true })).toBeVisible();
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight,
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await expect(page.locator('link[rel~="icon"]').first()).toHaveAttribute(
    "href",
    /vavt-crest\.svg/,
  );
});

for (const [label, destination] of quickLoginRoles) {
  test(`кнопка быстрого входа «${label}» открывает ролевой контур`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.goto("/login");
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page).toHaveURL(destination, { timeout: 30_000 });
  });
}

test("оболочка открывает уведомления, меню роли и каждый пункт навигации", async ({
  page,
}) => {
  test.setTimeout(300_000);
  await login(page, "student@demo.vavt.ru", /\/profile/);

  const notificationButton = page.getByLabel("Уведомления");
  const profileButton = page.locator("header details").nth(1).locator("summary");
  const [notificationHeight, profileHeight] = await Promise.all([
    notificationButton.evaluate((button) => button.getBoundingClientRect().height),
    profileButton.evaluate((button) => button.getBoundingClientRect().height),
  ]);
  expect(Math.abs(notificationHeight - profileHeight)).toBeLessThanOrEqual(1);

  await notificationButton.click();
  await expect(page.getByText("Новое приглашение")).toBeVisible();
  await page
    .getByText("Новое приглашение")
    .first()
    .locator("xpath=ancestor::a[1]")
    .click();
  await expect(page.locator("main")).toBeVisible();

  await page.locator("header details").nth(1).locator("summary").click();
  await expect(page.getByText("Учётная запись")).toBeVisible();
  await expect(page.getByRole("button", { name: "Выйти" })).toBeVisible();
  await page.getByRole("link", { name: "Перейти на главную" }).click();
  await expect(page).toHaveURL(/\/profile/);

  const hrefs = await page
    .getByRole("navigation", { name: "Основная навигация" })
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs).toEqual([
    "/profile",
    "/profile/skills",
    "/resume",
    "/privacy",
    "/vacancies",
    "/applications",
    "/internships",
  ]);
  for (const href of hrefs) {
    expect(href).toBeTruthy();
    await page
      .getByRole("navigation", { name: "Основная навигация" })
      .locator(`a[href="${href}"]`)
      .click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.getByText(/Application error|server-side exception/i)).toHaveCount(0);
    await expect(page.locator("main")).toBeVisible();
  }

  const accountMenu = page.locator("header details").nth(1);
  if ((await accountMenu.getAttribute("open")) === null) {
    await accountMenu.locator("summary").click();
  }
  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("на узком экране основная навигация доступна через боковую панель", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, "student@demo.vavt.ru", /\/profile/);

  const openNavigation = page.getByRole("button", {
    name: "Открыть навигацию",
  });
  await expect(openNavigation).toBeVisible();
  await openNavigation.click();

  const navigationDialog = page.getByRole("dialog", {
    name: "Основная навигация",
  });
  await expect(navigationDialog).toBeVisible();
  await expect(
    navigationDialog.getByText("Цифровой путь студента", { exact: true }),
  ).toBeVisible();
  await expect(
    navigationDialog.getByText("ВАВТ Минэкономразвития России", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    navigationDialog.getByRole("link", { name: "Резюме" }),
  ).toBeVisible();

  await navigationDialog.getByRole("link", { name: "Резюме" }).click();
  await expect(page).toHaveURL(/\/resume$/);
  await expect(navigationDialog).toBeHidden();

  await openNavigation.click();
  await expect(navigationDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(navigationDialog).toBeHidden();
});

test("статусы навыков не переносятся, а иконка выровнена с текстом", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await login(page, "student@demo.vavt.ru", /\/profile/);
  await page.goto("/profile/skills");

  const selfReportedStatus = page
    .getByText("Добавлен студентом", { exact: true })
    .first()
    .locator("..");
  const verifiedStatus = page
    .getByText("Подтверждён кафедрой", { exact: true })
    .first()
    .locator("..");

  await expect(selfReportedStatus).toHaveCSS("white-space", "nowrap");
  await expect(verifiedStatus).toHaveCSS("white-space", "nowrap");
  const centerDelta = await verifiedStatus.evaluate((status) => {
    const label = status.querySelector("span");
    const icon = status.querySelector("svg");
    if (!label || !icon) {
      return Number.POSITIVE_INFINITY;
    }
    const labelBox = label.getBoundingClientRect();
    const iconBox = icon.getBoundingClientRect();
    return Math.abs(
      labelBox.top + labelBox.height / 2 - (iconBox.top + iconBox.height / 2),
    );
  });
  expect(centerDelta).toBeLessThanOrEqual(1);
});

test("все ролевые и вложенные страницы ТЗ открываются без серверной ошибки", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const demoStudent = await prisma.student.findUniqueOrThrow({
    where: { extId1C: "VAVT-00001" },
    select: { id: true },
  });
  const routeStudent = await prisma.user.findUniqueOrThrow({
    where: { email: "student020@demo.vavt.ru" },
    select: {
      student: {
        select: {
          id: true,
          internships: {
            where: { deletedAt: null },
            select: { id: true },
            take: 1,
          },
          resumes: {
            where: { deletedAt: null },
            select: { id: true },
            take: 1,
          },
        },
      },
    },
  });
  const routeStudentInternship = routeStudent.student?.internships[0];
  const routeStudentResume = routeStudent.student?.resumes[0];
  if (!routeStudentInternship) {
    throw new Error("У маршрутного демо-студента нет стажировки");
  }
  if (!routeStudentResume) {
    throw new Error("У маршрутного демо-студента нет резюме");
  }
  await prisma.privacySettings.update({
    where: { studentId: demoStudent.id },
    data: { mode: "PUBLIC", deletedAt: null },
  });
  const deptUser = await prisma.user.findUniqueOrThrow({
    where: { email: "dept@demo.vavt.ru" },
    select: { staffProfile: { select: { facultyId: true } } },
  });
  const employerUser = await prisma.user.findUniqueOrThrow({
    where: { email: "employer@demo.vavt.ru" },
    select: { employerUser: { select: { employerId: true } } },
  });
  const employerId = employerUser.employerUser?.employerId;
  const facultyId = deptUser.staffProfile?.facultyId;
  if (!employerId) throw new Error("Демо-работодатель не связан с организацией");
  if (!facultyId) throw new Error("Демо-сотрудник кафедры не связан с факультетом");
  const [employerInternship, deptInternship, vacancy] =
    await Promise.all([
      prisma.internship.findFirstOrThrow({
        where: { employerId, deletedAt: null },
        select: { id: true },
      }),
      prisma.internship.findFirstOrThrow({
        where: {
          student: { program: { facultyId } },
          deletedAt: null,
        },
        select: { id: true },
      }),
      prisma.vacancy.findFirstOrThrow({
        where: { employerId, deletedAt: null },
        select: { id: true },
      }),
    ]);

  const scenarios = [
    {
      email: "student020@demo.vavt.ru",
      expected: /\/profile/,
      routes: [
        "/profile",
        "/profile?preview=partners",
        "/profile/skills",
        "/resume",
        `/resume/${routeStudentResume.id}`,
        "/privacy",
        "/vacancies",
        `/vacancies/${vacancy.id}`,
        "/applications",
        "/internships",
        `/internships/${routeStudentInternship.id}`,
      ],
    },
    {
      email: "employer@demo.vavt.ru",
      expected: /\/employer\/vacancies/,
      routes: [
        "/employer/vacancies",
        "/employer/vacancies/new",
        `/employer/vacancies/${vacancy.id}`,
        "/employer/candidates",
        `/employer/candidates/${demoStudent.id}`,
        "/employer/applications",
        `/employer/internships/${employerInternship.id}`,
      ],
    },
    {
      email: "dept@demo.vavt.ru",
      expected: /\/office\/inbox/,
      routes: [
        "/office/inbox",
        "/office/internships",
        `/office/internships/${deptInternship.id}`,
        "/office/students",
      ],
    },
    {
      email: "career@demo.vavt.ru",
      expected: /\/analytics/,
      routes: [
        "/analytics",
        "/office/inbox",
        "/office/internships",
        `/office/internships/${deptInternship.id}`,
        "/office/students",
        "/office/employers",
        "/office/skills",
        "/office/norms",
        "/office/integrations",
      ],
    },
    {
      email: "management@demo.vavt.ru",
      expected: /\/analytics/,
      routes: ["/analytics"],
    },
    {
      email: "admin@demo.vavt.ru",
      expected: /\/analytics/,
      routes: [
        "/analytics",
        "/office/inbox",
        "/office/internships",
        `/office/internships/${deptInternship.id}`,
        "/office/students",
        "/office/employers",
        "/office/skills",
        "/office/norms",
        "/office/integrations",
        "/admin/users",
      ],
    },
  ] as const;

  for (const scenario of scenarios) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await login(page, scenario.email, scenario.expected);
    for (const route of scenario.routes) await expectHealthyPage(page, route);
    await context.close();
  }
});

test("RBAC не открывает персональные или административные экраны чужой роли", async ({
  browser,
}) => {
  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();
  await login(studentPage, "student@demo.vavt.ru", /\/profile/);
  await studentPage.goto("/analytics");
  await expect(studentPage).toHaveURL(/\/forbidden/);
  await studentPage.getByRole("link", { name: "Назад" }).click();
  await expect(studentPage).toHaveURL(/\/profile/);

  const managementContext = await browser.newContext();
  const managementPage = await managementContext.newPage();
  await login(managementPage, "management@demo.vavt.ru", /\/analytics/);
  await managementPage.goto("/profile");
  await expect(managementPage).toHaveURL(/\/forbidden/);
  await managementPage.getByRole("link", { name: "Назад" }).click();
  await expect(managementPage).toHaveURL(/\/analytics/);
  await Promise.all([studentContext.close(), managementContext.close()]);
});
