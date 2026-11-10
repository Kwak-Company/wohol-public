// 주간 워홀 브리핑 Markdown 파일을 읽고 검증한다(ADR-017).
// Next 빌드와 `check:briefings` 스크립트(node 타입 제거 실행)가 함께 쓰므로
// Next 전용 기능이나 경로 별칭(@/)을 쓰지 않는다.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  asRecord,
  type ContentSource,
  createMarkdown,
  isDate,
  isInternalPath,
  isText,
  parseFrontmatter,
  parseSources,
} from './content-common.ts';

/** 회 화면은 이 순서대로 등급 묶음을 보여준다(PRD-weekly-briefing B1). */
export const BRIEFING_TIERS = {
  must: { emoji: '🔴', label: '이번 주 꼭 알아야 할 것' },
  life: { emoji: '🟡', label: '생활 소식' },
  big: { emoji: '⚪', label: '호주 큰 뉴스' },
} as const;
export type BriefingTier = keyof typeof BRIEFING_TIERS;

export type BriefingLink = { href: string; label: string };

export type BriefingItem = {
  tier: BriefingTier;
  title: string;
  summary: string;
  sources: ContentSource[];
  /** 사이트 내 관련 화면. href는 `/`로 시작하는 내부 경로다. */
  related: BriefingLink | null;
};

export type BriefingUpcoming = { date: string; label: string; href: string | null };

export type Briefing = {
  /** 주 시작일(YYYY-MM-DD). 파일 이름이자 주소(`/briefing/<week>`)다. */
  week: string;
  title: string;
  publishedOn: string;
  summary: string;
  items: BriefingItem[];
  upcoming: BriefingUpcoming[];
  /** 운영자 한마디(Markdown). 없으면 빈 문자열. */
  body: string;
};

export function briefingsDir(): string {
  return path.join(process.cwd(), 'content', 'briefings');
}

function parseItems(value: unknown, errors: string[]): BriefingItem[] {
  const items: BriefingItem[] = [];
  if (!Array.isArray(value) || value.length === 0) {
    errors.push('items(소식)가 최소 1개 있어야 한다');
    return items;
  }
  value.forEach((raw: unknown, index) => {
    const label = `items[${index}]`;
    const item = asRecord(raw);
    const before = errors.length;
    if (typeof item.tier !== 'string' || !(item.tier in BRIEFING_TIERS)) {
      errors.push(`${label}.tier는 ${Object.keys(BRIEFING_TIERS).join(', ')} 중 하나다`);
    }
    if (!isText(item.title)) errors.push(`${label}.title이 없다`);
    if (!isText(item.summary)) errors.push(`${label}.summary가 없다`);
    const sources = parseSources(item.sources, errors, `${label}.sources`);
    let related: BriefingLink | null = null;
    if (item.related !== undefined && item.related !== null) {
      const link = asRecord(item.related);
      if (!isInternalPath(link.href)) {
        errors.push(`${label}.related.href는 /로 시작하는 사이트 내부 경로다`);
      }
      if (!isText(link.label)) errors.push(`${label}.related.label이 없다`);
      if (isInternalPath(link.href) && isText(link.label)) {
        related = { href: link.href, label: link.label };
      }
    }
    if (errors.length === before) {
      items.push({
        tier: item.tier as BriefingTier,
        title: item.title as string,
        summary: item.summary as string,
        sources,
        related,
      });
    }
  });
  return items;
}

function parseUpcoming(value: unknown, errors: string[]): BriefingUpcoming[] {
  const upcoming: BriefingUpcoming[] = [];
  if (value === undefined || value === null) return upcoming;
  if (!Array.isArray(value)) {
    errors.push('upcoming은 목록이다');
    return upcoming;
  }
  value.forEach((raw: unknown, index) => {
    const label = `upcoming[${index}]`;
    const entry = asRecord(raw);
    const before = errors.length;
    if (!isDate(entry.date)) errors.push(`${label}.date는 YYYY-MM-DD 날짜다`);
    if (!isText(entry.label)) errors.push(`${label}.label이 없다`);
    const hasHref = entry.href !== undefined && entry.href !== null;
    if (hasHref && !isInternalPath(entry.href)) {
      errors.push(`${label}.href는 /로 시작하는 사이트 내부 경로다`);
    }
    if (errors.length === before) {
      upcoming.push({
        date: entry.date as string,
        label: entry.label as string,
        href: hasHref ? (entry.href as string) : null,
      });
    }
  });
  return upcoming.sort((a, b) => a.date.localeCompare(b.date));
}

type ParseResult = { briefing: Briefing; errors: [] } | { briefing: null; errors: string[] };

/** 브리핑 파일 하나를 해석한다. 문제가 있으면 모든 오류를 모아 돌려준다. */
export function parseBriefing(week: string, raw: string): ParseResult {
  const errors: string[] = [];
  if (!isDate(week)) errors.push('파일 이름은 주 시작일 YYYY-MM-DD다');

  const parsed = parseFrontmatter(raw);
  if (parsed.error !== null) return { briefing: null, errors: [...errors, parsed.error] };
  const { meta, body } = parsed;

  if (!isText(meta.title)) errors.push('title이 없다');
  if (!isDate(meta.publishedOn)) errors.push('publishedOn은 YYYY-MM-DD 날짜다');
  if (!isText(meta.summary)) errors.push('summary가 없다');

  const items = parseItems(meta.items, errors);
  if (Array.isArray(meta.items) && !meta.items.some((item) => asRecord(item).tier === 'must')) {
    errors.push('must(꼭 알아야 할 것) 항목이 최소 1개 있어야 한다');
  }
  const upcoming = parseUpcoming(meta.upcoming, errors);

  if (errors.length > 0) return { briefing: null, errors };
  return {
    briefing: {
      week,
      title: meta.title as string,
      publishedOn: meta.publishedOn as string,
      summary: meta.summary as string,
      items,
      upcoming,
      body,
    },
    errors: [],
  };
}

export type BriefingFileReport = { file: string; errors: string[] };

/** 폴더의 모든 브리핑 파일을 검사한다. 폴더가 없으면 빈 결과다. */
export function checkBriefings(dir = briefingsDir()): {
  briefings: Briefing[];
  problems: BriefingFileReport[];
} {
  const briefings: Briefing[] = [];
  const problems: BriefingFileReport[] = [];
  if (!existsSync(dir)) return { briefings, problems };
  const files = readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .sort();
  for (const file of files) {
    const result = parseBriefing(file.slice(0, -3), readFileSync(path.join(dir, file), 'utf8'));
    if (result.briefing) briefings.push(result.briefing);
    else problems.push({ file, errors: result.errors });
  }
  return { briefings, problems };
}

/** 최신 회(주 시작일이 늦은 회)부터 정렬한다. */
export function sortBriefings(briefings: Briefing[]): Briefing[] {
  return [...briefings].sort((a, b) => b.week.localeCompare(a.week));
}

/** 빌드에서 쓰는 로더. 잘못된 브리핑이 하나라도 있으면 빌드를 멈춘다. 최신순이다. */
export function loadBriefings(dir = briefingsDir()): Briefing[] {
  const { briefings, problems } = checkBriefings(dir);
  if (problems.length > 0) {
    const detail = problems.map((p) => `${p.file}: ${p.errors.join('; ')}`).join('\n');
    throw new Error(`브리핑 파일 검증 실패\n${detail}`);
  }
  return sortBriefings(briefings);
}

/** 최신 회. 파일이 없으면 null. */
export function latestBriefing(dir = briefingsDir()): Briefing | null {
  return loadBriefings(dir)[0] ?? null;
}

/** 등급 순서대로 묶는다. 빈 묶음은 뺀다. */
export function groupByTier(items: BriefingItem[]) {
  return (Object.keys(BRIEFING_TIERS) as BriefingTier[])
    .map((tier) => ({ tier, ...BRIEFING_TIERS[tier], items: items.filter((i) => i.tier === tier) }))
    .filter((group) => group.items.length > 0);
}

/** 회 화면에서 항목의 위치 이름. 등급 안에서 1부터 센다. 예: must-1 */
export function itemAnchor(tier: BriefingTier, indexInTier: number): string {
  return `${tier}-${indexInTier + 1}`;
}

export type BriefingHeadline = { anchor: string; tier: BriefingTier; emoji: string; title: string };

/** 홈 상단 띠에 넘겨 보여줄 제목 목록. 회 화면과 같은 등급 순서다. */
export function briefingHeadlines(briefing: Briefing): BriefingHeadline[] {
  return groupByTier(briefing.items).flatMap((group) =>
    group.items.map((item, index) => ({
      anchor: itemAnchor(group.tier, index),
      tier: group.tier,
      emoji: group.emoji,
      title: item.title,
    })),
  );
}

const markdown = createMarkdown();

/** 운영자 한마디를 HTML로 바꾼다. 운영자가 저장소에 커밋한 파일이다. 사용자 입력이 아니다. */
export function renderBriefingNote(body: string): string {
  return body ? markdown.parse(body, { async: false }) : '';
}
