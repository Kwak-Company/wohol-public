'use client';
import { useCallback, useEffect, useState } from 'react';

type NavStep = { id: string; title: string; part: string };

/** 위에 붙는 단계 이동 막대. 어느 단계로든 바로 이동한다. 진행 기록은 남기지 않는다. */
export default function WalkNav({ steps }: { steps: NavStep[] }) {
  const [current, setCurrent] = useState(steps[0]?.id ?? '');
  const index = Math.max(
    0,
    steps.findIndex((step) => step.id === current),
  );

  useEffect(() => {
    const sections = steps
      .map((step) => document.getElementById(`step-${step.id}`))
      .filter((element): element is HTMLElement => element !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setCurrent((visible.target as HTMLElement).dataset.step ?? '');
      },
      { rootMargin: '-120px 0px -55% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [steps]);

  // 현재 단계 칩이 막대 안에서 보이도록 가로로 굴린다(페이지는 움직이지 않는다).
  useEffect(() => {
    const chip = document.querySelector<HTMLElement>(`.walk-nav-step[data-id="${current}"]`);
    const rail = chip?.closest<HTMLElement>('.walk-nav-steps');
    if (!chip || !rail) return;
    const left = chip.offsetLeft - rail.clientWidth / 2 + chip.clientWidth / 2;
    rail.scrollTo({ left, behavior: 'smooth' });
  }, [current]);

  // 화면 재현의 칸과 오른쪽 설명을 같은 번호끼리 함께 강조한다.
  useEffect(() => {
    let active: string | null = null;
    const set = (key: string | null) => {
      if (key === active) return;
      if (active) {
        document
          .querySelectorAll(`[data-walk-n="${active}"]`)
          .forEach((element) => element.classList.remove('is-linked'));
      }
      active = key;
      if (key) {
        document
          .querySelectorAll(`[data-walk-n="${key}"]`)
          .forEach((element) => element.classList.add('is-linked'));
      }
    };
    const onOver = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-walk-n]');
      set(target?.dataset.walkN ?? null);
    };
    document.addEventListener('mouseover', onOver);
    return () => document.removeEventListener('mouseover', onOver);
  }, []);

  const go = useCallback(
    (target: number) => {
      const step = steps[Math.min(steps.length - 1, Math.max(0, target))];
      if (!step) return;
      setCurrent(step.id);
      document
        .getElementById(`step-${step.id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', `#step-${step.id}`);
    },
    [steps],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowRight') go(index + 1);
      if (event.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index]);

  const openSmall = () => {
    const url = `${window.location.pathname}#step-${current}`;
    window.open(url, 'wohol-walk', 'popup,width=440,height=900');
  };

  const currentStep = steps[index];

  return (
    <nav className="walk-nav" aria-label="단계 이동">
      <div className="walk-nav-inner">
        <button
          type="button"
          className="walk-nav-arrow"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label="이전 단계"
        >
          ‹
        </button>
        <span className="walk-nav-count" aria-live="polite">
          <strong>{index + 1}</strong> / {steps.length}
          <span className="walk-nav-count-part">{currentStep?.part}</span>
        </span>
        <ol className="walk-nav-steps">
          {steps.map((step, stepIndex) => {
            const newPart = stepIndex === 0 || steps[stepIndex - 1]?.part !== step.part;
            return (
              <li key={step.id} className={newPart && stepIndex > 0 ? 'walk-nav-split' : undefined}>
                <a
                  href={`#step-${step.id}`}
                  data-id={step.id}
                  className={`walk-nav-step${step.id === current ? ' active' : ''}`}
                  aria-current={step.id === current ? 'step' : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    go(stepIndex);
                  }}
                >
                  <span className="walk-nav-step-n">{stepIndex + 1}</span>
                  {step.title}
                </a>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          className="walk-nav-arrow"
          onClick={() => go(index + 1)}
          disabled={index === steps.length - 1}
          aria-label="다음 단계"
        >
          ›
        </button>
        <button type="button" className="walk-nav-small" onClick={openSmall}>
          작은 창으로 열기
        </button>
      </div>
    </nav>
  );
}

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="walk-copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* 복사 실패 시 그대로 둔다 */
        }
      }}
    >
      {copied ? '복사됨' : `${value} 복사`}
    </button>
  );
}
