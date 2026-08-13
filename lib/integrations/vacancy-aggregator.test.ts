import { IntegrationSource } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  MockVacancyAggregatorAdapter,
  normalizedVacancyFixture,
} from "@/lib/integrations/vacancy-aggregator";

describe("mock-агрегатор вакансий", () => {
  it("нормализует ровно 40 уникальных внешних вакансий", () => {
    const vacancies = normalizedVacancyFixture();
    expect(vacancies).toHaveLength(40);
    expect(new Set(vacancies.map((item) => item.externalId)).size).toBe(40);
    expect(
      vacancies.every(
        (item) =>
          item.externalUrl.startsWith("https://") && item.skills.length > 0,
      ),
    ).toBe(true);
    expect(new Set(vacancies.map((item) => item.source))).toEqual(
      new Set(["HH", "TRUDVSEM"]),
    );
  });

  it("возвращает контракт запуска с числом входных записей", async () => {
    const result = await new MockVacancyAggregatorAdapter().run();
    expect(result.source).toBe(IntegrationSource.HH);
    expect(result.recordsIn).toBe(40);
    expect(result.vacancies).toHaveLength(40);
  });
});
