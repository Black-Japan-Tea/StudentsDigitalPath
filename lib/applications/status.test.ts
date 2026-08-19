import { ApplicationStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  applicationStatusTargets,
  canMoveApplication,
} from "@/lib/applications/status";

describe("переходы отклика в канбане", () => {
  it("разрешает основной поток и отказ", () => {
    expect(
      canMoveApplication(ApplicationStatus.NEW, ApplicationStatus.VIEWED),
    ).toBe(true);
    expect(
      canMoveApplication(ApplicationStatus.VIEWED, ApplicationStatus.INVITED),
    ).toBe(true);
    expect(
      canMoveApplication(ApplicationStatus.INVITED, ApplicationStatus.ACCEPTED),
    ).toBe(true);
    expect(
      canMoveApplication(ApplicationStatus.NEW, ApplicationStatus.REJECTED),
    ).toBe(true);
  });

  it("позволяет вернуть отклик из отказа в новые", () => {
    expect(
      applicationStatusTargets(ApplicationStatus.REJECTED),
    ).toStrictEqual([ApplicationStatus.NEW]);
  });

  it("запрещает перескоки и изменение оформленного отклика", () => {
    expect(
      canMoveApplication(ApplicationStatus.NEW, ApplicationStatus.ACCEPTED),
    ).toBe(false);
    expect(applicationStatusTargets(ApplicationStatus.ACCEPTED)).toStrictEqual(
      [],
    );
  });
});
