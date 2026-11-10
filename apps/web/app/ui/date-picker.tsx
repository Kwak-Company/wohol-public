'use client';
import { useEffect, useId, useRef, useState } from 'react';
import {
  addDays,
  addMonths,
  daysInMonth,
  formatIso,
  formatKorean,
  parseDate,
  todaySeoul,
  weekday,
} from './date-utils';
import { usePopup } from './use-popup';
import './ui.css';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

type DatePickerProps = {
  label: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  max?: string;
  placeholder?: string;
  onChange?: (value: string) => void;
};

export default function DatePicker({
  label,
  name,
  value,
  defaultValue = '',
  max,
  placeholder = '날짜를 선택해 주세요',
  onChange,
}: DatePickerProps) {
  const id = useId();
  const today = todaySeoul();
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const clamp = (iso: string) => (max && iso > max ? max : iso);
  const isAfterMax = (iso: string) => Boolean(max) && iso > (max as string);
  const [focus, setFocus] = useState(clamp(current || today));
  const { open, setOpen, up, rootRef, openPopup, onBlur } = usePopup(400);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    if (!open || !moveFocus.current) return;
    moveFocus.current = false;
    popupRef.current?.querySelector<HTMLButtonElement>('.cal-day[tabindex="0"]')?.focus();
  }, [open, focus]);

  function choose(iso: string) {
    setInner(iso);
    onChange?.(iso);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (!(event.target as HTMLElement).classList.contains('cal-day')) return;
    const moves: Record<string, string> = {
      ArrowLeft: addDays(focus, -1),
      ArrowRight: addDays(focus, 1),
      ArrowUp: addDays(focus, -7),
      ArrowDown: addDays(focus, 7),
      PageUp: addMonths(focus, -1),
      PageDown: addMonths(focus, 1),
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    moveFocus.current = true;
    setFocus(clamp(moves[event.key]));
  }

  const { year, month } = parseDate(focus);
  const cells: (number | null)[] = [
    ...Array<null>(weekday(year, month, 1)).fill(null),
    ...Array.from({ length: daysInMonth(year, month) }, (_, index) => index + 1),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, row) =>
    cells.slice(row * 7, row * 7 + 7),
  );
  const nextDisabled = isAfterMax(addMonths(formatIso(year, month, 1), 1));

  return (
    <div className="ui-field">
      <span className="ui-label" id={`${id}-label`}>
        {label}
      </span>
      <div className="ui-control" ref={rootRef} onBlur={onBlur}>
        <button
          type="button"
          className="ui-trigger"
          ref={triggerRef}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={`${id}-calendar`}
          aria-labelledby={`${id}-label`}
          onClick={() => {
            if (open) {
              setOpen(false);
              return;
            }
            setFocus(clamp(current || today));
            moveFocus.current = true;
            openPopup();
          }}
        >
          {current ? (
            <span>{formatKorean(current)}</span>
          ) : (
            <span className="ui-placeholder">{placeholder}</span>
          )}
          <svg className="ui-icon" viewBox="0 0 20 20" aria-hidden="true">
            <rect
              x="3"
              y="4.5"
              width="14"
              height="12.5"
              rx="3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M3 8.5h14M7 2.8v3M13 2.8v3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
        {open && (
          <div
            className={`ui-popup ui-calendar${up ? ' up' : ''}`}
            id={`${id}-calendar`}
            role="dialog"
            aria-label={`${label} 선택`}
            tabIndex={-1}
            ref={popupRef}
            onKeyDown={onKeyDown}
          >
            <div className="cal-head">
              <button
                type="button"
                className="cal-nav"
                aria-label="이전 달"
                onClick={() => setFocus(clamp(addMonths(focus, -1)))}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path
                    d="M12 5l-5 5 5 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <strong className="cal-title" aria-live="polite">
                {year}년 {month}월
              </strong>
              <button
                type="button"
                className="cal-nav"
                aria-label="다음 달"
                disabled={nextDisabled}
                onClick={() => setFocus(clamp(addMonths(focus, 1)))}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path
                    d="M8 5l5 5-5 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
            <table className="cal-table">
              <thead>
                <tr>
                  {WEEKDAYS.map((weekdayName) => (
                    <th key={weekdayName} scope="col">
                      {weekdayName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeks.map((week, row) => (
                  <tr key={row}>
                    {week.map((day, column) => {
                      if (!day) return <td key={column} />;
                      const iso = formatIso(year, month, day);
                      const classes = ['cal-day'];
                      if (iso === current) classes.push('selected');
                      if (iso === today) classes.push('today');
                      return (
                        <td key={column}>
                          <button
                            type="button"
                            className={classes.join(' ')}
                            tabIndex={iso === focus ? 0 : -1}
                            disabled={isAfterMax(iso)}
                            aria-label={formatKorean(iso)}
                            aria-pressed={iso === current}
                            aria-current={iso === today ? 'date' : undefined}
                            onClick={() => choose(iso)}
                          >
                            {day}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="cal-foot">
              <button
                type="button"
                className="cal-today"
                disabled={isAfterMax(today)}
                onClick={() => choose(today)}
              >
                오늘
              </button>
            </div>
          </div>
        )}
        {name && <input type="hidden" name={name} value={current} />}
      </div>
    </div>
  );
}
