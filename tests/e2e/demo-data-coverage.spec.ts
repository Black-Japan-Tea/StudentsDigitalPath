import {
  ApplicationStatus,
  InternshipStatus,
  PrismaClient,
} from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";
import { login } from "./helpers";

const prisma = new PrismaClient();

test.afterAll(async (): Promise<void> => {
  await prisma.$disconnect();
});

test("детерминированный seed наполняет все презентационные контуры", async () => {
  const [studentUser, employerUser] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { email: "student@demo.vavt.ru" },
      select: { id: true, student: { select: { id: true } } },
    }),
    prisma.user.findUniqueOrThrow({
      where: { email: "employer@demo.vavt.ru" },
      select: {
        employerUser: { select: { employerId: true } },
      },
    }),
  ]);
  const studentId = studentUser.student?.id;
  const employerId = employerUser.employerUser?.employerId;
  if (!studentId || !employerId) {
    throw new Error("Демонстрационные роли не связаны с предметными профилями");
  }

  const [
    applications,
    invitations,
    internships,
    accessLog,
    notifications,
    integrationRuns,
    syncChanges,
    employerVacancies,
    employerApplications,
    employerInternships,
    inboxItems,
    skills,
    skillCandidates,
    employers,
    laborNorms,
  ] = await Promise.all([
    prisma.application.findMany({
      where: { studentId, deletedAt: null },
      select: { status: true },
    }),
    prisma.invitation.count({ where: { studentId, deletedAt: null } }),
    prisma.internship.findMany({
      where: { studentId, deletedAt: null },
      select: { status: true },
    }),
    prisma.profileAccessLog.count({ where: { studentId, deletedAt: null } }),
    prisma.notification.count({
      where: { userId: studentUser.id, deletedAt: null },
    }),
    prisma.integrationRun.count({
      where: {
        id: {
          in: [
            "integration-reference-1c",
            "integration-demo-1c-previous",
            "integration-demo-hh",
          ],
        },
        deletedAt: null,
      },
    }),
    prisma.studentSyncChange.count({
      where: {
        studentId,
        id: { startsWith: "student-sync-demo-" },
        deletedAt: null,
      },
    }),
    prisma.vacancy.count({ where: { employerId, deletedAt: null } }),
    prisma.application.count({
      where: { vacancy: { employerId }, deletedAt: null },
    }),
    prisma.internship.count({ where: { employerId, deletedAt: null } }),
    prisma.internship.count({
      where: {
        status: {
          in: [InternshipStatus.SUBMITTED, InternshipStatus.DEPT_REVIEW],
        },
        deletedAt: null,
      },
    }),
    prisma.skill.count({ where: { isActive: true, deletedAt: null } }),
    prisma.skillCandidate.count({ where: { status: "NEW", deletedAt: null } }),
    prisma.employer.count({ where: { deletedAt: null } }),
    prisma.laborNorm.count({ where: { deletedAt: null } }),
  ]);

  expect(applications.length).toBeGreaterThanOrEqual(5);
  expect(new Set(applications.map((item) => item.status))).toEqual(
    new Set(Object.values(ApplicationStatus)),
  );
  expect(invitations).toBeGreaterThanOrEqual(4);
  expect(internships.length).toBeGreaterThanOrEqual(5);
  expect(new Set(internships.map((item) => item.status)).size).toBeGreaterThan(2);
  expect(accessLog).toBeGreaterThanOrEqual(3);
  expect(notifications).toBeGreaterThanOrEqual(3);
  expect(integrationRuns).toBe(3);
  expect(syncChanges).toBe(3);
  expect(employerVacancies).toBeGreaterThanOrEqual(5);
  expect(employerApplications).toBeGreaterThanOrEqual(5);
  expect(employerInternships).toBeGreaterThanOrEqual(5);
  expect(inboxItems).toBeGreaterThanOrEqual(2);
  expect(skills).toBe(200);
  expect(skillCandidates).toBeGreaterThanOrEqual(3);
  expect(employers).toBeGreaterThanOrEqual(5);
  expect(laborNorms).toBe(12);
});

test("основная демо-учётка показывает коллекции вместо пустых экранов", async ({
  page,
}) => {
  await login(page, "student@demo.vavt.ru", /\/profile/);

  await page.goto("/resume");
  await expect(page.locator('main a[href^="/resume/"]')).toHaveCount(4);

  await page.goto("/applications");
  expect(await page.locator('main a[href^="/vacancies/"]').count()).toBeGreaterThanOrEqual(5);

  await page.goto("/internships");
  expect(await page.locator('main a[href^="/internships/"]').count()).toBeGreaterThanOrEqual(5);

  await page.goto("/privacy");
  expect(
    await page.getByText("Российский экспортный центр", { exact: true }).count(),
  ).toBeGreaterThanOrEqual(3);
});

test("канбан работодателя имеет данные во всех пяти статусах", async ({
  page,
}) => {
  await login(page, "employer@demo.vavt.ru", /\/employer\/vacancies/);
  await page.goto("/employer/applications");

  for (const status of Object.values(ApplicationStatus)) {
    const column = page.locator(`[data-application-status="${status}"]`);
    await expect(column).toBeVisible();
    expect(
      await column.locator("[data-application-id]").count(),
      `Статус ${status}`,
    ).toBeGreaterThanOrEqual(1);
  }
});

test("touch-версия не прячет действия и не разрывает ширину страницы", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  try {
    await page.goto("/login");
    await expectNoPageOverflow(page, "/login");

    await login(page, "student@demo.vavt.ru", /\/profile/);
    await expectRoutesFit(page, [
      "/profile",
      "/profile/skills",
      "/resume",
      "/privacy",
      "/vacancies",
      "/applications",
      "/internships",
    ]);

    await login(page, "employer@demo.vavt.ru", /\/employer\/vacancies/);
    await expectRoutesFit(page, [
      "/employer/vacancies",
      "/employer/candidates",
      "/employer/applications",
    ]);
    await page.goto("/employer/applications");
    await expect(page.getByRole("button", { name: "Далее" }).first()).toBeVisible();

    await login(page, "career@demo.vavt.ru", /\/analytics/);
    await expectRoutesFit(page, [
      "/analytics",
      "/office/inbox",
      "/office/internships",
      "/office/students",
      "/office/employers",
      "/office/skills",
      "/office/norms",
      "/office/integrations",
    ]);

    await login(page, "admin@demo.vavt.ru", /\/analytics/);
    await expectRoutesFit(page, ["/analytics", "/admin/users"]);
  } finally {
    await context.close();
  }
});

async function expectRoutesFit(
  page: Page,
  routes: readonly string[],
): Promise<void> {
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("main")).toBeVisible();
    await expectNoPageOverflow(page, route);
  }
}

async function expectNoPageOverflow(page: Page, route: string): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
      { message: `Горизонтальный overflow на ${route}` },
    )
    .toBeLessThanOrEqual(1);
}
