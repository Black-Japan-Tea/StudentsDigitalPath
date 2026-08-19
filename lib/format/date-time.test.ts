import { describe, expect, it } from "vitest";
import { formatDeadline, formatLongDateTime } from "@/lib/format/date-time";

describe("дата и время интерфейса", () => {
  const value = new Date("2026-07-01T12:45:00.000Z");

  it("показывает московское время перед датой срока", () => {
    expect(formatDeadline(value)).toBe("до 15:45 01 июля 2026 г.");
  });

  it("показывает дату и московское время события", () => {
    expect(formatLongDateTime(value)).toBe("01 июля 2026 г., 15:45");
  });
});
