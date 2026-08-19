import { describe, expect, it } from "vitest";
import {
  formatFileTimestamp,
  timestampedPdfFilename,
} from "@/lib/exports/filename";

describe("имена экспортируемых PDF", () => {
  it("добавляет московские дату и время в безопасном формате", () => {
    const createdAt = new Date("2026-08-13T09:34:56.000Z");

    expect(formatFileTimestamp(createdAt)).toBe("2026-08-13_12-34-56");
    expect(timestampedPdfFilename("Resume RU", createdAt)).toBe(
      "resume-ru_2026-08-13_12-34-56.pdf",
    );
  });

  it("отклоняет пустую основу имени", () => {
    expect(() => timestampedPdfFilename("   ")).toThrow(
      "Основа имени PDF не задана",
    );
  });
});
