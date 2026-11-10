'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { WalkOption } from '../../../lib/walkthrough-417';

/**
 * 화면 재현 속 "목록에서 질문 고르기" 칸. 누르면 실제 화면의 선택지를 영어 그대로, 아래에 한국어 뜻을 붙여 보여준다.
 * 고르는 기능이 아니라 뜻을 보여주는 안내라서 값은 저장하지 않는다.
 */
export default function QuestionPicker({
  placeholder,
  options,
}: {
  placeholder: string;
  options: WalkOption[];
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <span className="walk-picker" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="walk-input walk-select"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        {placeholder}
      </button>
      {open ? (
        <span
          className="walk-picker-pop"
          id={listId}
          role="region"
          aria-label="질문 목록과 한국어 뜻"
        >
          {options.length > 0 ? (
            <ul>
              {options.map((option) => (
                <li key={option.en}>
                  <span className="walk-picker-en">{option.en}</span>
                  <span className="walk-picker-ko">{option.ko}</span>
                </li>
              ))}
            </ul>
          ) : (
            <span className="walk-picker-empty">
              실제 화면의 질문 목록을 확인한 뒤 영어 질문과 한국어 뜻을 여기에 채워요.
            </span>
          )}
        </span>
      ) : null}
    </span>
  );
}
