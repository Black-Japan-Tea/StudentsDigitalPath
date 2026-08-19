export interface RussianCountForms {
  one: string;
  few: string;
  many: string;
}

export function russianCountForm(
  count: number,
  forms: RussianCountForms,
): string {
  const absolute = Math.abs(Math.trunc(count));
  const lastTwoDigits = absolute % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return forms.many;
  const lastDigit = absolute % 10;
  if (lastDigit === 1) return forms.one;
  if (lastDigit >= 2 && lastDigit <= 4) return forms.few;
  return forms.many;
}

export function formatRussianCount(
  count: number,
  forms: RussianCountForms,
): string {
  return `${count} ${russianCountForm(count, forms)}`;
}
