import { API_URLS, type ErrorResponse, type SuccessResponse } from '@whol/contracts';

/** 로그인 회원 쓰기 요청에 붙일 CSRF 토큰. 세션이 없으면 null. */
export async function csrfToken(): Promise<string | null> {
  const response = await fetch(API_URLS.auth.csrf, { credentials: 'include' });
  if (!response.ok) return null;
  const body = (await response.json()) as SuccessResponse<{ token: string }>;
  return body.data.token;
}

export async function apiData<T>(response: Response): Promise<T> {
  const body = (await response.json()) as SuccessResponse<T> | ErrorResponse;
  if (!body.success) throw new Error(body.error.message);
  return body.data;
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat('ko-KR').format(value);
}
