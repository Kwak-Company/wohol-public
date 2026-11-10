import type { SourceId } from '../../lib/second-visa/rules';
import { formatShortDate, SOURCE_SHORT_NAMES, sourceById } from './format';

/** 판정·요약 옆에 다는 공식 근거 링크와 확인일(PRD F4 "판정별 근거"). 서버·클라이언트 모두에서 쓴다. */
export default function SourceLinks({ ids }: { ids: SourceId[] }) {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return null;
  return (
    <span className="calc-source-links">
      <span className="calc-source-label">근거</span>
      {unique.map((id) => {
        const source = sourceById(id);
        return (
          <span key={id} className="calc-source-link">
            <a href={source.url} target="_blank" rel="noopener noreferrer">
              {SOURCE_SHORT_NAMES[id]}
            </a>{' '}
            <span className="calc-source-date">확인 {formatShortDate(source.checkedOn)}</span>
          </span>
        );
      })}
    </span>
  );
}
