import { Role } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  Action,
  can,
  PublicActorRole,
  ResourceType,
  type AuthzUser,
} from "@/lib/authz";

const student: AuthzUser = {
  id: "student-user",
  role: Role.STUDENT,
  studentId: "student-1",
};

const employer: AuthzUser = {
  id: "employer-user",
  role: Role.EMPLOYER,
  employerId: "employer-1",
};

describe("границы доступа к стажировкам", () => {
  it("разрешает студенту переход только в собственной стажировке", () => {
    expect(
      can(student, Action.TRANSITION_INTERNSHIP, {
        type: ResourceType.INTERNSHIP,
        studentId: "student-1",
        employerId: "employer-1",
      }),
    ).toBe(true);
    expect(
      can(student, Action.TRANSITION_INTERNSHIP, {
        type: ResourceType.INTERNSHIP,
        studentId: "student-2",
        employerId: "employer-1",
      }),
    ).toBe(false);
  });

  it("разрешает работодателю переход только в кейсе своей организации", () => {
    expect(
      can(employer, Action.TRANSITION_INTERNSHIP, {
        type: ResourceType.INTERNSHIP,
        studentId: "student-1",
        employerId: "employer-1",
      }),
    ).toBe(true);
    expect(
      can(employer, Action.TRANSITION_INTERNSHIP, {
        type: ResourceType.INTERNSHIP,
        studentId: "student-1",
        employerId: "employer-2",
      }),
    ).toBe(false);
  });

  it("сохраняет факультетское ограничение для кафедры", () => {
    const department: AuthzUser = {
      id: "department-user",
      role: Role.DEPT,
      facultyId: "faculty-1",
    };
    expect(
      can(department, Action.READ_INTERNSHIP, {
        type: ResourceType.INTERNSHIP,
        facultyId: "faculty-2",
      }),
    ).toBe(false);
  });

  it("разрешает публичному субъекту только публичный профиль", () => {
    const publicLink = {
      id: PublicActorRole.PUBLIC_LINK,
      role: PublicActorRole.PUBLIC_LINK,
    } as const;
    expect(
      can(publicLink, Action.READ_PUBLIC_PROFILE, {
        type: ResourceType.PROFILE,
      }),
    ).toBe(true);
    expect(
      can(publicLink, Action.READ_STUDENT_PROFILE, {
        type: ResourceType.PROFILE,
      }),
    ).toBe(false);
  });
});
