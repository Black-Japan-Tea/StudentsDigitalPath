import { ConsentType, InvitationStatus, Prisma, PrismaClient, PrivacyMode, VacancySource, VacancyStatus } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { defaultPrivacySections } from "../../lib/privacy/filter";
import { profileSectionKeys } from "../../lib/privacy/types";
import {
  chooseCustomDate,
  followSortLink,
  login,
  selectCustomOption,
  selectCustomOptionWithin,
} from "./helpers";

const prisma = new PrismaClient();
const achievementTitle = "E2E: победа в кейс-чемпионате";
const projectTitle = "E2E: проект экспортной аналитики";
const skillEvidenceUrl = "https://example.test/e2e-skill";
const defaultPrivacySectionsJson = Object.fromEntries(
  profileSectionKeys.map((key) => [key, { ...defaultPrivacySections[key] }]),
) satisfies Prisma.InputJsonObject;

async function resetStudentPrivacy(): Promise<{ id: string; userId: string }> {
  const student = await prisma.student.findUniqueOrThrow({
    where: { extId1C: "VAVT-00001" },
    select: { id: true, userId: true },
  });
  await prisma.$transaction([
    prisma.privacySettings.update({
      where: { studentId: student.id },
      data: {
        mode: PrivacyMode.PUBLIC,
        sections: defaultPrivacySectionsJson,
        deletedAt: null,
      },
    }),
    prisma.consent.updateMany({
      where: {
        studentId: student.id,
        type: { in: Object.values(ConsentType) },
      },
      data: { revokedAt: null, deletedAt: null },
    }),
  ]);
  return student;
}

async function restoreBaselineAchievement(studentId: string): Promise<void> {
  await prisma.studentAchievement.upsert({
    where: { id: "achievement-1" },
    update: {
      title: "Финалист кейс-чемпионата по ВЭД",
      type: "CASE_CHAMPIONSHIP",
      date: new Date("2026-03-15T00:00:00+03:00"),
      deletedAt: null,
    },
    create: {
      id: "achievement-1",
      studentId,
      title: "Финалист кейс-чемпионата по ВЭД",
      type: "CASE_CHAMPIONSHIP",
      date: new Date("2026-03-15T00:00:00+03:00"),
    },
  });
}

test.beforeEach(async (): Promise<void> => {
  const student = await resetStudentPrivacy();
  await restoreBaselineAchievement(student.id);
  await prisma.$transaction([
    prisma.studentAchievement.deleteMany({
      where: { studentId: student.id, title: achievementTitle },
    }),
    prisma.studentProject.deleteMany({
      where: { studentId: student.id, title: projectTitle },
    }),
    prisma.studentSkill.deleteMany({
      where: { studentId: student.id, evidenceUrl: skillEvidenceUrl },
    }),
  ]);
});

test.afterEach(async (): Promise<void> => {
  const student = await prisma.student.findUniqueOrThrow({
    where: { extId1C: "VAVT-00001" },
    select: { id: true },
  });
  await prisma.$transaction([
    prisma.studentAchievement.deleteMany({
      where: {
        studentId: student.id,
        OR: [
          { title: achievementTitle },
          { id: "achievement-e2e-resume-diff" },
        ],
      },
    }),
    prisma.studentProject.deleteMany({
      where: { studentId: student.id, title: projectTitle },
    }),
    prisma.studentSkill.deleteMany({
      where: { studentId: student.id, evidenceUrl: skillEvidenceUrl },
    }),
  ]);
  await resetStudentPrivacy();
  await restoreBaselineAchievement(student.id);
});

test.afterAll(async (): Promise<void> => {
  await prisma.$disconnect();
});

test("обязательное согласие собирается до входа в личный контур", async ({
  page,
}) => {
  const student = await prisma.student.findUniqueOrThrow({
    where: { extId1C: "VAVT-00001" },
    select: { id: true },
  });
  await prisma.consent.updateMany({
    where: {
      studentId: student.id,
      type: ConsentType.PDN_PROCESSING,
      deletedAt: null,
    },
    data: { revokedAt: new Date() },
  });
  await login(page, "student@demo.vavt.ru", /\/consent/);
  await page
    .getByRole("button", { name: "Принимаю условия и продолжаю" })
    .click();
  await expect(page).toHaveURL(/\/profile/);
});

test("профиль дополняется, а предпросмотр показывает именно вид работодателя", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const student = await prisma.student.findUniqueOrThrow({
    where: { extId1C: "VAVT-00001" },
    select: {
      id: true,
      skills: { where: { deletedAt: null }, select: { skillId: true } },
    },
  });
  const skill = await prisma.skill.findFirstOrThrow({
    where: {
      deletedAt: null,
      isActive: true,
      studentSkills: { none: { studentId: student.id, deletedAt: null } },
    },
    select: { id: true, name: true },
  });

  await login(page, "student@demo.vavt.ru", /\/profile/);
  await page.getByRole("link", { name: "Вид со стороны работодателя" }).click();
  await expect(page).toHaveURL(/\/profile\?preview=partners/);
  await expect(page.getByText("Предпросмотр без записи в журнал доступа")).toBeVisible();
  await expect(page.getByText("portfolio1@example.test")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Навыки" })).toBeVisible();
  await expect(
    page.locator('[data-skill-verified="true"]').first(),
  ).toBeVisible();
  await page.getByRole("link", { name: "Вернуться в профиль" }).click();

  await page.goto("/profile/skills");
  await selectCustomOption(page, "Навык из справочника", skill.id);
  await selectCustomOption(page, "Уровень", "2");
  await page.getByLabel("Ссылка на подтверждение").fill(skillEvidenceUrl);
  await page.getByRole("button", { name: "Добавить навык" }).click();
  await expect(page.getByText(skill.name, { exact: true }).first()).toBeVisible();

  await page.goto("/profile");
  await page.getByText("Добавить достижение").click();
  const achievementForm = page
    .getByText("Добавить достижение")
    .locator("xpath=ancestor::details[1]")
    .locator("form");
  await achievementForm.locator('input[name="title"]').fill(achievementTitle);
  await selectCustomOptionWithin(
    achievementForm,
    page,
    "Тип достижения",
    "CASE_CHAMPIONSHIP",
  );
  await chooseCustomDate(
    achievementForm,
    page,
    "Дата достижения",
    "2026-08-13",
  );
  await achievementForm.getByRole("button", { name: "Сохранить" }).click();
  const achievement = page.getByText(achievementTitle).locator("xpath=ancestor::div[contains(@class,'border-l')][1]");
  await expect(achievement).toBeVisible();
  await achievement.getByRole("button", { name: "Удалить достижение" }).click();
  await expect(page.getByText(achievementTitle)).toHaveCount(0);

  await page.getByText("Добавить проект").click();
  const projectForm = page
    .getByText("Добавить проект")
    .locator("xpath=ancestor::details[1]")
    .locator("form");
  await projectForm.locator('input[name="title"]').fill(projectTitle);
  await projectForm.locator('input[name="role"]').fill("Аналитик");
  await projectForm
    .locator('textarea[name="description"]')
    .fill("Подготовлена проверяемая модель внешнеторговых потоков.");
  await projectForm.getByRole("button", { name: "Сохранить проект" }).click();
  const project = page
    .getByText(projectTitle)
    .locator("xpath=ancestor::div[contains(@class,'rounded-xl')][1]");
  await expect(project).toBeVisible();
  await project.getByRole("button", { name: "Удалить проект" }).click();
  await expect(page.getByText(projectTitle)).toHaveCount(0);

  await page.goto("/privacy");
  for (const [label, key] of [
    ["Раздел профиля", "section"],
    ["Сотрудники Академии", "staff"],
    ["Партнёры", "partners"],
    ["Публичная ссылка", "public"],
  ] as const) {
    const header = page.getByRole("link", {
      name: new RegExp(`Сортировать по полю: ${label}`),
    });
    const firstDirection = await followSortLink(page, header, key);
    const secondDirection = await followSortLink(page, header, key);
    expect(secondDirection).not.toBe(firstDirection);
  }
  await page.reload();
  await page.getByRole("button", { name: "Имя и фото: Партнёры" }).click();
  await expect(page.getByText("Настроено вручную")).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByText(/Студент Э-401-/).first()).toBeVisible();
  const publicModeButton = page.getByRole("button", { name: /Публичный/ });
  await publicModeButton.click();
  await expect(publicModeButton).toHaveAttribute("aria-pressed", "true", {
    timeout: 20_000,
  });
  await expect(page.getByText("Кузнецова Мария Александровна").first()).toBeVisible();
  await page.getByRole("button", { name: "Отозвать согласие" }).click();
  await expect(page.getByText("Отозвано")).toBeVisible();
  await expect(page.getByText("Профиль не участвует в поиске работодателей").last()).toBeVisible();
});

test("каждый переключатель матрицы приватности меняет и возвращает видимость", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const sections = [
    "Имя и фото",
    "Контакты",
    "Программа и курс",
    "Дисциплины и оценки",
    "Средний балл",
    "Навыки",
    "Проекты",
    "Курсовые и ВКР",
    "Опыт",
    "Достижения",
  ] as const;
  const audiences = [
    "Сотрудники Академии",
    "Партнёры",
    "Публичная ссылка",
  ] as const;
  await login(page, "student@demo.vavt.ru", /\/profile/);
  await page.goto("/privacy");
  for (const section of sections) {
    for (const audience of audiences) {
      const toggle = page.getByRole("button", {
        name: `${section}: ${audience}`,
        exact: true,
      });
      const initialPressed = await toggle.getAttribute("aria-pressed");
      expect(["true", "false"]).toContain(initialPressed);
      const toggledPressed = initialPressed === "true" ? "false" : "true";
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-pressed", toggledPressed, {
        timeout: 20_000,
      });
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-pressed", initialPressed!, {
        timeout: 20_000,
      });
    }
  }
  const publicModeButton = page.getByRole("button", { name: /Публичный/ });
  await publicModeButton.click();
  await expect(publicModeButton).toHaveAttribute("aria-pressed", "true", {
    timeout: 20_000,
  });
  await expect(page.getByText("Настроено вручную")).toHaveCount(0);
});

test("студент отклоняет приглашение и открывает вакансию из списка откликов", async ({
  page,
}) => {
  const invitationId = "invitation-e2e-decline";
  const invitationMessage =
    "Приглашаем пройти проверяемый E2E-сценарий отклонения приглашения.";
  const student = await prisma.student.findUniqueOrThrow({
    where: { extId1C: "VAVT-00001" },
    select: { id: true },
  });
  const application = await prisma.application.findFirstOrThrow({
    where: {
      studentId: student.id,
      deletedAt: null,
      vacancy: { status: VacancyStatus.PUBLISHED, deletedAt: null },
    },
    include: { vacancy: true },
  });
  await prisma.invitation.deleteMany({ where: { id: invitationId } });
  await prisma.invitation.create({
    data: {
      id: invitationId,
      employerId: application.vacancy.employerId,
      studentId: student.id,
      vacancyId: application.vacancyId,
      message: invitationMessage,
      status: InvitationStatus.SENT,
    },
  });

  try {
    await login(page, "student@demo.vavt.ru", /\/profile/);
    await page.goto("/applications");
    const invitation = page
      .getByText(invitationMessage, { exact: true })
      .locator("xpath=ancestor::div[contains(@class,'py-4')][1]");
    await invitation
      .getByRole("button", { name: "Отклонить приглашение" })
      .click();
    await expect(invitation.getByText("Отклонено")).toBeVisible();
    await expect.poll(async () =>
      (
        await prisma.invitation.findUniqueOrThrow({
          where: { id: invitationId },
          select: { status: true },
        })
      ).status,
    ).toBe(InvitationStatus.DECLINED);

    await page
      .getByRole("link", {
        name: `Открыть: ${application.vacancy.title}`,
      })
      .first()
      .click();
    await expect(
      page.getByRole("heading", {
        name: application.vacancy.title,
        level: 1,
      }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Назад" }).click();
    await expect(page).toHaveURL(/\/vacancies$/);
  } finally {
    await prisma.invitation.deleteMany({ where: { id: invitationId } });
  }
});

test("вакансию можно фильтровать, сохранять и отправлять отклик", async ({ page }) => {
  test.setTimeout(120_000);
  const student = await prisma.student.findUniqueOrThrow({
    where: { extId1C: "VAVT-00001" },
    select: { id: true },
  });
  const vacancy = await prisma.vacancy.findFirstOrThrow({
    where: {
      source: VacancySource.PARTNER,
      status: VacancyStatus.PUBLISHED,
      deletedAt: null,
      applications: { none: { studentId: student.id, deletedAt: null } },
    },
    select: { id: true, title: true, employerId: true },
  });
  await prisma.savedVacancy.deleteMany({
    where: { vacancyId: vacancy.id, studentId: student.id },
  });

  try {
    await login(page, "student@demo.vavt.ru", /\/profile/);
    await page.goto("/vacancies");
    await selectCustomOption(page, "Работодатель", vacancy.employerId);
    await page.getByLabel("Рекомендовано").uncheck();
    await page.getByRole("button", { name: "Применить" }).click();
    expect(new URL(page.url()).searchParams.get("recommended")).toBe("0");
    expect(new URL(page.url()).searchParams.get("employerId")).toBe(
      vacancy.employerId,
    );
    const card = page
      .locator(`a[href="/vacancies/${vacancy.id}"]`)
      .first()
      .locator("xpath=ancestor::div[contains(@class,'p-6')][1]");
    await expect(card).toBeVisible();
    await card.getByRole("button", { name: "В избранное" }).click();
    await expect(card.getByRole("button", { name: "В избранном" })).toBeVisible();
    await card.getByRole("button", { name: "В избранном" }).click();
    await expect(card.getByRole("button", { name: "В избранное" })).toBeVisible();

    await card.locator(`a[href="/vacancies/${vacancy.id}"]`).click();
    await expect(page.getByRole("heading", { name: vacancy.title })).toBeVisible();
    await selectCustomOption(page, "Резюме", "resume-1-ru");
    await page.getByRole("button", { name: "Откликнуться" }).click();
    await expect(page).toHaveURL(/\/applications$/);
    await expect(page.getByRole("status").getByText("Создано")).toBeVisible();
    await expect(page.getByText(vacancy.title, { exact: true })).toBeVisible();
  } finally {
    await prisma.$transaction([
      prisma.application.deleteMany({
        where: { vacancyId: vacancy.id, studentId: student.id },
      }),
      prisma.savedVacancy.deleteMany({
        where: { vacancyId: vacancy.id, studentId: student.id },
      }),
    ]);
  }
});

test("внешняя вакансия открывается у источника, а возврат ведёт в витрину", async ({
  context,
  page,
}) => {
  const vacancy = await prisma.vacancy.findFirstOrThrow({
    where: {
      source: { in: [VacancySource.HH, VacancySource.TRUDVSEM] },
      status: VacancyStatus.PUBLISHED,
      externalUrl: { not: null },
      deletedAt: null,
    },
    select: { id: true, externalUrl: true, title: true },
  });
  if (!vacancy.externalUrl) throw new Error("У внешней вакансии нет ссылки");
  await context.route(vacancy.externalUrl, async (route) => {
    await route.fulfill({
      body: "Проверяемая страница внешнего источника",
      contentType: "text/plain; charset=utf-8",
      status: 200,
    });
  });

  await login(page, "student@demo.vavt.ru", /\/profile/);
  await page.goto(`/vacancies/${vacancy.id}`);
  const [externalPage] = await Promise.all([
    context.waitForEvent("page"),
    page.getByRole("link", { name: "Перейти к вакансии" }).click(),
  ]);
  await expect(externalPage.getByText("Проверяемая страница внешнего источника")).toBeVisible();
  await externalPage.close();
  await page.getByRole("link", { name: "Назад" }).click();
  await expect(page).toHaveURL(/\/vacancies$/);
});

test("редактор резюме сообщает о сохранении, склоняет счётчик и не падает при запрете публикации", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const student = await resetStudentPrivacy();
  const resumeId = "resume-1-ru";
  const diffAchievementId = "achievement-e2e-resume-diff";
  await prisma.$transaction([
    prisma.studentAchievement.deleteMany({ where: { id: diffAchievementId } }),
    prisma.resume.update({
      where: { id: resumeId },
      data: { isPublic: false, publishedAt: null },
    }),
  ]);

  await login(page, "student@demo.vavt.ru", /\/profile/);
  await page.goto(`/resume/${resumeId}`);
  const initialApply = page.getByRole("button", { name: /Применить \d+/ });
  if (await initialApply.count()) {
    await initialApply.click();
    await expect(initialApply).toHaveCount(0);
  }
  await prisma.studentAchievement.create({
    data: {
      id: diffAchievementId,
      studentId: student.id,
      title: "E2E: одно новое достижение",
      type: "CONFERENCE",
      date: new Date("2026-08-13T00:00:00+03:00"),
    },
  });
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Применить 1 изменение" }),
  ).toBeVisible();

  const headline = `Аналитик ВЭД ${Date.now()}`;
  await page.getByLabel("Профессиональный заголовок").fill(headline);
  await page
    .getByLabel("О себе")
    .fill("Проверяемая формулировка резюме для сквозного пользовательского сценария.");
  await page.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByRole("button", { name: "Сохранено" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Сохранить" })).toBeVisible({
    timeout: 5_000,
  });

  const [pdfPage] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("link", { name: "Экспорт PDF" }).click(),
  ]);
  await pdfPage.waitForLoadState("domcontentloaded");
  await pdfPage.close();
  const pdf = await page.request.get(`/api/resume/${resumeId}/pdf`);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-disposition"]).toMatch(
    /resume-ru_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf/,
  );

  await page.goto("/privacy");
  const privateModeButton = page.getByRole("button", { name: /Закрыт/ });
  await privateModeButton.click();
  await expect(privateModeButton).toHaveAttribute("aria-pressed", "true", {
    timeout: 20_000,
  });
  await page.goto(`/resume/${resumeId}`);
  await expect(page.getByRole("button", { name: "Опубликовать" })).toBeDisabled();
  await expect(
    page.getByText("Для публичной ссылки включите публичный режим профиля."),
  ).toBeVisible();
  await expect(page.getByText(/Application error|server-side exception/i)).toHaveCount(0);

  await page.goto("/privacy");
  const publicModeButton = page.getByRole("button", { name: /Публичный/ });
  await publicModeButton.click();
  await expect(publicModeButton).toHaveAttribute("aria-pressed", "true", {
    timeout: 20_000,
  });
  await page.goto(`/resume/${resumeId}`);
  await page.getByRole("button", { name: "Опубликовать" }).click();
  await expect(page.getByRole("button", { name: "Отозвать ссылку" })).toBeVisible();
  await page.getByRole("button", { name: "Отозвать ссылку" }).click();
  await expect(page.getByRole("button", { name: "Опубликовать" })).toBeVisible();

  await prisma.studentAchievement.deleteMany({ where: { id: diffAchievementId } });
});

test("новое резюме создаётся в выбранной комбинации, а версия откатывается", async ({
  page,
}) => {
  test.setTimeout(120_000);
  let createdResumeId: string | null = null;
  try {
    await login(page, "student@demo.vavt.ru", /\/profile/);
    await page.goto("/resume");
    await selectCustomOption(page, "Шаблон резюме", "INTERNSHIP");
    await selectCustomOption(page, "Язык резюме", "EN");
    await page.getByRole("button", { name: "Создать резюме" }).click();
    await expect(page).toHaveURL(/\/resume\/[^/]+$/);
    createdResumeId = new URL(page.url()).pathname.split("/").at(-1) ?? null;
    expect(createdResumeId).toBeTruthy();
    await expect(page.getByText(/Resume · internship · версия 1/)).toBeVisible();
    await expect(page.getByText("Английский", { exact: true }).last()).toBeVisible();

    await page
      .getByLabel("Профессиональный заголовок")
      .fill("International trade internship candidate");
    await page
      .getByLabel("О себе")
      .fill("A verifiable E2E summary used to exercise resume version history and rollback behavior.");
    await page.getByRole("button", { name: "Сохранить" }).click();
    await expect(page.getByText("версия 2", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Восстановить версию" }).click();
    await expect(page.getByText("версия 3", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Назад" }).click();
    await expect(page).toHaveURL(/\/resume$/);
  } finally {
    if (createdResumeId) {
      await prisma.$transaction([
        prisma.resumeVersion.deleteMany({ where: { resumeId: createdResumeId } }),
        prisma.resume.delete({ where: { id: createdResumeId } }),
      ]);
    }
  }
});
