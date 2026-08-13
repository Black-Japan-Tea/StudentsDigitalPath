import {
  IntegrationSource,
  EmploymentType,
  IntegrationStatus,
  Prisma,
  SkillCandidateSourceType,
  StudentDataSource,
  VacancySource,
  VacancyStatus,
  VacancyType,
  WorkFormat,
} from "@prisma/client";
import { Action, assertCan, ResourceType, type AuthzUser } from "@/lib/authz";
import { oneCAdapter, type ParsedOneCImport } from "@/lib/integrations/one-c";
import type { IntegrationResult } from "@/lib/integrations/types";
import {
  vacancyAggregatorAdapter,
  type VacancyAggregatorResult,
} from "@/lib/integrations/vacancy-aggregator";
import { prisma } from "@/lib/prisma";
import { storageAdapter } from "@/lib/storage";

export interface IntegrationRunListItem {
  id: string;
  source: IntegrationSource;
  status: IntegrationStatus;
  startedAt: Date;
  recordsIn: number;
  created: number;
  updated: number;
  skipped: number;
  diffReportPath: string | null;
  errors: string[];
}

interface SyncDifference {
  extId1C: string;
  field: string;
  expected: string;
  actual: string;
}

interface SyncCounters {
  created: number;
  updated: number;
  skipped: number;
}

function assertIntegrationAccess(user: AuthzUser): void {
  assertCan(user, Action.RUN_INTEGRATION, {
    type: ResourceType.INTEGRATION,
  });
}

export async function listIntegrationRuns(
  user: AuthzUser,
): Promise<IntegrationRunListItem[]> {
  assertIntegrationAccess(user);
  const runs = await prisma.integrationRun.findMany({
    where: { deletedAt: null },
    orderBy: { startedAt: "desc" },
    take: 30,
  });
  return runs.map((run) => ({
    id: run.id,
    source: run.source,
    status: run.status,
    startedAt: run.startedAt,
    recordsIn: run.recordsIn,
    created: run.created,
    updated: run.updated,
    skipped: run.skipped,
    diffReportPath: run.diffReportPath,
    errors: Array.isArray(run.errorsJson)
      ? run.errorsJson.filter(
          (item): item is string => typeof item === "string",
        )
      : [],
  }));
}

async function applyOneCImport(data: ParsedOneCImport): Promise<SyncCounters> {
  const extIds = [
    ...new Set(
      [
        ...data.students,
        ...data.disciplines,
        ...data.works,
        ...data.languages,
      ].map((row) => row.extId1C),
    ),
  ];
  const studentRecords = await prisma.student.findMany({
    where: { extId1C: { in: extIds }, deletedAt: null },
    select: {
      id: true,
      extId1C: true,
      gpa: true,
      course: true,
      groupCode: true,
    },
  });
  const byExtId = new Map(
    studentRecords.map((student) => [student.extId1C, student]),
  );
  const counters: SyncCounters = { created: 0, updated: 0, skipped: 0 };
  const runId = `one-c-${Date.now()}`;

  await prisma.$transaction(async (transaction) => {
    for (const row of data.students) {
      const student = byExtId.get(row.extId1C);
      if (!student) {
        counters.skipped += 1;
        continue;
      }
      const changes: { field: string; oldValue: string; newValue: string }[] =
        [];
      if (Number(student.gpa) !== row.gpa) {
        changes.push({
          field: "gpa",
          oldValue: String(student.gpa),
          newValue: String(row.gpa),
        });
      }
      if (row.course !== undefined && student.course !== row.course) {
        changes.push({
          field: "course",
          oldValue: String(student.course),
          newValue: String(row.course),
        });
      }
      if (row.groupCode && student.groupCode !== row.groupCode) {
        changes.push({
          field: "groupCode",
          oldValue: student.groupCode,
          newValue: row.groupCode,
        });
      }
      if (changes.length === 0) {
        counters.skipped += 1;
        continue;
      }
      await transaction.student.update({
        where: { id: student.id },
        data: {
          gpa: new Prisma.Decimal(row.gpa),
          course: row.course ?? student.course,
          groupCode: row.groupCode ?? student.groupCode,
          syncedAt: new Date(),
        },
      });
      await transaction.studentSyncChange.createMany({
        data: changes.map((change) => ({
          studentId: student.id,
          field: change.field,
          oldValue: change.oldValue,
          newValue: change.newValue,
          runId,
        })),
      });
      await transaction.matchScoreCache.updateMany({
        where: { studentId: student.id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      counters.updated += 1;
    }

    for (const row of data.disciplines) {
      const student = byExtId.get(row.extId1C);
      if (!student) {
        counters.skipped += 1;
        continue;
      }
      const current = await transaction.studentDiscipline.findFirst({
        where: {
          studentId: student.id,
          title: row.title,
          semester: row.semester,
          deletedAt: null,
        },
      });
      if (!current) {
        await transaction.studentDiscipline.create({
          data: {
            studentId: student.id,
            title: row.title,
            semester: row.semester,
            grade: row.grade,
            gradeType: row.gradeType,
            credits: row.credits,
            source: StudentDataSource.ONE_C,
          },
        });
        counters.created += 1;
        await transaction.studentSyncChange.create({
          data: {
            studentId: student.id,
            field: `discipline:${row.title}:${row.semester}`,
            oldValue: null,
            newValue: `${row.grade}|${row.gradeType}|${row.credits}`,
            runId,
          },
        });
        continue;
      }
      const unchanged =
        current.grade === row.grade &&
        current.gradeType === row.gradeType &&
        current.credits === row.credits &&
        current.source === StudentDataSource.ONE_C;
      if (unchanged) {
        counters.skipped += 1;
        continue;
      }
      await transaction.studentDiscipline.update({
        where: { id: current.id },
        data: {
          grade: row.grade,
          gradeType: row.gradeType,
          credits: row.credits,
          source: StudentDataSource.ONE_C,
        },
      });
      await transaction.studentSyncChange.create({
        data: {
          studentId: student.id,
          field: `discipline:${row.title}:${row.semester}`,
          oldValue: `${current.grade}|${current.gradeType}|${current.credits}`,
          newValue: `${row.grade}|${row.gradeType}|${row.credits}`,
          runId,
        },
      });
      counters.updated += 1;
    }

    for (const row of data.works) {
      const student = byExtId.get(row.extId1C);
      if (!student) {
        counters.skipped += 1;
        continue;
      }
      const current = await transaction.studentWork.findFirst({
        where: {
          studentId: student.id,
          type: row.type,
          title: row.title,
          deletedAt: null,
        },
      });
      if (!current) {
        await transaction.studentWork.create({
          data: {
            studentId: student.id,
            type: row.type,
            title: row.title,
            supervisorName: row.supervisorName,
            year: row.year,
            grade: row.grade,
            source: StudentDataSource.ONE_C,
          },
        });
        counters.created += 1;
        await transaction.studentSyncChange.create({
          data: {
            studentId: student.id,
            field: `work:${row.type}:${row.title}`,
            oldValue: null,
            newValue: `${row.supervisorName}|${row.year}|${row.grade ?? ""}`,
            runId,
          },
        });
        continue;
      }
      const unchanged =
        current.supervisorName === row.supervisorName &&
        current.year === row.year &&
        current.grade === (row.grade ?? null) &&
        current.source === StudentDataSource.ONE_C;
      if (unchanged) {
        counters.skipped += 1;
        continue;
      }
      await transaction.studentWork.update({
        where: { id: current.id },
        data: {
          supervisorName: row.supervisorName,
          year: row.year,
          grade: row.grade,
          source: StudentDataSource.ONE_C,
        },
      });
      await transaction.studentSyncChange.create({
        data: {
          studentId: student.id,
          field: `work:${row.type}:${row.title}`,
          oldValue: `${current.supervisorName}|${current.year}|${current.grade ?? ""}`,
          newValue: `${row.supervisorName}|${row.year}|${row.grade ?? ""}`,
          runId,
        },
      });
      counters.updated += 1;
    }

    for (const row of data.languages) {
      const student = byExtId.get(row.extId1C);
      if (!student) {
        counters.skipped += 1;
        continue;
      }
      const current = await transaction.studentLanguage.findFirst({
        where: {
          studentId: student.id,
          language: row.language,
          deletedAt: null,
        },
      });
      if (!current) {
        await transaction.studentLanguage.create({
          data: {
            studentId: student.id,
            language: row.language,
            level: row.level,
            isVerified: row.isVerified,
            source: StudentDataSource.ONE_C,
          },
        });
        counters.created += 1;
        await transaction.studentSyncChange.create({
          data: {
            studentId: student.id,
            field: `language:${row.language}`,
            oldValue: null,
            newValue: `${row.level}|${row.isVerified}`,
            runId,
          },
        });
        continue;
      }
      const unchanged =
        current.level === row.level &&
        current.isVerified === row.isVerified &&
        current.source === StudentDataSource.ONE_C;
      if (unchanged) {
        counters.skipped += 1;
        continue;
      }
      await transaction.studentLanguage.update({
        where: { id: current.id },
        data: {
          level: row.level,
          isVerified: row.isVerified,
          source: StudentDataSource.ONE_C,
        },
      });
      await transaction.studentSyncChange.create({
        data: {
          studentId: student.id,
          field: `language:${row.language}`,
          oldValue: `${current.level}|${current.isVerified}`,
          newValue: `${row.level}|${row.isVerified}`,
          runId,
        },
      });
      counters.updated += 1;
    }
  });

  return counters;
}

async function verifyOneCImport(
  data: ParsedOneCImport,
): Promise<SyncDifference[]> {
  const extIds = [...new Set(data.students.map((row) => row.extId1C))];
  const students = await prisma.student.findMany({
    where: { extId1C: { in: extIds }, deletedAt: null },
    select: { extId1C: true, gpa: true, course: true, groupCode: true },
  });
  const byExtId = new Map(
    students.map((student) => [student.extId1C, student]),
  );
  const differences: SyncDifference[] = [];
  for (const row of data.students) {
    const student = byExtId.get(row.extId1C);
    if (!student) {
      differences.push({
        extId1C: row.extId1C,
        field: "student",
        expected: "exists",
        actual: "missing",
      });
      continue;
    }
    const fields = [
      { field: "gpa", expected: row.gpa, actual: Number(student.gpa) },
      ...(row.course === undefined
        ? []
        : [{ field: "course", expected: row.course, actual: student.course }]),
      ...(row.groupCode === undefined
        ? []
        : [
            {
              field: "groupCode",
              expected: row.groupCode,
              actual: student.groupCode,
            },
          ]),
    ];
    for (const field of fields) {
      if (field.expected !== field.actual) {
        differences.push({
          extId1C: row.extId1C,
          field: field.field,
          expected: String(field.expected),
          actual: String(field.actual),
        });
      }
    }
  }
  return differences;
}

function importRecordCount(data: ParsedOneCImport): number {
  return (
    data.students.length +
    data.disciplines.length +
    data.works.length +
    data.languages.length
  );
}

async function writeDiffReport(
  prefix: string,
  result: IntegrationResult,
): Promise<string> {
  const reportName = result.diff.length
    ? `${prefix}-diff-${Date.now()}.json`
    : `${prefix}-empty-diff-${Date.now()}.json`;
  return storageAdapter().write(
    `integrations/${reportName}`,
    JSON.stringify(
      { generatedAt: new Date().toISOString(), differences: result.diff },
      null,
      2,
    ),
  );
}

async function recordSuccessfulRun(
  result: IntegrationResult,
  startedAt: Date,
  diffReportPath: string,
): Promise<void> {
  await prisma.integrationRun.create({
    data: {
      source: result.source,
      startedAt,
      finishedAt: new Date(),
      status: IntegrationStatus.SUCCESS,
      recordsIn: result.recordsIn,
      created: result.created,
      updated: result.updated,
      skipped: result.skipped,
      errorsJson: result.errors,
      diffReportPath,
    },
  });
}

async function recordFailedRun(
  source: IntegrationResult["source"],
  startedAt: Date,
  error: unknown,
): Promise<void> {
  const message = error instanceof Error ? error.message : "Неизвестная ошибка";
  await prisma.integrationRun.create({
    data: {
      source,
      startedAt,
      finishedAt: new Date(),
      status: IntegrationStatus.FAILED,
      errorsJson: [message],
    },
  });
}

export async function runOneCImport(
  user: AuthzUser,
  files: readonly File[],
): Promise<void> {
  assertIntegrationAccess(user);
  const adapter = oneCAdapter();
  const startedAt = new Date();
  try {
    const data = await adapter.run(files);
    const counters = await applyOneCImport(data);
    const diff = await verifyOneCImport(data);
    const result: IntegrationResult = {
      source: adapter.source,
      recordsIn: importRecordCount(data),
      ...counters,
      errors: [],
      diff,
    };
    const diffReportPath = await writeDiffReport("one-c", result);
    await recordSuccessfulRun(result, startedAt, diffReportPath);
  } catch (error: unknown) {
    await recordFailedRun(adapter.source, startedAt, error);
    throw error;
  }
}

export async function runAggregatorImport(user: AuthzUser): Promise<void> {
  assertIntegrationAccess(user);
  const adapter = vacancyAggregatorAdapter();
  const startedAt = new Date();
  try {
    const adapterResult = await adapter.run([]);
    const counters = await applyVacancyAggregatorImport(adapterResult);
    const result: IntegrationResult = { ...adapterResult, ...counters };
    const diffReportPath = await writeDiffReport("aggregator", result);
    await recordSuccessfulRun(result, startedAt, diffReportPath);
  } catch (error: unknown) {
    await recordFailedRun(adapter.source, startedAt, error);
    throw error;
  }
}

async function applyVacancyAggregatorImport(
  result: VacancyAggregatorResult,
): Promise<SyncCounters> {
  const [employers, skills] = await Promise.all([
    prisma.employer.findMany({
      where: {
        name: { in: [...new Set(result.vacancies.map((item) => item.employerName))] },
        deletedAt: null,
      },
      select: { id: true, name: true },
    }),
    prisma.skill.findMany({
      where: { isActive: true, deletedAt: null },
      select: { id: true, name: true, aliases: true },
    }),
  ]);
  const employerByName = new Map(
    employers.map((employer) => [employer.name, employer.id]),
  );
  const skillByWording = new Map<string, string>();
  for (const skill of skills) {
    skillByWording.set(normalizeSkillWording(skill.name), skill.id);
    for (const alias of skill.aliases) {
      skillByWording.set(normalizeSkillWording(alias), skill.id);
    }
  }
  const counters: SyncCounters = { created: 0, updated: 0, skipped: 0 };
  const now = new Date();

  await prisma.$transaction(async (transaction) => {
    for (const item of result.vacancies) {
      const employerId = employerByName.get(item.employerName);
      if (!employerId) {
        throw new Error(`Работодатель ${item.employerName} не найден`);
      }
      const source =
        item.source === "HH" ? VacancySource.HH : VacancySource.TRUDVSEM;
      const existing = await transaction.vacancy.findFirst({
        where: {
          externalId: item.externalId,
          deletedAt: null,
        },
        select: { id: true },
      });
      const vacancy = existing
        ? await transaction.vacancy.update({
            where: { id: existing.id },
            data: {
              employerId,
              title: item.title,
              source,
              externalUrl: item.externalUrl,
              status: VacancyStatus.PUBLISHED,
              publishedAt: now,
              deletedAt: null,
            },
            select: { id: true },
          })
        : await transaction.vacancy.create({
            data: {
              employerId,
              title: item.title,
              type: VacancyType.INTERNSHIP,
              description:
                "Внешняя демонстрационная вакансия из mock-агрегатора. Подробности и отклик доступны на сайте источника.",
              city: "Москва",
              workFormat: WorkFormat.HYBRID,
              employment: EmploymentType.PART_TIME,
              targetProgramIds: [],
              targetCourses: [],
              seats: 1,
              status: VacancyStatus.PUBLISHED,
              source,
              externalId: item.externalId,
              externalUrl: item.externalUrl,
              publishedAt: now,
            },
            select: { id: true },
          });
      if (existing) counters.updated += 1;
      else counters.created += 1;

      const matchedSkillIds = new Set<string>();
      for (const wording of item.skills) {
        const skillId = skillByWording.get(normalizeSkillWording(wording));
        if (skillId) {
          matchedSkillIds.add(skillId);
          continue;
        }
        const candidate = await transaction.skillCandidate.findFirst({
          where: {
            rawText: wording,
            sourceType: SkillCandidateSourceType.VACANCY,
            sourceId: vacancy.id,
            deletedAt: null,
          },
          select: { id: true },
        });
        if (!candidate) {
          await transaction.skillCandidate.create({
            data: {
              rawText: wording,
              sourceType: SkillCandidateSourceType.VACANCY,
              sourceId: vacancy.id,
            },
          });
        }
      }
      await transaction.vacancySkill.updateMany({
        where: {
          vacancyId: vacancy.id,
          skillId: { notIn: [...matchedSkillIds] },
          deletedAt: null,
        },
        data: { deletedAt: now },
      });
      for (const skillId of matchedSkillIds) {
        await transaction.vacancySkill.upsert({
          where: { vacancyId_skillId: { vacancyId: vacancy.id, skillId } },
          update: { isRequired: true, minLevel: 2, deletedAt: null },
          create: {
            vacancyId: vacancy.id,
            skillId,
            isRequired: true,
            minLevel: 2,
          },
        });
      }
    }
  });
  return counters;
}

function normalizeSkillWording(value: string): string {
  return value.trim().toLocaleLowerCase("ru-RU");
}
