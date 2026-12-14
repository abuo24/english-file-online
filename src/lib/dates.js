// Local calendar dates as YYYY-MM-DD strings.
export function today() {
  const d = new Date();
  return toISO(d);
}
export function toISO(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return toISO(d);
}
export const asDate = (iso) => new Date(iso + 'T12:00:00');
