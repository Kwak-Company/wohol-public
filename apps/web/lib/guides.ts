// 꿀팁 가이드 Markdown 파일을 읽고 검증한다(ADR-013).
// Next 빌드와 `check:guides` 스크립트(node 타입 제거 실행)가 함께 쓰므로
// Next 전용 기능이나 경로 별칭(@/)을 쓰지 않는다.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  asRecord,
  type ContentSource,
  createMarkdown,
  isDate,
  isText,
  parseFrontmatter,
  parseSources,
} from './content-common.ts';

export { formatDate } from './content-common.ts';

/** 목록은 이 순서대로 카테고리 묶음을 보여준다. */
export const GUIDE_CATEGORIES = {
  visa: '비자',
  work: '일',
  money: '세금·돈',
  housing: '집',
  life: '출국·생활',
} as const;
export type GuideCategory = keyof typeof GUIDE_CATEGORIES;

/** 확인일이 이 일수를 넘으면 "최근 확인 전"으로 표시한다(docs/sources/README.md). */
export const STALE_AFTER_DAYS = 30;

export type GuideSource = ContentSource;

/** 경험자 이야기의 출처 정보. 화면에는 대화 채널 이름·원문·닉네임을 싣지 않는다(docs/sources/README.md). */
export type GuideCommunity = {
  period: string;
  analyzedOn: string;
  askers: number;
};

export type Guide = {
  slug: string;
  title: string;
  /** 검색 결과 제목. 없으면 title을 쓴다. 화면 제목(h1)은 항상 title이다. */
  seoTitle: string | null;
  description: string;
  category: GuideCategory;
  publishedOn: string;
  /** 목록 순서. 작을수록 앞이고, 없으면 공개일 순서로 뒤에 둔다. */
  order: number | null;
  /** 목록에서 제목 옆에 강조할 짧은 문구. 예: 2/28 바로 신청 마감 */
  notice: string | null;
  sources: GuideSource[];
  community: GuideCommunity | null;
  body: string;
};

/** 본문 상자. `:::community` … `:::` 형식으로 쓴다. */
export const GUIDE_BOXES = {
  community: '경험자 이야기',
  myth: '흔한 오해',
  note: '알아두기',
} as const;
type GuideBox = keyof typeof GUIDE_BOXES;
const BOX_OPEN = /^:::(\w+)[ \t]*(.*)$/;
const BOX_CLOSE = /^:::\s*$/;

export function guidesDir(): string {
  return path.join(process.cwd(), 'content', 'guides');
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function boxErrors(body: string): string[] {
  const errors: string[] = [];
  let open: string | null = null;
  for (const line of body.split('\n')) {
    const start = BOX_OPEN.exec(line);
    if (!open && start && start[1]) {
      if (start[1] in GUIDE_BOXES) open = start[1];
      else errors.push(`알 수 없는 상자 :::${start[1]}`);
    } else if (open && BOX_CLOSE.test(line)) open = null;
  }
  if (open) errors.push(`:::${open} 상자가 닫히지 않았다`);
  return errors;
}

type ParseResult = { guide: Guide; errors: [] } | { guide: null; errors: string[] };

/** 가이드 파일 하나를 해석한다. 문제가 있으면 모든 오류를 모아 돌려준다. */
export function parseGuide(slug: string, raw: string): ParseResult {
  const errors: string[] = [];
  if (!SLUG_PATTERN.test(slug)) errors.push('파일 이름은 영문 소문자·숫자·하이픈만 쓴다');

  const parsed = parseFrontmatter(raw);
  if (parsed.error !== null) return { guide: null, errors: [...errors, parsed.error] };
  const { meta, body } = parsed;

  if (!isText(meta.title)) errors.push('title이 없다');
  if (meta.seoTitle !== undefined && !isText(meta.seoTitle)) errors.push('seoTitle은 문구다');
  if (!isText(meta.description)) errors.push('description이 없다');
  if (typeof meta.category !== 'string' || !(meta.category in GUIDE_CATEGORIES)) {
    errors.push(`category는 ${Object.keys(GUIDE_CATEGORIES).join(', ')} 중 하나다`);
  }
  if (!isDate(meta.publishedOn)) errors.push('publishedOn은 YYYY-MM-DD 날짜다');
  if (!body) errors.push('본문이 비어 있다');
  if (meta.order !== undefined && !Number.isInteger(meta.order)) errors.push('order는 정수다');
  if (meta.notice !== undefined && (!isText(meta.notice) || meta.notice.length > 20)) {
    errors.push('notice는 20자 이하 문구다');
  }
  errors.push(...boxErrors(body));

  let community: GuideCommunity | null = null;
  if (meta.community !== undefined) {
    const c = asRecord(meta.community);
    const before = errors.length;
    if (!isText(c.period)) errors.push('community.period(대화 기간)가 없다');
    if (!isDate(c.analyzedOn)) errors.push('community.analyzedOn은 YYYY-MM-DD 날짜다');
    if (!Number.isInteger(c.askers) || (c.askers as number) < 1) {
      errors.push('community.askers는 1 이상의 정수다');
    }
    if (errors.length === before) {
      community = {
        period: c.period as string,
        analyzedOn: c.analyzedOn as string,
        askers: c.askers as number,
      };
    }
  } else if (/^:::community/m.test(body)) {
    errors.push('경험자 이야기 상자를 쓰면 community(period, analyzedOn, askers)가 필요하다');
  }

  const sources = parseSources(meta.sources, errors);

  if (errors.length > 0) return { guide: null, errors };
  return {
    guide: {
      slug,
      title: meta.title as string,
      seoTitle: isText(meta.seoTitle) ? meta.seoTitle : null,
      description: meta.description as string,
      category: meta.category as GuideCategory,
      publishedOn: meta.publishedOn as string,
      order: (meta.order as number | undefined) ?? null,
      notice: isText(meta.notice) ? meta.notice : null,
      sources,
      community,
      body,
    },
    errors: [],
  };
}

export type GuideFileReport = { file: string; errors: string[] };

/** 폴더의 모든 가이드 파일을 검사한다. */
export function checkGuides(dir = guidesDir()): { guides: Guide[]; problems: GuideFileReport[] } {
  const guides: Guide[] = [];
  const problems: GuideFileReport[] = [];
  const files = readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .sort();
  for (const file of files) {
    const result = parseGuide(file.slice(0, -3), readFileSync(path.join(dir, file), 'utf8'));
    if (result.guide) guides.push(result.guide);
    else problems.push({ file, errors: result.errors });
  }
  return { guides, problems };
}

/** 빌드에서 쓰는 로더. 잘못된 가이드가 하나라도 있으면 빌드를 멈춘다. */
export function loadGuides(dir = guidesDir()): Guide[] {
  const { guides, problems } = checkGuides(dir);
  if (problems.length > 0) {
    const detail = problems.map((p) => `${p.file}: ${p.errors.join('; ')}`).join('\n');
    throw new Error(`가이드 파일 검증 실패\n${detail}`);
  }
  const rank = (guide: Guide) => guide.order ?? Number.MAX_SAFE_INTEGER;
  return guides.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      b.publishedOn.localeCompare(a.publishedOn) ||
      a.title.localeCompare(b.title),
  );
}

/** 글 전체에서 가장 오래된 확인일. 글의 "마지막 확인일"로 보여준다. */
export function oldestCheckedOn(guide: Guide): string {
  return guide.sources.map((s) => s.checkedOn).sort()[0];
}

export function isStale(checkedOn: string, today: Date = new Date()): boolean {
  const checked = Date.parse(`${checkedOn}T00:00:00Z`);
  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return (now - checked) / 86_400_000 > STALE_AFTER_DAYS;
}

// 바깥 링크는 새 탭으로 연다(createMarkdown).
// `- [ ]` 체크리스트는 누를 수 있는 체크박스로 만든다. 상태는 브라우저에만 저장한다(GuideChecklist).
const markdown = createMarkdown({
  checkbox({ checked }) {
    return `<input type="checkbox" class="guide-check"${checked ? ' checked' : ''}> `;
  },
  listitem(item) {
    const inner = this.parser.parse(item.tokens);
    if (!item.task)
      return `<li>${inner}</li>
`;
    return `<li class="guide-task"><label>${inner}</label></li>
`;
  },
});

/**
 * 본문 Markdown을 HTML로 바꾼다. `:::community`, `:::myth 제목`, `:::note` 상자는 aside로 감싼다.
 * 본문은 운영자가 저장소에 커밋한 파일이다. 사용자 입력이 아니다.
 */
export function renderGuideBody(body: string): string {
  const out: string[] = [];
  let buffer: string[] = [];
  let box: { type: GuideBox; title: string } | null = null;
  const flush = () => {
    const html = markdown.parse(buffer.join('\n'), { async: false });
    buffer = [];
    if (!box) {
      out.push(html);
      return;
    }
    const title = box.title ? ` · <strong>${box.title}</strong>` : '';
    out.push(
      `<aside class="guide-box guide-box-${box.type}"><p class="guide-box-label">${GUIDE_BOXES[box.type]}${title}</p>${html}</aside>`,
    );
  };
  for (const line of body.split('\n')) {
    const start = BOX_OPEN.exec(line);
    if (!box && start && start[1] in GUIDE_BOXES) {
      flush();
      box = { type: start[1] as GuideBox, title: start[2].trim() };
    } else if (box && BOX_CLOSE.test(line)) {
      flush();
      box = null;
    } else buffer.push(line);
  }
  flush();
  return out.join('\n');
}

/** 목록용 짧은 제목. 끝의 괄호 설명을 뺀다. 예: "첫 일자리 구하는 법 (이력서·시기)" → "첫 일자리 구하는 법" */
export function shortTitle(title: string): string {
  return title.replace(/\s*\([^()]*\)\s*$/, '') || title;
}
