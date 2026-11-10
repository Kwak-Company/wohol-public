import { API_URLS, type SuccessResponse } from '@whol/contracts';

/** 로그아웃 요청을 보내고 결과와 상관없이 홈으로 이동한다. */
export async function logout() {
  try {
    const csrf = await fetch(API_URLS.auth.csrf, { credentials: 'include' });
    if (!csrf.ok) return;
    const csrfBody = (await csrf.json()) as SuccessResponse<{ token: string }>;
    await fetch(API_URLS.auth.logout, {
      method: 'POST',
      headers: { 'x-csrf-token': csrfBody.data.token },
      credentials: 'include',
    });
  } finally {
    location.href = '/';
  }
}
