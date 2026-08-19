const FALLBACK_INITIAL = "—";

function words(value: string): string[] {
  return value.trim().split(/\s+/u).filter(Boolean);
}

function firstLetter(value: string | undefined): string {
  return value?.slice(0, 1).toLocaleUpperCase("ru-RU") ?? FALLBACK_INITIAL;
}

export function personInitials(fullName: string): string {
  const nameParts = words(fullName);
  if (nameParts.length === 0) return FALLBACK_INITIAL;
  const familyName = nameParts[0];
  const givenName = nameParts[1];
  return givenName
    ? `${firstLetter(givenName)}${firstLetter(familyName)}`
    : firstLetter(familyName);
}

export function organizationInitial(name: string): string {
  return firstLetter(words(name)[0]);
}
