import { sendGAEvent } from '@next/third-parties/google';

/**
 * GA4 맞춤 이벤트(ADR-010). 측정 ID가 없으면(로컬 기본값) 보내지 않는다.
 * 클라이언트 컴포넌트에서만 부른다. 입력값(우편번호, 날짜, 일수 등)과 개인정보는 매개변수로 넣지 않는다.
 */
export function trackEvent(name: string, params: Record<string, string> = {}): void {
  if (typeof window === 'undefined' || !process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID) return;
  sendGAEvent('event', name, params);
}

/** 세컨 비자 근무일 계산기 이벤트(PRD-second-visa-calculator F8) */
export const CALCULATOR_EVENTS = {
  view: 'second_visa_calc_view',
  inputStart: 'second_visa_calc_input_start',
  resultView: 'second_visa_calc_result_view',
  nextAction: 'second_visa_calc_next_action',
} as const;

export type CalculatorNextAction = 'guide' | 'status' | 'register' | 'login';

/** 호주 뉴스(주간 브리핑) 이벤트(PRD-weekly-briefing B6). */
export const BRIEFING_EVENTS = {
  /** 회 화면이 보일 때 한 번. {week} */
  view: 'briefing_view',
  /** 기사 화면이 보일 때 한 번. {week, slug, tier} */
  articleView: 'briefing_article_view',
  /** 원문 링크를 눌렀을 때. {week, tier} */
  sourceClick: 'briefing_source_click',
  /** 사이트 내 관련 화면 링크를 눌렀을 때. {week, target: href} */
  relatedClick: 'briefing_related_click',
  /** 홈 맨 위 띠를 눌렀을 때. {week, position: 1부터 센 소식 순서 또는 all, tier} */
  homeCardClick: 'briefing_home_card_click',
} as const;
