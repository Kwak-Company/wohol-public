'use client';
import { useEffect, useState } from 'react';
import { API_URLS, type ErrorResponse, type SuccessResponse } from '@whol/contracts';
import SiteShell from '../site-shell';
import '../form-page.css';

const FEEDBACK_URL = `${API_URLS.auth.kakaoStart}?returnTo=/feedback`;

export default function Feedback() {
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'checking' | 'idle' | 'sending' | 'sent'>('checking');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch(API_URLS.users.me, { credentials: 'include' });
        if (!active) return;
        if (!response.ok) {
          location.href = FEEDBACK_URL;
          return;
        }
        setStatus('idle');
      } catch {
        location.href = FEEDBACK_URL;
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) {
      setError('내용을 입력해 주세요.');
      return;
    }
    setStatus('sending');
    setError('');
    try {
      const csrf = await fetch(API_URLS.auth.csrf, { credentials: 'include' });
      if (!csrf.ok) {
        location.href = FEEDBACK_URL;
        return;
      }
      const csrfBody = (await csrf.json()) as SuccessResponse<{ token: string }>;
      const { token } = csrfBody.data;
      const response = await fetch(API_URLS.feedback.root, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': token },
        credentials: 'include',
        body: JSON.stringify({ message: message.trim() }),
      });
      if (!response.ok) {
        const result = (await response.json()) as ErrorResponse;
        setError(result.error?.message || '전송 실패');
        setStatus('idle');
        return;
      }
      setMessage('');
      setStatus('sent');
    } catch {
      setError('전송 중 오류가 발생했습니다.');
      setStatus('idle');
    }
  }

  return (
    <SiteShell>
      <header className="form-hero">
        <span className="eyebrow">워홀닷컴</span>
        <h1>피드백 보내기</h1>
      </header>
      <main className="form-main">
        <aside className="form-aside">
          <h2>어떤 의견이든 환영해요</h2>
          <p>불편한 점, 바라는 기능, 발견한 오류를 자유롭게 남겨 주세요.</p>
        </aside>
        <div className="form-card">
          {status === 'checking' ? (
            <p>확인 중...</p>
          ) : status === 'sent' ? (
            <p>소중한 의견 감사합니다. 잘 전달됐어요.</p>
          ) : (
            <form className="case-form" onSubmit={submit}>
              <label htmlFor="feedback-message">피드백 내용</label>
              <textarea
                id="feedback-message"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'feedback-error' : undefined}
                className="field-textarea"
                placeholder="이용하시면서 느낀 점을 적어 주세요."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={2000}
              />
              <button className="submit" type="submit" disabled={status === 'sending'}>
                보내기
              </button>
            </form>
          )}
          <p id="feedback-error" className="form-message" role="alert">
            {error}
          </p>
        </div>
      </main>
    </SiteShell>
  );
}
