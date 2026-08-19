import { describe, expect, it } from "vitest";
import { formatRussianCount } from "@/lib/format/count";

const changes = {
  one: "изменение",
  few: "изменения",
  many: "изменений",
} as const;

describe("русские числительные", () => {
  it.each([
    [0, "0 изменений"],
    [1, "1 изменение"],
    [2, "2 изменения"],
    [5, "5 изменений"],
    [11, "11 изменений"],
    [21, "21 изменение"],
    [24, "24 изменения"],
    [111, "111 изменений"],
  ])("форматирует %i", (count, expected) => {
    expect(formatRussianCount(count, changes)).toBe(expected);
  });
});
