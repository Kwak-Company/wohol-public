import { toDayNumber } from '../../lib/second-visa/calculator';
import { SOURCES, STALE_AFTER_DAYS, type SourceId } from '../../lib/second-visa/rules';

/** 2027-02-28 → 2027년 2월 28일 */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${year}년 ${month}월 ${day}일`;
}

/** 2027-02-28 → 2월 28일 (연도는 묶음 제목으로 따로 보여줄 때) */
export function formatMonthDay(iso: string): string {
  const [, month, day] = iso.split('-').map(Number);
  return `${month}월 ${day}일`;
}

/** 주요 날짜를 연도별로 묶는다. 입력 순서(날짜순)를 유지한다. */
export function groupKeyDatesByYear<T extends { date: string }>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const year = item.date.slice(0, 4);
    groups.set(year, [...(groups.get(year) ?? []), item]);
  }
  return [...groups];
}

/** "바로 신청 마감(23:59 캔버라 시간)" → 제목 "바로 신청 마감", 보충 "23:59 캔버라 시간" */
export function splitKeyDateLabel(label: string): { title: string; note: string | null } {
  const match = /^(.*?)\s*\(([^()]*)\)$/.exec(label);
  return match ? { title: match[1], note: match[2] } : { title: label, note: null };
}

/** 2026-12-05 → 2026. 12. 5. (가이드 글 근거 표기와 같다) */
export function formatShortDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${year}. ${month}. ${day}.`;
}

/** 일수는 소수 첫째 자리까지 보여준다. 예: 61, 43.6 */
export function formatDays(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** 확인일이 today보다 STALE_AFTER_DAYS일 넘게 지났으면 "최근 확인 전" */
export function isStale(checkedOn: string, today: string): boolean {
  const checked = toDayNumber(checkedOn);
  const now = toDayNumber(today);
  if (checked === null || now === null) return false;
  return now - checked > STALE_AFTER_DAYS;
}

/** 짧은 출처 이름(판정 옆 근거 링크용) */
export const SOURCE_SHORT_NAMES: Record<SourceId, string> = {
  'specified-work': '이민성 Specified work 안내',
  'second-417': '이민성 세컨 417 안내',
  'third-417': '이민성 써드 417 안내',
  'registration-process': '이민성 등록·초청 제도 공지',
};

export function sourceById(id: SourceId) {
  return SOURCES[id];
}
