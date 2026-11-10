'use client';
import { useId, useState } from 'react';
import { usePopup } from './use-popup';
import './ui.css';

export type SelectOption<T extends string> = { value: T; label: string };

type SelectProps<T extends string> = {
  label: string;
  options: SelectOption<T>[];
  name?: string;
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
};

export default function Select<T extends string>({
  label,
  options,
  name,
  value,
  defaultValue,
  onChange,
}: SelectProps<T>) {
  const id = useId();
  const [inner, setInner] = useState<T>(defaultValue ?? options[0].value);
  const current = value ?? inner;
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === current),
  );
  const [active, setActive] = useState(selectedIndex);
  const { open, setOpen, up, rootRef, openPopup, onBlur } = usePopup(options.length * 46 + 24);

  function choose(index: number) {
    const next = options[index].value;
    setInner(next);
    onChange?.(next);
    setOpen(false);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!open) return;
    const last = options.length - 1;
    switch (event.key) {
      case 'ArrowDown':
        setActive((index) => Math.min(index + 1, last));
        break;
      case 'ArrowUp':
        setActive((index) => Math.max(index - 1, 0));
        break;
      case 'Home':
        setActive(0);
        break;
      case 'End':
        setActive(last);
        break;
      case 'Enter':
      case ' ':
        choose(active);
        break;
      case 'Escape':
        setOpen(false);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  return (
    <div className="ui-field">
      <span className="ui-label" id={`${id}-label`}>
        {label}
      </span>
      <div className="ui-control" ref={rootRef} onBlur={onBlur}>
        <button
          type="button"
          className="ui-trigger"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-labelledby={`${id}-label`}
          aria-activedescendant={open ? `${id}-option-${active}` : undefined}
          onClick={() => {
            if (open) setOpen(false);
            else {
              setActive(selectedIndex);
              openPopup();
            }
          }}
          onKeyDown={onKeyDown}
          onKeyUp={(event) => {
            if (event.key === ' ') event.preventDefault();
          }}
        >
          <span>{options[selectedIndex].label}</span>
          <svg className="ui-chevron" viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M5 8l5 5 5-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {open && (
          <ul
            className={`ui-popup ui-options${up ? ' up' : ''}`}
            id={`${id}-list`}
            role="listbox"
            aria-labelledby={`${id}-label`}
            onMouseDown={(event) => event.preventDefault()}
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={option.value === current}
                className={`ui-option${index === active ? ' active' : ''}`}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(index)}
              >
                {option.label}
                {option.value === current && (
                  <svg className="ui-check" viewBox="0 0 20 20" aria-hidden="true">
                    <path
                      d="M4.5 10.5l3.5 3.5 7.5-8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </li>
            ))}
          </ul>
        )}
        {name && <input type="hidden" name={name} value={current} />}
      </div>
    </div>
  );
}
