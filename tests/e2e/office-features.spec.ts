import {
  EmployerStatus,
  SkillCandidateSourceType,
  SkillCandidateStatus,
  SkillCategory,
  VacancyStatus,
  PrismaClient,
} from "@prisma/client";
import { expect, test, type Locator } from "@playwright/test";
import {
  followSortLink,
  login,
  selectCustomOption,
  selectCustomOptionWithin,
} from "./helpers";

const prisma = new PrismaClient();
const skillName = "E2E компетенция торговой аналитики";
const renamedSkillName = "E2E компетенция экспортной аналитики";

function normalizedCellValues(table: Locator, column: number): Promise<string[]> {
  return table
    .locator("tbody tr")
    .evaluateAll((rows, index) =>
      rows.slice(0, 12).map((row) => row.children[index]?.textContent?.trim() ?? ""),
      column,
    );
}

test.afterEach(async (): Promise<void> => {
  const skills = await prisma.skill.findMany({
    where: {
      OR: [
        { name: { startsWith: skillName } },
        { name: { startsWith: renamedSkillName } },
      ],
    },
    select: { id: true },
  });
  const skillIds = skills.map((skill) => skill.id);
  if (skillIds.length > 0) {
    await prisma.$transaction([
      prisma.studentSkill.deleteMany({ where: { skillId: { in: skillIds } } }),
      prisma.vacancySkill.deleteMany({ where: { skillId: { in: skillIds } } }),
      prisma.skillCandidate.deleteMany({ where: { mappedSkillId: { in: skillIds } } }),
      prisma.skill.deleteMany({ where: { id: { in: skillIds } } }),
    ]);
  }
  await prisma.skillCandidate.deleteMany({
    where: { id: { in: ["skill-candidate-e2e-map", "skill-candidate-e2e-reject"] } },
  });
});

test.afterAll(async (): Promise<void> => {
  await prisma.$disconnect();
});

test("реестры сортируют каждый столбец и показывают статусы по-русски", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await login(page, "career@demo.vavt.ru", /\/analytics/);
  await page.goto("/office/students");
  const studentTable = page.locator("table");
  const studentNames = await studentTable
    .locator("tbody tr td:first-child p:first-child")
    .allTextContents();
  expect(studentNames).toHaveLength(320);
  expect(new Set(studentNames).size).toBe(studentNames.length);
  const studentColumns = [
    ["Студент", "name"],
    ["Программа", "program"],
    ["Курс", "course"],
    ["Средний балл", "gpa"],
    ["Цифровой профиль", "completion"],
    ["Резюме", "resumes"],
  ] as const;
  for (const [label, key] of studentColumns) {
    const header = page.getByRole("link", {
      name: new RegExp(`Сортировать по полю: ${label}`),
    });
    await expect(header.locator("svg")).toHaveCount(1);
    await expect(header.locator(".lucide-arrow-up-down")).toHaveCount(0);
    const firstDirection = await followSortLink(page, header, key);
    const secondDirection = await followSortLink(page, header, key);
    expect(secondDirection).not.toBe(firstDirection);
  }
  await page.goto("/office/students?sort=gpa&direction=desc");
  const gpas = (await normalizedCellValues(studentTable, 3)).map(Number);
  expect(gpas).toEqual([...gpas].sort((left, right) => right - left));

  await page.goto("/office/internships");
  await page.getByRole("combobox", { name: "Статус" }).click();
  const statusOptions = await page.getByRole("option").allTextContents();
  expect(statusOptions).toContain("Черновик");
  expect(statusOptions).toContain("Завершена");
  expect(statusOptions).not.toContain("DRAFT");
  await page.getByRole("option", { name: "Черновик", exact: true }).click();
  await page.getByRole("button", { name: "Применить" }).click();
  await expect(page).toHaveURL(/status=DRAFT/);
  for (const [label, key] of [
    ["Студент", "student"],
    ["Работодатель", "employer"],
    ["Факультет", "faculty"],
    ["Статус", "status"],
    ["Период", "period"],
  ] as const) {
    const header = page.getByRole("link", {
      name: new RegExp(`Сортировать по полю: ${label}`),
    });
    const firstDirection = await followSortLink(page, header, key);
    const secondDirection = await followSortLink(page, header, key);
    expect(secondDirection).not.toBe(firstDirection);
  }
  const exportResponse = await page.request.get("/api/office/internships/export");
  expect(exportResponse.status()).toBe(200);
  expect(exportResponse.headers()["content-type"]).toContain("spreadsheetml");
  const [exportDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Экспорт XLSX" }).click(),
  ]);
  expect(exportDownload.suggestedFilename()).toMatch(/\.xlsx$/);
  const firstCaseLink = page.locator('tbody a[aria-label^="Открыть:"]').first();
  const caseHref = await firstCaseLink.getAttribute("href");
  expect(caseHref).toBeTruthy();
  await firstCaseLink.click();
  await expect(page).toHaveURL(new RegExp(`${caseHref}$`));
  await page.goBack();
});

test("отдел карьеры модерирует работодателей, вакансии и справочник компетенций", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const employer = await prisma.employer.findFirstOrThrow({
    where: { deletedAt: null },
    select: { id: true, name: true, status: true, isPartner: true },
  });
  const vacancy = await prisma.vacancy.findFirstOrThrow({
    where: { source: "PARTNER", deletedAt: null },
    select: { id: true, title: true, status: true, publishedAt: true },
  });
  const sql = await prisma.skill.findUniqueOrThrow({
    where: { name: "SQL" },
    select: { id: true },
  });
  await prisma.$transaction([
    prisma.employer.update({
      where: { id: employer.id },
      data: { status: EmployerStatus.PENDING, isPartner: false },
    }),
    prisma.vacancy.update({
      where: { id: vacancy.id },
      data: { status: VacancyStatus.MODERATION, publishedAt: null },
    }),
    prisma.skillCandidate.upsert({
      where: { id: "skill-candidate-e2e-map" },
      update: {
        rawText: "E2E формулировка для связывания",
        status: SkillCandidateStatus.NEW,
        mappedSkillId: null,
        deletedAt: null,
      },
      create: {
        id: "skill-candidate-e2e-map",
        rawText: "E2E формулировка для связывания",
        sourceType: SkillCandidateSourceType.VACANCY,
        sourceId: vacancy.id,
      },
    }),
    prisma.skillCandidate.upsert({
      where: { id: "skill-candidate-e2e-reject" },
      update: {
        rawText: "E2E формулировка для отклонения",
        status: SkillCandidateStatus.NEW,
        mappedSkillId: null,
        deletedAt: null,
      },
      create: {
        id: "skill-candidate-e2e-reject",
        rawText: "E2E формулировка для отклонения",
        sourceType: SkillCandidateSourceType.VACANCY,
        sourceId: vacancy.id,
      },
    }),
  ]);

  try {
    await login(page, "career@demo.vavt.ru", /\/analytics/);
    await page.goto("/office/employers");
    const employerCard = page
      .getByRole("heading", { name: employer.name })
      .locator("xpath=ancestor::div[contains(@class,'p-6')][1]");
    await employerCard.getByRole("button", { name: "Активировать" }).click();
    await expect(employerCard.getByText("Активен")).toBeVisible();
    await expect(
      employerCard.getByRole("button", { name: "Активировать" }),
    ).toBeDisabled();
    await employerCard.getByRole("button", { name: "Блокировать" }).click();
    await expect(employerCard.getByText("Заблокирован")).toBeVisible();

    const vacancyRow = page
      .locator(`input[name="id"][value="${vacancy.id}"]`)
      .first()
      .locator("xpath=ancestor::div[contains(@class,'py-4')][1]");
    await vacancyRow.getByRole("button", { name: "Опубликовать" }).click();
    await expect(vacancyRow).toHaveCount(0);
    await expect.poll(async () =>
      (
        await prisma.vacancy.findUniqueOrThrow({
          where: { id: vacancy.id },
          select: { status: true },
        })
      ).status,
    ).toBe(VacancyStatus.PUBLISHED);

    await page.goto("/office/skills");
    await page.getByLabel("Название").fill(skillName);
    await selectCustomOption(page, "Категория", SkillCategory.HARD);
    await page.getByLabel("Алиасы через запятую").fill("e2e trade skill");
    await page.getByRole("button", { name: "Добавить навык" }).click();
    const skillTitle = page.locator("summary").getByText(skillName, {
      exact: true,
    });
    await expect(skillTitle).toBeVisible({ timeout: 20_000 });
    const createdSkill = await prisma.skill.findUniqueOrThrow({
      where: { name: skillName },
      select: { id: true },
    });

    await page.getByPlaceholder("Навык или алиас").fill("e2e trade");
    await page.getByRole("button", { name: "Поиск" }).click();
    await expect(skillTitle).toBeVisible();
    await expect(page.getByText("SQL", { exact: true })).toHaveCount(0);
    const skillDetails = page.locator("details").filter({
      has: page.locator(
        `input[name="id"][value="${createdSkill.id}"]`,
      ),
    });
    await skillDetails.locator("summary").click();
    await skillDetails.locator('input[name="name"]').fill(renamedSkillName);
    await skillDetails.getByRole("button", { name: "Сохранить" }).click();
    await expect(skillDetails.getByText("Сохранено")).toBeVisible();
    await expect(
      skillDetails.locator("summary").getByText(renamedSkillName, {
        exact: true,
      }),
    ).toBeVisible();

    await page.goto("/office/skills");
    const mapCard = page
      .getByText("E2E формулировка для связывания")
      .locator("xpath=ancestor::div[contains(@class,'p-4')][1]");
    await selectCustomOptionWithin(mapCard, page, "Связать", sql.id);
    await mapCard.getByRole("button", { name: "Связать" }).click();
    await expect(
      page.getByText("E2E формулировка для связывания"),
    ).toHaveCount(0, { timeout: 20_000 });
    const rejectCard = page
      .getByText("E2E формулировка для отклонения")
      .locator("xpath=ancestor::div[contains(@class,'p-4')][1]");
    await rejectCard.getByRole("button", { name: "Отклонить" }).click();
    await expect(
      page.getByText("E2E формулировка для отклонения"),
    ).toHaveCount(0, { timeout: 20_000 });
  } finally {
    await prisma.$transaction([
      prisma.employer.update({
        where: { id: employer.id },
        data: { status: employer.status, isPartner: employer.isPartner },
      }),
      prisma.vacancy.update({
        where: { id: vacancy.id },
        data: { status: vacancy.status, publishedAt: vacancy.publishedAt },
      }),
    ]);
  }
});

test("сохранение норматива подтверждается на кнопке, администратор меняет активность пользователя", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const norm = await prisma.laborNorm.findFirstOrThrow({
    where: { deletedAt: null },
    select: { id: true, title: true, baselineMinutes: true, comment: true },
  });
  const targetUser = await prisma.user.findUniqueOrThrow({
    where: { email: "student002@demo.vavt.ru" },
    select: {
      id: true,
      isActive: true,
      student: {
        select: {
          firstName: true,
          lastName: true,
          middleName: true,
          extId1C: true,
        },
      },
    },
  });
  try {
    const careerContext = await browser.newContext();
    const careerPage = await careerContext.newPage();
    await login(careerPage, "career@demo.vavt.ru", /\/analytics/);
    await careerPage.goto("/office/norms");
    const normCard = careerPage
      .getByText(norm.title, { exact: true })
      .locator("xpath=ancestor::div[contains(@class,'p-6')][1]");
    await normCard.locator('input[name="comment"]').fill("E2E проверка сохранения норматива");
    await normCard.getByRole("button", { name: "Сохранить" }).click();
    await expect(normCard.getByText("Сохранено")).toBeVisible();
    await careerContext.close();

    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await login(adminPage, "admin@demo.vavt.ru", /\/analytics/);
    await adminPage.goto("/admin/users");
    const userRow = adminPage
      .getByText("student002@demo.vavt.ru", { exact: true })
      .locator("xpath=ancestor::article[1]");
    if (!targetUser.student) {
      throw new Error("У тестовой учётной записи отсутствует профиль студента");
    }
    const displayName = [
      targetUser.student.lastName,
      targetUser.student.firstName,
      targetUser.student.middleName,
    ]
      .filter((part): part is string => Boolean(part))
      .join(" ");
    await expect(userRow.getByText(displayName, { exact: true })).toBeVisible();
    await expect(userRow.getByText("VAVT-•••02", { exact: true })).toBeVisible();
    await expect(
      userRow.getByText(targetUser.student.extId1C, { exact: true }),
    ).toHaveCount(0);
    const identifierHelp = userRow.getByRole("button", {
      name: "Почему идентификатор 1С скрыт частично",
    });
    await identifierHelp.focus();
    await expect(adminPage.getByRole("tooltip")).toContainText(
      "Идентификатор показан частично",
    );
    await userRow.getByRole("button", { name: "Отключить" }).click();
    await expect(userRow.getByText("Отключён")).toBeVisible();
    await userRow.getByRole("button", { name: "Включить" }).click();
    await expect(userRow.getByText("Активен")).toBeVisible();
    await expect(adminPage.locator('input[name="userId"]')).toHaveCount(50);
    const firstPageUserIds = await adminPage
      .locator('input[name="userId"]')
      .evaluateAll((inputs) =>
        inputs.map((input) => (input as HTMLInputElement).value),
      );
    await adminPage.getByRole("link", { name: "Вперёд" }).click();
    await expect(adminPage).toHaveURL(/\/admin\/users\?page=2/);
    await expect(adminPage.locator('input[name="userId"]')).toHaveCount(50);
    const secondPageUserIds = await adminPage
      .locator('input[name="userId"]')
      .evaluateAll((inputs) =>
        inputs.map((input) => (input as HTMLInputElement).value),
      );
    expect(secondPageUserIds.some((id) => firstPageUserIds.includes(id))).toBe(
      false,
    );
    await adminContext.close();
  } finally {
    await prisma.$transaction([
      prisma.laborNorm.update({
        where: { id: norm.id },
        data: {
          baselineMinutes: norm.baselineMinutes,
          comment: norm.comment,
        },
      }),
      prisma.user.update({
        where: { id: targetUser.id },
        data: { isActive: targetUser.isActive },
      }),
    ]);
  }
});

test("массовое согласование обрабатывает выбранную заявку из очереди кафедры", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const department = await prisma.user.findUniqueOrThrow({
    where: { email: "dept@demo.vavt.ru" },
    select: { id: true, staffProfile: { select: { facultyId: true } } },
  });
  const facultyId = department.staffProfile?.facultyId;
  if (!facultyId) throw new Error("У сотрудника кафедры не указан факультет");
  const internship = await prisma.internship.findFirstOrThrow({
    where: {
      student: { program: { facultyId } },
      documents: { some: { type: "DEPT_APPROVAL", deletedAt: null } },
      deletedAt: null,
    },
    include: {
      student: true,
      documents: { where: { type: "DEPT_APPROVAL", deletedAt: null } },
      events: { select: { id: true } },
    },
  });
  const approval = internship.documents[0];
  if (!approval) throw new Error("Не найден документ согласования кафедры");
  const startedAt = new Date();
  await prisma.$transaction([
    prisma.internship.update({
      where: { id: internship.id },
      data: {
        status: "DEPT_REVIEW",
        currentStepIndex: 2,
        slaDueAt: new Date("2026-09-01T12:00:00+03:00"),
        closedAt: null,
      },
    }),
    prisma.internshipDocument.update({
      where: { id: approval.id },
      data: {
        status: "NOT_READY",
        signedByUserId: null,
        signedAt: null,
        signatureHash: null,
        filePath: null,
      },
    }),
  ]);

  try {
    await login(page, "dept@demo.vavt.ru", /\/office\/inbox/);
    await page.locator(`a[href="/office/internships/${internship.id}"]`).click();
    await expect(page).toHaveURL(
      new RegExp(`/office/internships/${internship.id}$`),
    );
    await page.goBack();
    await page
      .locator(`input[name="internshipIds"][value="${internship.id}"]`)
      .check();
    await page
      .getByRole("button", { name: "Согласовать выбранные" })
      .click();
    await expect(
      page.locator(
        `input[name="internshipIds"][value="${internship.id}"]`,
      ),
    ).toHaveCount(0);
    await expect.poll(async () =>
      (
        await prisma.internship.findUniqueOrThrow({
          where: { id: internship.id },
          select: { status: true },
        })
      ).status,
    ).toBe("CONTRACT");
  } finally {
    const originalEventIds = internship.events.map((event) => event.id);
    await prisma.$transaction([
      prisma.notification.deleteMany({
        where: {
          linkUrl: `/internships/${internship.id}`,
          createdAt: { gte: startedAt },
        },
      }),
      prisma.internshipEvent.deleteMany({
        where: {
          internshipId: internship.id,
          id: { notIn: originalEventIds },
        },
      }),
      prisma.internshipDocument.update({
        where: { id: approval.id },
        data: {
          status: approval.status,
          signedByUserId: approval.signedByUserId,
          signedAt: approval.signedAt,
          signatureHash: approval.signatureHash,
          filePath: approval.filePath,
          generatedFromTemplate: approval.generatedFromTemplate,
        },
      }),
      prisma.internship.update({
        where: { id: internship.id },
        data: {
          status: internship.status,
          currentStepIndex: internship.currentStepIndex,
          slaDueAt: internship.slaDueAt,
          closedAt: internship.closedAt,
        },
      }),
    ]);
  }
});
