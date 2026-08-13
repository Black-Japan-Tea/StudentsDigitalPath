import { IntegrationStatus, InternshipStatus } from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import { prisma } from "@/lib/prisma";

export interface AcceptanceSnapshot {
  students: number;
  skills: number;
  employers: number;
  vacancies: number;
  internships: number;
  advancedInternships: number;
  resumes: number;
  completedProfiles: number;
  referenceDiffPath: string | null;
  referenceImportSucceeded: boolean;
}

export async function getAcceptanceSnapshot(
  user: AuthzUser,
): Promise<AcceptanceSnapshot> {
  assertCan(user, Action.INTERNAL_MAINTENANCE, {
    type: ResourceType.SYSTEM,
  });
  const advancedStatuses: readonly InternshipStatus[] = [
    InternshipStatus.ASSIGNMENT,
    InternshipStatus.IN_PROGRESS,
    InternshipStatus.REPORT,
    InternshipStatus.EVALUATION,
    InternshipStatus.COMPLETED,
  ];
  const [
    students,
    skills,
    employers,
    vacancies,
    internships,
    advancedInternships,
    resumes,
    completedProfiles,
    referenceRun,
  ] = await Promise.all([
    prisma.student.count({ where: { deletedAt: null } }),
    prisma.skill.count({ where: { deletedAt: null } }),
    prisma.employer.count({ where: { deletedAt: null } }),
    prisma.vacancy.count({ where: { deletedAt: null } }),
    prisma.internship.count({ where: { deletedAt: null } }),
    prisma.internship.count({
      where: { status: { in: [...advancedStatuses] }, deletedAt: null },
    }),
    prisma.resume.count({ where: { deletedAt: null } }),
    prisma.student.count({
      where: {
        deletedAt: null,
        skills: { some: { deletedAt: null } },
        languages: { some: { deletedAt: null } },
        achievements: { some: { deletedAt: null } },
        resumes: { some: { deletedAt: null } },
      },
    }),
    prisma.integrationRun.findUnique({
      where: { id: "integration-reference-1c" },
    }),
  ]);

  return {
    students,
    skills,
    employers,
    vacancies,
    internships,
    advancedInternships,
    resumes,
    completedProfiles,
    referenceDiffPath: referenceRun?.diffReportPath ?? null,
    referenceImportSucceeded:
      referenceRun?.status === IntegrationStatus.SUCCESS &&
      referenceRun.diffReportPath?.includes("reference-diff") === true,
  };
}
