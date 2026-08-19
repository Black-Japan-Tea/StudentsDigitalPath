import { describe, expect, it } from "vitest";
import { organizationInitial, personInitials } from "@/lib/format/initials";

describe("инициалы для аватаров", () => {
  it("показывает сначала инициал имени, затем фамилии", () => {
    expect(personInitials("Кузнецова Мария Александровна")).toBe("МК");
  });

  it("корректно обрабатывает составные пробелы и одно слово", () => {
    expect(personInitials("  Кузнецова   Мария  ")).toBe("МК");
    expect(personInitials("Студент")).toBe("С");
  });

  it("для работодателя берёт одну букву названия", () => {
    expect(organizationInitial("Российский экспортный центр")).toBe("Р");
  });
});
