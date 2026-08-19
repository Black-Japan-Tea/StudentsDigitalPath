const DATE_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Moscow",
});

const TIME_FORMATTER = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Europe/Moscow",
});

function asDate(value: Date | string): Date {
  return typeof value === "string" ? new Date(value) : value;
}

export function formatDeadline(value: Date | string): string {
  const date = asDate(value);
  return `до ${TIME_FORMATTER.format(date)} ${DATE_FORMATTER.format(date)}`;
}

export function formatLongDateTime(value: Date | string): string {
  const date = asDate(value);
  return `${DATE_FORMATTER.format(date)}, ${TIME_FORMATTER.format(date)}`;
}
