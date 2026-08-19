import { ApplicationStatus, PrismaClient, VacancyStatus } from "@prisma/client";
import { expect, test } from "@playwright/test";
import {
  login,
  selectCustomOption,
  selectCustomOptionByIndex,
} from "./helpers";

const prisma = new PrismaClient();

test.afterAll(async (): Promise<void> => {
  await prisma.$disconnect();
});

test("работодатель редактирует вакансию, повторно отправляет её на модерацию и архивирует", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const user = await prisma.user.findUniqueOrThrow({
    where: { email: "employer@demo.vavt.ru" },
    select: { employerUser: { select: { employerId: true } } },
  });
  const employerId = user.employerUser?.employerId;
  expect(employerId).toBeTruthy();
  const vacancy = await prisma.vacancy.findFirstOrThrow({
    where: { employerId, source: "PARTNER", deletedAt: null },
  });
  const updatedTitle = `E2E ${vacancy.title}`.slice(0, 110);
  try {
    await login(page, "employer@demo.vavt.ru", /\/employer\/vacancies/);
    await page.goto("/employer/vacancies");
    await page
      .locator(`a[href="/employer/vacancies/${vacancy.id}"]`)
      .click();
    await page.getByRole("link", { name: "Назад" }).click();
    await page
      .locator(`a[href="/employer/vacancies/${vacancy.id}"]`)
      .click();
    await expect(page.getByText(/\b(HYBRID|ONSITE|REMOTE)\b/)).toHaveCount(0);
    await page.getByLabel("Название").fill(updatedTitle);
    await page.getByLabel("Город").fill("Москва");
    await page
      .getByLabel("Описание")
      .fill("E2E-описание вакансии подтверждает сохранение и повторную отправку на модерацию после изменения.");
    await page.getByRole("button", { name: "Сохранить и отправить на модерацию" }).click();
    await expect(page.getByRole("heading", { name: updatedTitle })).toBeVisible();
    await expect(page.getByText("На модерации")).toBeVisible();

    await page.getByRole("button", { name: "Архивировать" }).click();
    await expect(page).toHaveURL(/\/employer\/vacancies$/);
    await expect.poll(async () =>
      (
        await prisma.vacancy.findUniqueOrThrow({
          where: { id: vacancy.id },
          select: { status: true },
        })
      ).status,
    ).toBe(VacancyStatus.ARCHIVED);
  } finally {
    await prisma.vacancy.update({
      where: { id: vacancy.id },
      data: {
        title: vacancy.title,
        description: vacancy.description,
        city: vacancy.city,
        workFormat: vacancy.workFormat,
        minGpa: vacancy.minGpa,
        status: vacancy.status,
        publishedAt: vacancy.publishedAt,
      },
    });
  }
});

test("канбан работодателя проводит отклик вперёд и позволяет отказать", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const user = await prisma.user.findUniqueOrThrow({
    where: { email: "employer@demo.vavt.ru" },
    select: { employerUser: { select: { employerId: true } } },
  });
  const applications = await prisma.application.findMany({
    where: {
      vacancy: { employerId: user.employerUser?.employerId },
      deletedAt: null,
    },
    include: { student: true, vacancy: true },
    take: 2,
  });
  expect(applications.length).toBe(2);
  const [forward, rejected] = applications;
  if (!forward || !rejected) throw new Error("Недостаточно демо-откликов");
  await prisma.$transaction([
    prisma.application.update({
      where: { id: forward.id },
      data: { status: ApplicationStatus.NEW },
    }),
    prisma.application.update({
      where: { id: rejected.id },
      data: { status: ApplicationStatus.NEW },
    }),
  ]);

  try {
    await login(page, "employer@demo.vavt.ru", /\/employer\/vacancies/);
    await page.goto("/employer/applications");
    const forwardCard = page.locator(
      `[data-application-id="${forward.id}"]`,
    );
    await expect(forwardCard.getByText(/%/)).toBeVisible();
    await expect(forwardCard.getByText("Средний балл")).toBeVisible();
    const firstForwardButton = forwardCard.getByRole("button", {
      name: "Далее",
    });
    const forwardActions = forwardCard.locator(".kanban-card-actions");
    await page.mouse.move(0, 0);
    await expect(forwardActions).toHaveCSS("opacity", "0");
    expect(
      await forwardActions.evaluate((actions) =>
        actions.getBoundingClientRect().height,
      ),
    ).toBeLessThanOrEqual(1);
    const collapsedCardHeight = await forwardCard.evaluate(
      (card) => card.getBoundingClientRect().height,
    );
    await forwardCard.hover();
    await expect(firstForwardButton).toBeVisible();
    const expandedCardHeight = await forwardCard.evaluate(
      (card) => card.getBoundingClientRect().height,
    );
    expect(expandedCardHeight).toBeGreaterThan(collapsedCardHeight + 20);
    const [cardWidth, actionWidth] = await Promise.all([
      forwardCard.evaluate((card) => card.getBoundingClientRect().width),
      firstForwardButton.evaluate(
        (button) => button.getBoundingClientRect().width,
      ),
    ]);
    expect(actionWidth).toBeGreaterThan(cardWidth - 40);
    for (const expectedStatus of [
      ApplicationStatus.VIEWED,
      ApplicationStatus.INVITED,
      ApplicationStatus.ACCEPTED,
    ]) {
      const transitionForm = forwardCard
        .locator(`input[name="status"][value="${expectedStatus}"]`)
        .locator("xpath=ancestor::form[1]");
      await forwardCard.hover();
      await expect(transitionForm).toBeVisible();
      const transitionButton = transitionForm.getByRole("button", {
        name: "Далее",
      });
      await transitionButton.focus();
      await expect(forwardCard.locator(".kanban-card-actions")).toHaveCSS(
        "opacity",
        "1",
      );
      await transitionButton.click();
      await expect.poll(async () =>
        (
          await prisma.application.findUniqueOrThrow({
            where: { id: forward.id },
            select: { status: true },
          })
        ).status,
      ).toBe(expectedStatus);
    }

    const rejectedCard = page.locator(
      `[data-application-id="${rejected.id}"]`,
    );
    await rejectedCard
      .getByRole("button", { name: "Отклонить отклик" })
      .click();
    await expect.poll(async () =>
      (
        await prisma.application.findUniqueOrThrow({
          where: { id: rejected.id },
          select: { status: true },
        })
      ).status,
    ).toBe(ApplicationStatus.REJECTED);
    const restoreButton = rejectedCard.getByRole("button", {
      name: "Восстановить",
    });
    const restoreActions = rejectedCard.locator(".kanban-card-actions");
    await page.mouse.move(0, 0);
    await expect(restoreActions).toHaveCSS("opacity", "0");
    await rejectedCard.hover();
    await expect(restoreActions).toHaveCSS("opacity", "1");
    await restoreButton.focus();
    await restoreButton.click();
    await expect.poll(async () =>
      (
        await prisma.application.findUniqueOrThrow({
          where: { id: rejected.id },
          select: { status: true },
        })
      ).status,
    ).toBe(ApplicationStatus.NEW);
    const newColumn = page.locator('[data-application-status="NEW"]');
    const restoredCard = newColumn.locator(
      `[data-application-id="${rejected.id}"]`,
    );
    await expect(restoredCard).toBeVisible({ timeout: 20_000 });
    const viewedColumn = page.locator('[data-application-status="VIEWED"]');
    const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
    await restoredCard.dispatchEvent("dragstart", { dataTransfer });
    await viewedColumn.dispatchEvent("dragover", { dataTransfer });
    await viewedColumn.dispatchEvent("drop", { dataTransfer });
    await restoredCard.dispatchEvent("dragend", { dataTransfer });
    await dataTransfer.dispose();
    await expect
      .poll(
        async () =>
          (
            await prisma.application.findUniqueOrThrow({
              where: { id: rejected.id },
              select: { status: true },
            })
          ).status,
        { timeout: 20_000 },
      )
      .toBe(ApplicationStatus.VIEWED);
  } finally {
    await prisma.$transaction([
      prisma.application.update({
        where: { id: forward.id },
        data: { status: forward.status },
      }),
      prisma.application.update({
        where: { id: rejected.id },
        data: { status: rejected.status },
      }),
    ]);
  }
});

test("поиск кандидатов применяет все фасеты и переключает сортировку", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await login(page, "employer@demo.vavt.ru", /\/employer\/vacancies/);
  await page.goto("/employer/candidates");
  await expect(
    page.getByRole("link", { name: "Открыть профиль" }),
  ).toHaveCount(24);
  const pagination = page.getByRole("navigation", {
    name: "Страницы кандидатов",
  });
  await expect(pagination).toContainText(/Страница 1 из \d+/);
  await expect(pagination.getByRole("link", { name: "Вперёд" })).toHaveAttribute(
    "href",
    /page=2/,
  );
  const selectFirstValue = (name: string): Promise<string> =>
    selectCustomOptionByIndex(page, name, 1);
  const vacancyId = await selectFirstValue("Вакансия для расчёта");
  const skill = await selectFirstValue("Навык");
  const course = await selectFirstValue("Курс");
  const programId = await selectFirstValue("Программа");
  const language = await selectFirstValue("Язык");
  const discipline = await selectFirstValue("Пройденная дисциплина");
  const gpaSlider = page.getByLabel("Средний балл");
  await expect(gpaSlider).toHaveAttribute("min", "0.1");
  await expect(gpaSlider).toHaveAttribute("max", "5");
  await expect(gpaSlider).toHaveAttribute("step", "0.1");
  await gpaSlider.fill("3.5");
  await expect(page.getByText("Текущее значение: 3.5")).toBeVisible();
  await selectCustomOption(page, "Сортировка", "gpa");
  await page.getByRole("button", { name: "Применить" }).click();
  await expect(page).toHaveURL(new RegExp(`vacancyId=${encodeURIComponent(vacancyId)}`));
  for (const [key, value] of [
    ["skill", skill],
    ["course", course],
    ["programId", programId],
    ["language", language],
    ["discipline", discipline],
    ["sort", "gpa"],
  ] as const) {
    expect(new URL(page.url()).searchParams.get(key)).toBe(value);
  }
  await expect(page.getByText(/Application error|server-side exception/i)).toHaveCount(0);
});
