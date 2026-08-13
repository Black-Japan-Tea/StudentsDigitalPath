import { IntegrationSource } from "@prisma/client";
import type {
  IntegrationResult,
} from "@/lib/integrations/types";
import { IntegrationNotImplementedError } from "@/lib/integrations/types";
import vacancyFixture from "@/fixtures/vacancies.json";

interface VacancyFixtureItem {
  externalId: string;
  title: string;
  employerName: string;
  source: "HH" | "TRUDVSEM";
  externalUrl: string;
  skills: readonly string[];
}

export interface VacancyAggregatorResult extends IntegrationResult {
  vacancies: readonly VacancyFixtureItem[];
}

export interface VacancyAggregatorAdapter {
  readonly source: IntegrationSource;
  readonly mode: "mock" | "real";
  run(files: readonly File[]): Promise<VacancyAggregatorResult>;
}

export function normalizedVacancyFixture(): VacancyFixtureItem[] {
  const base: readonly VacancyFixtureItem[] = vacancyFixture.map((item) => {
    if (item.source !== "HH" && item.source !== "TRUDVSEM") {
      throw new Error(`Недопустимый источник вакансии: ${item.source}`);
    }
    return { ...item, source: item.source };
  });
  if (!base.length)
    throw new Error("Фикстура агрегатора вакансий пуста или повреждена");
  return Array.from({ length: 40 }, (_, index) => {
    const source = base[index % base.length];
    if (!source) throw new Error("Не удалось собрать mock-фикстуру вакансий");
    return {
      ...source,
      externalId: `AGG-MOCK-${String(index + 1).padStart(3, "0")}`,
      title:
        index < base.length ? source.title : `${source.title} · ${index + 1}`,
      externalUrl: `https://example.org/vacancies/${index + 1}`,
    };
  });
}

export class MockVacancyAggregatorAdapter implements VacancyAggregatorAdapter {
  public readonly source = IntegrationSource.HH;
  public readonly mode = "mock" as const;
  public async run(): Promise<VacancyAggregatorResult> {
    const fixture = normalizedVacancyFixture();
    return {
      source: this.source,
      recordsIn: fixture.length,
      created: 0,
      updated: 0,
      skipped: 0,
      errors: [],
      diff: [],
      vacancies: fixture,
    };
  }
}
export class RealVacancyAggregatorAdapter implements VacancyAggregatorAdapter {
  public readonly source = IntegrationSource.HH;
  public readonly mode = "real" as const;
  public async run(): Promise<VacancyAggregatorResult> {
    throw new IntegrationNotImplementedError(this.source);
  }
}
export function vacancyAggregatorAdapter(): VacancyAggregatorAdapter {
  return process.env.INTEGRATION_MODE === "real"
    ? new RealVacancyAggregatorAdapter()
    : new MockVacancyAggregatorAdapter();
}
