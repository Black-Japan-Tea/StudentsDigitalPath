import { InternshipDocumentType, InternshipStatus, Role } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  addBusinessDays,
  TRANSITIONS,
  validateTransition,
} from "@/lib/workflow/internship";

describe("автомат ЭДО", () => {
  it("содержит восемь последовательных переходов между девятью статусами", () => {
    expect(TRANSITIONS).toHaveLength(8);
  });

  it("разрешает студенту отправить подписанное заявление", () => {
    const transition = validateTransition({
      currentStatus: InternshipStatus.DRAFT,
      targetStatus: InternshipStatus.SUBMITTED,
      actorRole: Role.STUDENT,
      signedDocuments: [InternshipDocumentType.APPLICATION],
    });
    expect(transition.to).toBe(InternshipStatus.SUBMITTED);
  });

  it("направляет отправленную заявку кафедре только системным переходом", () => {
    const transition = validateTransition({
      currentStatus: InternshipStatus.SUBMITTED,
      targetStatus: InternshipStatus.DEPT_REVIEW,
      actorRole: "SYSTEM",
      signedDocuments: [InternshipDocumentType.APPLICATION],
    });
    expect(transition.to).toBe(InternshipStatus.DEPT_REVIEW);
    expect(() =>
      validateTransition({
        currentStatus: InternshipStatus.SUBMITTED,
        targetStatus: InternshipStatus.DEPT_REVIEW,
        actorRole: Role.STUDENT,
        signedDocuments: [InternshipDocumentType.APPLICATION],
      }),
    ).toThrow("системой");
  });

  it("запрещает перескочить этап", () => {
    expect(() =>
      validateTransition({
        currentStatus: InternshipStatus.DRAFT,
        targetStatus: InternshipStatus.CONTRACT,
        actorRole: Role.STUDENT,
        signedDocuments: [InternshipDocumentType.APPLICATION],
      }),
    ).toThrow("не разрешён");
  });

  it("проверяет обязательный документ", () => {
    expect(() =>
      validateTransition({
        currentStatus: InternshipStatus.DEPT_REVIEW,
        targetStatus: InternshipStatus.CONTRACT,
        actorRole: Role.DEPT,
        signedDocuments: [InternshipDocumentType.APPLICATION],
      }),
    ).toThrow("DEPT_APPROVAL");
  });

  it("проверяет роль", () => {
    expect(() =>
      validateTransition({
        currentStatus: InternshipStatus.DEPT_REVIEW,
        targetStatus: InternshipStatus.CONTRACT,
        actorRole: Role.EMPLOYER,
        signedDocuments: [
          InternshipDocumentType.APPLICATION,
          InternshipDocumentType.DEPT_APPROVAL,
        ],
      }),
    ).toThrow("Роль");
  });

  it("требует комментарий при отклонении", () => {
    expect(() =>
      validateTransition({
        currentStatus: InternshipStatus.DEPT_REVIEW,
        targetStatus: InternshipStatus.REJECTED,
        actorRole: Role.DEPT,
        signedDocuments: [],
      }),
    ).toThrow("комментарий");
  });

  it("разрешает студенту вернуть отклонённую заявку в черновик", () => {
    const transition = validateTransition({
      currentStatus: InternshipStatus.REJECTED,
      targetStatus: InternshipStatus.DRAFT,
      actorRole: Role.STUDENT,
      signedDocuments: [],
    });
    expect(transition.to).toBe(InternshipStatus.DRAFT);
  });

  it("требует причину отмены и ограничивает роли", () => {
    expect(() =>
      validateTransition({
        currentStatus: InternshipStatus.IN_PROGRESS,
        targetStatus: InternshipStatus.CANCELLED,
        actorRole: Role.STUDENT,
        signedDocuments: [],
      }),
    ).toThrow("комментарий");

    expect(() =>
      validateTransition({
        currentStatus: InternshipStatus.IN_PROGRESS,
        targetStatus: InternshipStatus.CANCELLED,
        actorRole: Role.EMPLOYER,
        signedDocuments: [],
        comment: "Работодатель просит закрыть кейс",
      }),
    ).toThrow("Роль");

    expect(
      validateTransition({
        currentStatus: InternshipStatus.IN_PROGRESS,
        targetStatus: InternshipStatus.CANCELLED,
        actorRole: Role.STUDENT,
        signedDocuments: [],
        comment: "Практика прекращена по согласованию сторон",
      }).to,
    ).toBe(InternshipStatus.CANCELLED);
  });

  it("не отменяет уже завершённый кейс", () => {
    expect(() =>
      validateTransition({
        currentStatus: InternshipStatus.COMPLETED,
        targetStatus: InternshipStatus.CANCELLED,
        actorRole: Role.ADMIN,
        signedDocuments: [],
        comment: "Попытка отмены закрытого кейса",
      }),
    ).toThrow("нельзя отменить");
  });

  it("разрешает завершить кейс только системе", () => {
    expect(() =>
      validateTransition({
        currentStatus: InternshipStatus.EVALUATION,
        targetStatus: InternshipStatus.COMPLETED,
        actorRole: Role.ADMIN,
        signedDocuments: [InternshipDocumentType.EVALUATION],
      }),
    ).toThrow("системой");

    expect(
      validateTransition({
        currentStatus: InternshipStatus.EVALUATION,
        targetStatus: InternshipStatus.COMPLETED,
        actorRole: "SYSTEM",
        signedDocuments: [InternshipDocumentType.EVALUATION],
      }).to,
    ).toBe(InternshipStatus.COMPLETED);
  });

  it("считает SLA только по рабочим дням", () => {
    const friday = new Date("2026-08-14T12:00:00+03:00");
    const due = addBusinessDays(friday, 3);
    expect(due.getDay()).toBe(3);
    expect(due.getDate()).toBe(19);
  });
});
