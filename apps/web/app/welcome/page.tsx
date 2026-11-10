'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { API_URLS, type ErrorResponse, type SuccessResponse } from '@whol/contracts';
import SiteShell from '../site-shell';
import '../form-page.css';

type Profile = {
  id: string;
  gender: string | null;
  livesInAustralia: boolean | null;
  nickname: string | null;
};

type Step = 'gender' | 'nickname' | 'residence';
type Availability = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

const NICKNAME_PATTERN = /^[a-zA-Z0-9가-힣_]{2,20}$/;

async function csrfToken(): Promise<string | null> {
  const csrf = await fetch(API_URLS.auth.csrf, { credentials: 'include' });
  if (!csrf.ok) return null;
  const body = (await csrf.json()) as SuccessResponse<{ token: string }>;
  return body.data.token;
}

export default function Welcome() {
  const [status, setStatus] = useState<'loading' | 'ask' | 'saving'>('loading');
  const [step, setStep] = useState<Step>('gender');
  const [needsNickname, setNeedsNickname] = useState(false);
  const [needsResidence, setNeedsResidence] = useState(false);
  const [nickname, setNickname] = useState('');
  const [availability, setAvailability] = useState<Availability>('idle');
  const [message, setMessage] = useState('');
  const checkRef = useRef(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch(API_URLS.users.me, { credentials: 'include' });
        if (!response.ok) {
          location.href = '/';
          return;
        }
        const result = (await response.json()) as SuccessResponse<Profile>;
        if (!active) return;
        const genderPending = result.data.gender === null;
        const nicknamePending = result.data.nickname === null;
        const residencePending = result.data.livesInAustralia === null;
        if (genderPending) setStep('gender');
        else if (nicknamePending) setStep('nickname');
        else if (residencePending) setStep('residence');
        else {
          location.href = '/';
          return;
        }
        setNeedsNickname(nicknamePending);
        setNeedsResidence(residencePending);
        setStatus('ask');
      } catch {
        location.href = '/';
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!NICKNAME_PATTERN.test(nickname)) {
      setAvailability(nickname.length === 0 ? 'idle' : 'invalid');
      return;
    }
    const id = ++checkRef.current;
    setAvailability('checking');
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `${API_URLS.users.nicknameAvailability}?nickname=${encodeURIComponent(nickname)}`,
          { credentials: 'include' },
        );
        if (checkRef.current !== id) return;
        if (!response.ok) {
          setAvailability('invalid');
          return;
        }
        const result = (await response.json()) as SuccessResponse<{ available: boolean }>;
        setAvailability(result.data.available ? 'available' : 'taken');
      } catch {
        if (checkRef.current === id) setAvailability('invalid');
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [nickname]);

  function afterGenderDone() {
    if (needsNickname) {
      setStep('nickname');
      setStatus('ask');
    } else if (needsResidence) {
      setStep('residence');
      setStatus('ask');
    } else {
      location.href = '/';
    }
  }

  async function chooseGender(gender: 'male' | 'female') {
    setStatus('saving');
    setMessage('');
    try {
      const token = await csrfToken();
      if (!token) {
        location.href = '/';
        return;
      }
      const response = await fetch(API_URLS.users.me, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-csrf-token': token },
        credentials: 'include',
        body: JSON.stringify({ gender }),
      });
      if (!response.ok) {
        const result = (await response.json()) as ErrorResponse;
        setMessage(result.error?.message || '저장 실패');
        setStatus('ask');
        return;
      }
      afterGenderDone();
    } catch {
      setMessage('저장 중 오류가 발생했습니다.');
      setStatus('ask');
    }
  }

  function afterNicknameDone() {
    if (needsResidence) {
      setStep('residence');
      setStatus('ask');
    } else {
      location.href = '/';
    }
  }

  async function submitNickname() {
    if (availability !== 'available') return;
    setStatus('saving');
    try {
      const token = await csrfToken();
      if (!token) {
        location.href = '/';
        return;
      }
      const response = await fetch(API_URLS.users.me, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-csrf-token': token },
        credentials: 'include',
        body: JSON.stringify({ nickname }),
      });
      if (!response.ok) {
        if (response.status === 409) {
          setAvailability('taken');
          setStatus('ask');
          return;
        }
        const result = (await response.json()) as ErrorResponse;
        setMessage(result.error?.message || '저장 실패');
        setStatus('ask');
        return;
      }
      afterNicknameDone();
    } catch {
      setMessage('저장 중 오류가 발생했습니다.');
      setStatus('ask');
    }
  }

  async function chooseResidence(livesInAustralia: boolean) {
    setStatus('saving');
    try {
      const token = await csrfToken();
      if (!token) {
        location.href = '/';
        return;
      }
      const response = await fetch(API_URLS.users.me, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', 'x-csrf-token': token },
        credentials: 'include',
        body: JSON.stringify({ livesInAustralia }),
      });
      if (!response.ok) {
        const result = (await response.json()) as ErrorResponse;
        setMessage(result.error?.message || '저장 실패');
        setStatus('ask');
        return;
      }
      location.href = '/';
    } catch {
      setMessage('저장 중 오류가 발생했습니다.');
      setStatus('ask');
    }
  }

  const availabilityMessage: Record<Availability, string> = {
    idle: '',
    checking: '확인 중...',
    available: '사용할 수 있는 닉네임이에요.',
    taken: '이미 사용 중인 닉네임이에요.',
    invalid: '2~20자, 한글/영문/숫자/밑줄만 사용할 수 있어요.',
  };

  return (
    <SiteShell>
      <header className="form-hero">
        <span className="eyebrow">워홀닷컴 계정</span>
        <h1>가입을 완료했어요</h1>
      </header>
      <main className="form-main">
        <aside className="form-aside">
          <h2>몇 가지만 더 알려주세요</h2>
          <p>
            {step === 'gender'
              ? '성별은 승인 현황 통계를 위해 꼭 필요해요. 나머지는 건너뛰어도 되고, 나중에 입력할 수 있어요.'
              : '건너뛰어도 되고, 나중에 다시 입력할 수 있어요.'}
          </p>
        </aside>
        <div className="form-card">
          {status === 'loading' ? (
            <p>확인 중...</p>
          ) : step === 'gender' ? (
            <>
              <p>성별을 선택해 주세요.</p>
              <div className="choice-row">
                <button
                  className="choice-btn"
                  type="button"
                  disabled={status === 'saving'}
                  onClick={() => chooseGender('male')}
                >
                  남성
                </button>
                <button
                  className="choice-btn"
                  type="button"
                  disabled={status === 'saving'}
                  onClick={() => chooseGender('female')}
                >
                  여성
                </button>
              </div>
            </>
          ) : step === 'nickname' ? (
            <>
              <p>커뮤니티에서 사용할 닉네임을 정해주세요.</p>
              <input
                className="field-input"
                type="text"
                value={nickname}
                maxLength={20}
                disabled={status === 'saving'}
                onChange={(event) => setNickname(event.target.value)}
                placeholder="닉네임 (2~20자)"
                aria-invalid={availability === 'invalid' || availability === 'taken'}
              />
              <p
                className="form-message"
                role="alert"
                style={availability === 'available' ? { color: '#1a8a4a' } : undefined}
              >
                {message || availabilityMessage[availability]}
              </p>
              <button
                className="submit"
                type="button"
                disabled={availability !== 'available' || status === 'saving'}
                onClick={submitNickname}
              >
                다음
              </button>
              <button className="skip-link" type="button" onClick={afterNicknameDone}>
                건너뛰기
              </button>
            </>
          ) : (
            <>
              <p>현재 호주에 거주 중이신가요?</p>
              <div className="choice-row">
                <button
                  className="choice-btn"
                  type="button"
                  disabled={status === 'saving'}
                  onClick={() => chooseResidence(true)}
                >
                  네
                </button>
                <button
                  className="choice-btn"
                  type="button"
                  disabled={status === 'saving'}
                  onClick={() => chooseResidence(false)}
                >
                  아니요
                </button>
              </div>
              <Link className="skip-link" href="/">
                건너뛰기
              </Link>
            </>
          )}
          {step !== 'nickname' && (
            <p className="form-message" role="alert">
              {message}
            </p>
          )}
        </div>
      </main>
    </SiteShell>
  );
}
