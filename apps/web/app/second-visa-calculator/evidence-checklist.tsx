'use client';
import { useEffect, useState } from 'react';
import { EVIDENCE_CHECKLIST } from '../../lib/second-visa/rules';

const STORAGE_KEY = 'wohol:calc-evidence';

/**
 * 신청할 때 챙길 증빙 체크리스트. 체크 상태는 이 브라우저에만 저장한다(꿀팁 가이드 체크리스트와 같은 방식).
 * 서버로 보내지 않고, 저장이 안 되는 환경(사생활 모드 등)에서는 체크만 된다.
 */
export default function EvidenceChecklist() {
  const [checked, setChecked] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      if (Array.isArray(saved)) {
        const known = new Set(EVIDENCE_CHECKLIST.map((item) => item.id));
        setChecked(
          new Set(saved.filter((id): id is string => typeof id === 'string' && known.has(id))),
        );
      }
    } catch {
      /* 저장값이 없거나 깨져도 빈 체크리스트로 둔다 */
    }
  }, []);

  const toggle = (id: string) => {
    setChecked((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        /* 저장 실패는 무시한다 */
      }
      return next;
    });
  };

  return (
    <ul className="calc-evidence">
      {EVIDENCE_CHECKLIST.map((item) => (
        <li key={item.id}>
          <label>
            <input
              type="checkbox"
              className="calc-evidence-check"
              checked={checked.has(item.id)}
              onChange={() => toggle(item.id)}
            />
            <span>{item.label}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
