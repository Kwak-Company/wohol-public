// 저장소 Markdown 콘텐츠(가이드 ADR-013, 주간 브리핑 ADR-017)가 함께 쓰는 해석·검증 함수.
// Next 빌드와 node 타입 제거 실행 스크립트가 함께 쓰므로 Next 전용 기능이나 경로 별칭(@/)을 쓰지 않는다.
import { Marked, type RendererObject } from 'marked';
import { parse as parseYaml } from 'yaml';

/** 공식 출처 한 건. 가이드 근거와 브리핑 원문 링크가 같은 모양을 쓴다(docs/sources/README.md). */
export type ContentSource = {
  title: string;
  url: string;
  pageUpdatedOn: string | null;
  checkedOn: string;
  /** 확인 방식 메모. 예: 사이트가 자동 접속을 막아 검색 결과로 내용 확인 */
  note: string | null;
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** 사이트 내부 경로인지. `/`로 시작하고 `//`(다른 도메인)나 `\`를 쓰지 않는다. */
export function isInternalPath(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\') &&
    !/\s/.test(value)
  );
}

export function asRecord(value: unknown): Record<string, unknown> {
  return (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
}

type FrontmatterResult =
  | { meta: Record<string, unknown>; body: string; error: null }
  | { meta: null; body: null; error: string };

/** `--- YAML ---` 파일 머리와 본문을 나눈다. */
export function parseFrontmatter(raw: string): FrontmatterResult {
  const match = FRONTMATTER_PATTERN.exec(raw);
  if (!match) return { meta: null, body: null, error: '파일 머리(--- ... ---)가 없다' };
  try {
    return { meta: asRecord(parseYaml(match[1])), body: match[2].trim(), error: null };
  } catch (error) {
    return { meta: null, body: null, error: `파일 머리 YAML 오류: ${String(error)}` };
  }
}

/**
 * 출처 목록을 검증한다. 오류는 `errors`에 더하고, 올바른 출처만 돌려준다.
 * 목록이 없거나 비어 있으면 `${label}(근거)가 최소 1개 있어야 한다` 오류를 더한다.
 */
export function parseSources(value: unknown, errors: string[], label = 'sources'): ContentSource[] {
  const sources: ContentSource[] = [];
  if (!Array.isArray(value) || value.length === 0) {
    errors.push(`${label}(근거)가 최소 1개 있어야 한다`);
    return sources;
  }
  value.forEach((item: unknown, index) => {
    const name = `${label}[${index}]`;
    const source = asRecord(item);
    const before = errors.length;
    if (!isText(source.title)) errors.push(`${name}.title이 없다`);
    if (!isHttpsUrl(source.url)) errors.push(`${name}.url은 https 주소다`);
    if (source.pageUpdatedOn !== null && !isDate(source.pageUpdatedOn)) {
      errors.push(`${name}.pageUpdatedOn은 YYYY-MM-DD 날짜 또는 null이다`);
    }
    if (!isDate(source.checkedOn)) errors.push(`${name}.checkedOn은 YYYY-MM-DD 날짜다`);
    if (errors.length === before) {
      sources.push({
        title: source.title as string,
        url: source.url as string,
        pageUpdatedOn: (source.pageUpdatedOn as string | null) ?? null,
        checkedOn: source.checkedOn as string,
        note: isText(source.note) ? source.note : null,
      });
    }
  });
  return sources;
}

export function formatDate(value: string): string {
  const [year, month, day] = value.split('-');
  return `${year}. ${Number(month)}. ${Number(day)}.`;
}

/** 바깥 링크를 새 탭으로 여는 Markdown 해석기. 추가 renderer를 덧붙일 수 있다. */
export function createMarkdown(renderer: RendererObject = {}): Marked {
  const markdown = new Marked({ gfm: true });
  markdown.use({
    renderer: {
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const external = /^https?:\/\//.test(href);
        const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a href="${href}"${title ? ` title="${title}"` : ''}${attrs}>${text}</a>`;
      },
      ...renderer,
    },
  });
  return markdown;
}
