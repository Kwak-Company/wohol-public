'use client';
import { useEffect } from 'react';

/**
 * 본문 체크리스트(`- [ ]`)의 체크 상태를 이 브라우저에만 저장하고 다시 불러온다.
 * 서버로 보내지 않는다. 저장이 안 되는 환경(사생활 모드 등)에서는 체크만 된다.
 */
export default function GuideChecklist({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `wohol:guide-checks:${slug}`;
    const boxes = Array.from(
      document.querySelectorAll<HTMLInputElement>('.guide-body input.guide-check'),
    );
    if (boxes.length === 0) return;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      if (Array.isArray(saved)) {
        boxes.forEach((box, index) => {
          box.checked = saved.includes(index);
        });
      }
    } catch {
      /* 저장값이 없거나 깨져도 빈 체크리스트로 둔다 */
    }
    const save = () => {
      const checked = boxes.flatMap((box, index) => (box.checked ? [index] : []));
      try {
        localStorage.setItem(key, JSON.stringify(checked));
      } catch {
        /* 저장 실패는 무시한다 */
      }
    };
    boxes.forEach((box) => box.addEventListener('change', save));
    return () => boxes.forEach((box) => box.removeEventListener('change', save));
  }, [slug]);
  return null;
}
