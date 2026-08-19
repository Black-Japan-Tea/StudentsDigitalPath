const FILE_TIMESTAMP_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Moscow",
});

export function formatFileTimestamp(createdAt: Date): string {
  const parts = new Map(
    FILE_TIMESTAMP_FORMATTER.formatToParts(createdAt).map((part) => [
      part.type,
      part.value,
    ]),
  );
  const value = (type: Intl.DateTimeFormatPartTypes): string => {
    const part = parts.get(type);
    if (!part) throw new Error(`Не удалось определить часть даты: ${type}`);
    return part;
  };
  return `${value("year")}-${value("month")}-${value("day")}_${value("hour")}-${value("minute")}-${value("second")}`;
}

export function timestampedPdfFilename(
  baseName: string,
  createdAt = new Date(),
): string {
  const safeBaseName = baseName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!safeBaseName) throw new Error("Основа имени PDF не задана");
  return `${safeBaseName}_${formatFileTimestamp(createdAt)}.pdf`;
}
