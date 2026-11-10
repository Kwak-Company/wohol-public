'use client';
import { useId, useState } from 'react';
import { CopyButton } from './walk-nav';

/** 010-1234-5678 같은 한국 휴대폰 번호를 +821012345678 형식으로 바꾼다. */
export function toInternationalKr(input: string): string | null {
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('82')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = digits.slice(1);
  // 휴대폰: 10 + 7~8자리(010·011·016·017·018·019)
  if (!/^1[016789]\d{7,8}$/.test(digits)) return null;
  return `+82${digits}`;
}

/**
 * 브라우저 안에서만 바꾸는 변환기. 입력한 번호는 저장하거나 서버로 보내지 않는다.
 */
export default function PhoneConverter() {
  const [value, setValue] = useState('');
  const id = useId();
  const result = value.trim() ? toInternationalKr(value) : null;

  return (
    <span className="walk-phone">
      <label htmlFor={id} className="walk-phone-label">
        내 번호로 바꿔 보기
      </label>
      <span className="walk-phone-row">
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          placeholder="010-1234-5678"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="walk-phone-input"
        />
        <span className="walk-phone-arrow" aria-hidden="true">
          →
        </span>
        <output htmlFor={id} className={`walk-phone-out${result ? ' ready' : ''}`}>
          {result ?? (value.trim() ? '휴대폰 번호를 확인해 주세요' : '+82…')}
        </output>
        {result ? <CopyButton value={result} /> : null}
      </span>
      <span className="walk-phone-hint">
        번호는 이 화면에서만 바뀌고 저장되거나 전송되지 않아요.
      </span>
    </span>
  );
}
