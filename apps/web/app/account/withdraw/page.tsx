'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { API_URLS, type ErrorResponse, type SuccessResponse } from '@whol/contracts';
import SiteShell from '../../site-shell';
import '../../form-page.css';

const LOGIN_URL = `${API_URLS.auth.kakaoStart}?returnTo=/account/withdraw`;

export default function WithdrawAccount() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'deleting'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch(API_URLS.users.me, { credentials: 'include' })
      .then((response) => {
        if (!response.ok) {
          location.href = LOGIN_URL;
          return;
        }
        if (active) setStatus('ready');
      })
      .catch(() => {
        location.href = LOGIN_URL;
      });
    return () => {
      active = false;
    };
  }, []);

  async function deleteAccount() {
    setStatus('deleting');
    setError('');
    try {
      const csrf = await fetch(API_URLS.auth.csrf, { credentials: 'include' });
      if (!csrf.ok) {
        location.href = LOGIN_URL;
        return;
      }
      const csrfBody = (await csrf.json()) as SuccessResponse<{ token: string }>;
      const response = await fetch(API_URLS.users.me, {
        method: 'DELETE',
        headers: { 'x-csrf-token': csrfBody.data.token },
        credentials: 'include',
      });
      if (!response.ok) {
        const result = (await response.json()) as ErrorResponse;
        setError(result.error?.message || '탈퇴 처리에 실패했습니다.');
        setStatus('ready');
        return;
      }
      location.href = '/';
    } catch {
      setError('탈퇴 처리 중 오류가 발생했습니다.');
      setStatus('ready');
    }
  }

  return (
    <SiteShell>
      <header className="form-hero">
        <span className="eyebrow">워홀닷컴 계정</span>
        <h1>회원 탈퇴</h1>
      </header>
      <main className="doc-main">
        <div className="doc-card">
          {status === 'loading' ? (
            <p>확인 중...</p>
          ) : (
            <section>
              <h2>탈퇴하기 전에 확인해 주세요</h2>
              <p>
                탈퇴하면 로그인과 서비스 이용이 즉시 중단됩니다. 등록하신 비자 사례와 프로필 정보는
                통계 정확성을 위해 계속 보관되며, 완전한 삭제(파기)를 원하시면{' '}
                <Link href="/privacy">개인정보처리방침</Link>의 문의처로 별도 요청해 주세요.
              </p>
              <div className="account-withdraw-actions">
                <button
                  className="choice-btn account-danger-btn"
                  type="button"
                  disabled={status === 'deleting'}
                  onClick={deleteAccount}
                >
                  {status === 'deleting' ? '탈퇴 처리 중...' : '회원 탈퇴하기'}
                </button>
                <Link className="choice-btn" href="/account">
                  취소
                </Link>
              </div>
              {error && (
                <p className="form-message" role="alert">
                  {error}
                </p>
              )}
            </section>
          )}
        </div>
      </main>
    </SiteShell>
  );
}
