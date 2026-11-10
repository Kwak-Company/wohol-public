'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

// 팝업이 화면 카드(.landing-site) 아래로 잘리면 위쪽으로 연다.
export function usePopup(popupHeight: number) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const openPopup = useCallback(() => {
    const root = rootRef.current;
    const site = root?.closest('.landing-site')?.getBoundingClientRect();
    if (root && site) setUp(root.getBoundingClientRect().bottom + popupHeight > site.bottom);
    setOpen(true);
  }, [popupHeight]);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const onBlur = (event: React.FocusEvent) => {
    if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
  };

  return { open, setOpen, up, rootRef, openPopup, onBlur };
}
