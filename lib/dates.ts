const DAY = 86_400_000;

export function validDate(value: string) {
  return /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

export function shift(date: string, days: number) {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}

export function lengthInDays(from: string, to: string) {
  return (Date.parse(to) - Date.parse(from)) / DAY + 1;
}

export function calendar(from: string, to: string) {
  return Array.from({ length: lengthInDays(from, to) }, (_, i) => shift(from, i));
}
