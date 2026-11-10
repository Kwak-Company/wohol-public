import './gender.css';

export type GenderCountsData = { male: number; female: number; unknown: number };

export const GENDER_LABEL = { male: '남', female: '여', unknown: '미상' } as const;

export default function GenderCounts({
  counts,
  className = '',
}: {
  counts: GenderCountsData;
  className?: string;
}) {
  return (
    <span className={`gender-counts ${className}`} aria-label="성별 구분">
      {(['male', 'female', 'unknown'] as const).map((key) => (
        <span key={key} className={`gender-chip ${key}${counts[key] === 0 ? ' zero' : ''}`}>
          {GENDER_LABEL[key]} {counts[key]}
        </span>
      ))}
    </span>
  );
}
