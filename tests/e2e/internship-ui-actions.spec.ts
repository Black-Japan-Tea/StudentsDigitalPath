import { InternshipStatus, PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { login } from "./helpers";

const prisma = new PrismaClient();

test.afterAll(async (): Promise<void> => {
  await prisma.$disconnect();
});

test("кнопки кейса стажировки отправляют, отменяют, отклоняют и возвращают заявку в черновик", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const internship = await prisma.internship.findUniqueOrThrow({
    where: { id: "internship-010" },
    include: {
      documents: { where: { deletedAt: null } },
      events: { select: { id: true } },
    },
  });
  const originalEventIds = internship.events.map((event) => event.id);
  const startedAt = new Date();
  await prisma.$transaction([
    prisma.internship.update({
      where: { id: internship.id },
      data: {
        status: InternshipStatus.DRAFT,
        currentStepIndex: 0,
        slaDueAt: null,
        closedAt: null,
      },
    }),
    prisma.internshipDocument.updateMany({
      where: { internshipId: internship.id, deletedAt: null },
      data: {
        status: "NOT_READY",
        signedByUserId: null,
        signedAt: null,
        signatureHash: null,
        filePath: null,
      },
    }),
  ]);

  const studentContext = await browser.newContext();
  const departmentContext = await browser.newContext();
  try {
    const studentPage = await studentContext.newPage();
    await login(studentPage, "student020@demo.vavt.ru", /\/profile/);
    await studentPage.goto("/internships");
    await studentPage
      .locator(`main a[href="/internships/${internship.id}"]`)
      .click();
    await studentPage
      .getByRole("button", { name: "Согласовать и подписать" })
      .click();
    await expect(studentPage.getByText("На согласовании кафедры").first()).toBeVisible();

    const documentLink = studentPage.locator(
      `a[href^="/api/internships/${internship.id}/documents/"]`,
    ).first();
    const documentHref = await documentLink.getAttribute("href");
    expect(documentHref).toBeTruthy();
    const [documentPage] = await Promise.all([
      studentPage.waitForEvent("popup"),
      documentLink.click(),
    ]);
    await documentPage.waitForLoadState("domcontentloaded");
    await documentPage.close();
    const documentResponse = await studentPage.request.get(documentHref!);
    expect(documentResponse.status()).toBe(200);
    expect(documentResponse.headers()["content-disposition"]).toMatch(
      /_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf"$/,
    );

    await studentPage
      .getByPlaceholder("Причина отмены")
      .fill("E2E-проверка отмены кейса студентом.");
    await studentPage.getByRole("button", { name: "Отменить кейс" }).click();
    await expect(studentPage.getByText("Отменена").first()).toBeVisible();

    await prisma.internship.update({
      where: { id: internship.id },
      data: {
        status: InternshipStatus.DEPT_REVIEW,
        currentStepIndex: 2,
        closedAt: null,
      },
    });
    const departmentPage = await departmentContext.newPage();
    await login(departmentPage, "dept@demo.vavt.ru", /\/office\/inbox/);
    await departmentPage.goto(`/office/internships/${internship.id}`);
    await departmentPage
      .getByPlaceholder("Причина отклонения")
      .fill("E2E-проверка отклонения заявки кафедрой.");
    await departmentPage.getByRole("button", { name: "Отклонить" }).click();
    await expect(departmentPage.getByText("Отклонена").first()).toBeVisible();

    await studentPage.reload();
    await studentPage
      .getByRole("button", { name: "Согласовать и подписать" })
      .click();
    await expect(studentPage.getByText("Черновик").first()).toBeVisible();
  } finally {
    await Promise.all([studentContext.close(), departmentContext.close()]);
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
      ...internship.documents.map((document) =>
        prisma.internshipDocument.update({
          where: { id: document.id },
          data: {
            status: document.status,
            signedByUserId: document.signedByUserId,
            signedAt: document.signedAt,
            signatureHash: document.signatureHash,
            generatedFromTemplate: document.generatedFromTemplate,
            filePath: document.filePath,
          },
        }),
      ),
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
