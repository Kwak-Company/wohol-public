'use client';
import { useId } from 'react';
import {
  INDUSTRIES,
  PAY_METHODS,
  industryById,
  type IndustryId,
  type PayMethod,
} from '../../lib/second-visa/rules';
import type { PeriodDraft } from '../../lib/second-visa/storage';
import DatePicker from '../ui/date-picker';
import Select, { type SelectOption } from '../ui/select';

const INDUSTRY_OPTIONS: SelectOption<IndustryId>[] = [...INDUSTRIES]
  .sort((a, b) => a.order - b.order)
  .map((industry) => ({ value: industry.id, label: industry.label }));

const PAY_OPTIONS: SelectOption<PayMethod>[] = (Object.keys(PAY_METHODS) as PayMethod[]).map(
  (id) => ({
    value: id,
    label: PAY_METHODS[id].label,
  }),
);

const DAYS_PER_WEEK_OPTIONS: SelectOption<string>[] = [1, 2, 3, 4, 5, 6, 7].map((days) => ({
  value: String(days),
  label: `주 ${days}일`,
}));

/** 숫자만 남겨 정수로 바꾼다. 비우면 null */
function toCount(text: string): number | null {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits === '' ? null : Number(digits);
}

type PeriodCardProps = {
  index: number;
  period: PeriodDraft;
  /** 빈 칸 안내를 보여줄지(결과 보기를 누른 뒤) */
  showMissing: boolean;
  missing: string[];
  inputErrors: string[];
  canRemove: boolean;
  onChange: (patch: Partial<PeriodDraft>) => void;
  onRemove: () => void;
};

export default function PeriodCard({
  index,
  period,
  showMissing,
  missing,
  inputErrors,
  canRemove,
  onChange,
  onRemove,
}: PeriodCardProps) {
  const id = useId();
  const industry = industryById(period.industry);
  const postcodeInvalid = showMissing && (period.postcode === '' || period.postcode.length !== 4);
  const problems = [
    ...(showMissing && missing.length > 0 ? [`${missing.join(', ')}을(를) 넣어주세요.`] : []),
    ...inputErrors,
  ];

  return (
    <fieldset
      className="calc-period"
      aria-describedby={problems.length > 0 ? `${id}-problems` : undefined}
    >
      <legend className="calc-period-head">
        <span>근무 기간 {index + 1}</span>
      </legend>
      {canRemove && (
        <button type="button" className="calc-period-remove" onClick={onRemove}>
          이 기간 삭제
        </button>
      )}

      <div className="calc-row">
        <div className="ui-field">
          <label className="ui-label" htmlFor={`${id}-postcode`}>
            근무지 우편번호
          </label>
          <input
            id={`${id}-postcode`}
            className="field-input"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            placeholder="예: 4670"
            value={period.postcode}
            aria-invalid={postcodeInvalid || undefined}
            aria-describedby={`${id}-postcode-hint`}
            onChange={(event) =>
              onChange({ postcode: event.target.value.replace(/\D/g, '').slice(0, 4) })
            }
          />
          <p className="field-hint" id={`${id}-postcode-hint`}>
            페이슬립이나 고용주 주소에 적혀 있어요
          </p>
        </div>
        <div>
          <Select
            label="업종"
            options={INDUSTRY_OPTIONS}
            value={period.industry}
            onChange={(value) => onChange({ industry: value })}
          />
          {industry.hint && <p className="field-hint">{industry.hint}</p>}
        </div>
      </div>

      <div className="calc-row">
        <DatePicker
          label="시작일"
          value={period.startDate ?? ''}
          onChange={(value) => onChange({ startDate: value })}
        />
        <DatePicker
          label="종료일"
          value={period.endDate ?? ''}
          onChange={(value) => onChange({ endDate: value })}
        />
      </div>

      <div className="ui-field">
        <span className="ui-label" id={`${id}-mode-label`}>
          일한 날 수
        </span>
        <div
          className="choice-row calc-choice"
          role="radiogroup"
          aria-labelledby={`${id}-mode-label`}
        >
          {(
            [
              ['fullTime', '기간 내내 풀타임으로 일했어요'],
              ['manual', '일한 날 수를 직접 넣을게요'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={period.daysMode === mode}
              className={`choice-btn${period.daysMode === mode ? ' active' : ''}`}
              onClick={() => onChange({ daysMode: mode })}
            >
              {label}
            </button>
          ))}
        </div>
        {period.daysMode === 'fullTime' ? (
          <div className="ui-field">
            <label className="ui-label" htmlFor={`${id}-unpaid`}>
              무급으로 쉰 날 수
            </label>
            <input
              id={`${id}-unpaid`}
              className="field-input calc-count"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={period.unpaidDaysOff ?? ''}
              aria-describedby={`${id}-unpaid-hint`}
              onChange={(event) => onChange({ unpaidDaysOff: toCount(event.target.value) })}
            />
            <p className="field-hint" id={`${id}-unpaid-hint`}>
              날씨 등으로 무급으로 쉰 근무일만 넣어요. 없으면 0이에요. 일한 날 수는 계산기가 구해요.
            </p>
          </div>
        ) : (
          <div className="ui-field">
            <label className="ui-label" htmlFor={`${id}-worked`}>
              이 기간에 실제로 일한 날 수
            </label>
            <input
              id={`${id}-worked`}
              className="field-input calc-count"
              inputMode="numeric"
              autoComplete="off"
              placeholder="예: 40"
              value={period.daysWorked ?? ''}
              aria-invalid={(showMissing && period.daysWorked === null) || undefined}
              aria-describedby={`${id}-worked-hint`}
              onChange={(event) => onChange({ daysWorked: toCount(event.target.value) })}
            />
            <p className="field-hint" id={`${id}-worked-hint`}>
              페이슬립을 보고 세어 보세요. 유급 공휴일·병가는 넣고, 무급으로 쉰 날은 빼요. 하루에
              여러 곳에서 일해도 1일이에요. 주마다 근무일이 달랐다면 이쪽을 쓰세요.
            </p>
          </div>
        )}
      </div>

      <div className="calc-row">
        <div>
          <Select
            label="그 일의 풀타임 주 근무일 수"
            options={DAYS_PER_WEEK_OPTIONS}
            value={String(period.fullTimeDaysPerWeek)}
            onChange={(value) => onChange({ fullTimeDaysPerWeek: Number(value) })}
          />
          <p className="field-hint">고용주와 정한 근무 조건을 확인하세요. 모르면 5일</p>
        </div>
        <Select
          label="급여 받은 방식"
          options={PAY_OPTIONS}
          value={period.payMethod}
          onChange={(value) => onChange({ payMethod: value })}
        />
      </div>

      {problems.length > 0 && (
        <ul className="calc-problems" id={`${id}-problems`}>
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
