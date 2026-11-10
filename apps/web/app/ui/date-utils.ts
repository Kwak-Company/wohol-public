const pad = (value: number) => String(value).padStart(2, '0');

export const todaySeoul = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

export function parseDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

export const formatIso = (year: number, month: number, day: number) =>
  `${year}-${pad(month)}-${pad(day)}`;

export const formatKorean = (iso: string) => {
  const { year, month, day } = parseDate(iso);
  return `${year}년 ${month}월 ${day}일`;
};

export const daysInMonth = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

export const weekday = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day)).getUTCDay();

export function addDays(iso: string, days: number) {
  const { year, month, day } = parseDate(iso);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function addMonths(iso: string, months: number) {
  const { year, month, day } = parseDate(iso);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const targetYear = target.getUTCFullYear();
  const targetMonth = target.getUTCMonth() + 1;
  return formatIso(targetYear, targetMonth, Math.min(day, daysInMonth(targetYear, targetMonth)));
}
