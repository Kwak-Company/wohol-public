'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { API_URLS, type ErrorResponse, type SuccessResponse } from '@whol/contracts';
import SiteShell from '../site-shell';
import { logout } from '../logout';
import '../form-page.css';

type Profile = {
  id: string;
  gender: string | null;
  livesInAustralia: boolean | null;
  nickname: string | null;
  birthYear: number | null;
  birthMonth: number | null;
  birthDay: number | null;
};

const ACCOUNT_LOGIN_URL = `${API_URLS.auth.kakaoStart}?returnTo=/account`;

async function patchProfile(
  body: Record<string, unknown>,
): Promise<{ ok: true; data: Profile } | { ok: false; message: string }> {
  const csrf = await fetch(API_URLS.auth.csrf, { credentials: 'include' });
  if (!csrf.ok) {
    location.href = ACCOUNT_LOGIN_URL;
    return { ok: false, message: '' };
  }
  const csrfBody = (await csrf.json()) as SuccessResponse<{ token: string }>;
  const response = await fetch(API_URLS.users.me, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', 'x-csrf-token': csrfBody.data.token },
    credentials: 'include',
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const result = (await response.json()) as ErrorResponse;
    return { ok: false, message: result.error?.message || '저장 실패' };
  }
  const result = (await response.json()) as SuccessResponse<Profile>;
  return { ok: true, data: result.data };
}

export default function Account() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');

  const [nicknameEditing, setNicknameEditing] = useState(false);
  const [nicknameInput, setNicknameInput] = useState('');
  const [nicknameStatus, setNicknameStatus] = useState<'idle' | 'saving'>('idle');
  const [nicknameError, setNicknameError] = useState('');

  const [birthYearInput, setBirthYearInput] = useState('');
  const [birthMonthInput, setBirthMonthInput] = useState('');
  const [birthDayInput, setBirthDayInput] = useState('');
  const [birthStatus, setBirthStatus] = useState<'idle' | 'saving'>('idle');
  const [birthError, setBirthError] = useState('');

  const [residenceSelected, setResidenceSelected] = useState<boolean | null>(null);
  const [residenceStatus, setResidenceStatus] = useState<'idle' | 'saving'>('idle');
  const [residenceError, setResidenceError] = useState('');
  const [residenceSaved, setResidenceSaved] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch(API_URLS.users.me, { credentials: 'include' });
        if (!response.ok) {
          location.href = ACCOUNT_LOGIN_URL;
          return;
        }
        const result = (await response.json()) as SuccessResponse<Profile>;
        if (!active) return;
        setProfile(result.data);
        setResidenceSelected(result.data.livesInAustralia);
        setStatus('ready');
      } catch {
        location.href = ACCOUNT_LOGIN_URL;
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function startNicknameEdit() {
    setNicknameInput(profile?.nickname ?? '');
    setNicknameError('');
    setNicknameEditing(true);
  }

  async function saveNickname() {
    if (!nicknameInput.trim()) {
      setNicknameError('닉네임을 입력해 주세요.');
      return;
    }
    setNicknameStatus('saving');
    setNicknameError('');
    const result = await patchProfile({ nickname: nicknameInput.trim() });
    setNicknameStatus('idle');
    if (!result.ok) {
      setNicknameError(result.message);
      return;
    }
    setProfile(result.data);
    setNicknameEditing(false);
  }

  async function saveBirth() {
    const year = Number(birthYearInput);
    const month = Number(birthMonthInput);
    const day = Number(birthDayInput);
    if (!year || !month || !day) {
      setBirthError('연·월·일을 모두 입력해 주세요.');
      return;
    }
    setBirthStatus('saving');
    setBirthError('');
    const result = await patchProfile({ birthYear: year, birthMonth: month, birthDay: day });
    setBirthStatus('idle');
    if (!result.ok) {
      setBirthError(result.message);
      return;
    }
    setProfile(result.data);
  }

  async function saveResidence() {
    if (residenceSelected === null) return;
    setResidenceStatus('saving');
    setResidenceError('');
    setResidenceSaved(false);
    const result = await patchProfile({ livesInAustralia: residenceSelected });
    setResidenceStatus('idle');
    if (!result.ok) {
      setResidenceError(result.message);
      return;
    }
    setProfile(result.data);
    setResidenceSaved(true);
  }

  return (
    <SiteShell>
      <header className="form-hero">
        <span className="eyebrow">워홀닷컴 계정</span>
        <h1>마이페이지</h1>
      </header>
      <main className="doc-main">
        {status === 'loading' || !profile ? (
          <div className="doc-card">
            <p>확인 중...</p>
          </div>
        ) : (
          <div className="doc-card">
            <section>
              <h2>내 정보</h2>
              <ul>
                <li>
                  닉네임:{' '}
                  {nicknameEditing ? (
                    <>
                      <input
                        className="field-input"
                        type="text"
                        aria-label="닉네임"
                        aria-invalid={Boolean(nicknameError)}
                        aria-describedby={nicknameError ? 'nickname-error' : undefined}
                        value={nicknameInput}
                        maxLength={20}
                        disabled={nicknameStatus === 'saving'}
                        onChange={(event) => setNicknameInput(event.target.value)}
                      />
                      <div className="choice-row">
                        <button
                          className="choice-btn"
                          type="button"
                          disabled={nicknameStatus === 'saving'}
                          onClick={saveNickname}
                        >
                          저장
                        </button>
                        <button
                          className="choice-btn"
                          type="button"
                          disabled={nicknameStatus === 'saving'}
                          onClick={() => setNicknameEditing(false)}
                        >
                          취소
                        </button>
                      </div>
                      <p id="nickname-error" className="form-message" role="alert">
                        {nicknameError}
                      </p>
                    </>
                  ) : (
                    <>
                      {profile.nickname ?? '설정 안 함'}{' '}
                      <button className="inline-link" type="button" onClick={startNicknameEdit}>
                        {profile.nickname ? '수정' : '설정하기'}
                      </button>
                    </>
                  )}
                  <p className="field-hint">닉네임은 7일에 한 번만 바꿀 수 있어요.</p>
                </li>
                <li>성별: {profile.gender ?? '제공 안 함'}</li>
                <li>
                  생년월일:{' '}
                  {profile.birthYear && profile.birthMonth && profile.birthDay ? (
                    `${profile.birthYear}년 ${profile.birthMonth}월 ${profile.birthDay}일`
                  ) : (
                    <>
                      <div className="choice-row choice-row-3">
                        <input
                          className="field-input"
                          type="number"
                          aria-label="출생 연도"
                          aria-invalid={Boolean(birthError)}
                          aria-describedby={birthError ? 'birth-error' : undefined}
                          placeholder="연"
                          value={birthYearInput}
                          disabled={birthStatus === 'saving'}
                          onChange={(event) => setBirthYearInput(event.target.value)}
                        />
                        <input
                          className="field-input"
                          type="number"
                          aria-label="출생 월"
                          aria-invalid={Boolean(birthError)}
                          aria-describedby={birthError ? 'birth-error' : undefined}
                          placeholder="월"
                          value={birthMonthInput}
                          disabled={birthStatus === 'saving'}
                          onChange={(event) => setBirthMonthInput(event.target.value)}
                        />
                        <input
                          className="field-input"
                          type="number"
                          aria-label="출생 일"
                          aria-invalid={Boolean(birthError)}
                          aria-describedby={birthError ? 'birth-error' : undefined}
                          placeholder="일"
                          value={birthDayInput}
                          disabled={birthStatus === 'saving'}
                          onChange={(event) => setBirthDayInput(event.target.value)}
                        />
                      </div>
                      <button
                        className="choice-btn"
                        type="button"
                        disabled={birthStatus === 'saving'}
                        onClick={saveBirth}
                      >
                        등록
                      </button>
                      <p className="field-hint">한 번 등록하면 직접 바꿀 수 없어요.</p>
                      <p id="birth-error" className="form-message" role="alert">
                        {birthError}
                      </p>
                    </>
                  )}
                </li>
                <li className="account-residence">
                  호주 거주 여부:{' '}
                  {profile.livesInAustralia === null
                    ? '입력 안 함'
                    : profile.livesInAustralia
                      ? '거주 중'
                      : '거주하지 않음'}
                  <div className="choice-row">
                    <button
                      className={residenceSelected === true ? 'choice-btn active' : 'choice-btn'}
                      type="button"
                      aria-pressed={residenceSelected === true}
                      disabled={residenceStatus === 'saving'}
                      onClick={() => {
                        setResidenceSelected(true);
                        setResidenceSaved(false);
                      }}
                    >
                      거주 중
                    </button>
                    <button
                      className={residenceSelected === false ? 'choice-btn active' : 'choice-btn'}
                      type="button"
                      aria-pressed={residenceSelected === false}
                      disabled={residenceStatus === 'saving'}
                      onClick={() => {
                        setResidenceSelected(false);
                        setResidenceSaved(false);
                      }}
                    >
                      거주하지 않음
                    </button>
                  </div>
                  <button
                    className="choice-btn account-save-btn"
                    type="button"
                    disabled={
                      residenceStatus === 'saving' ||
                      residenceSelected === null ||
                      residenceSelected === profile.livesInAustralia
                    }
                    onClick={saveResidence}
                  >
                    {residenceStatus === 'saving' ? '저장 중...' : '변경 사항 저장'}
                  </button>
                  {residenceError && (
                    <p className="form-message" role="alert">
                      {residenceError}
                    </p>
                  )}
                  {residenceSaved && (
                    <p className="account-success" role="status">
                      호주 거주 여부가 반영되었습니다.
                    </p>
                  )}
                </li>
              </ul>
            </section>

            <section>
              <h2>로그아웃</h2>
              <button className="choice-btn" type="button" onClick={logout}>
                로그아웃
              </button>
            </section>

            <section>
              <h2>회원 탈퇴</h2>
              <Link className="choice-btn account-withdraw-link" href="/account/withdraw">
                회원 탈퇴
              </Link>
            </section>
          </div>
        )}
      </main>
    </SiteShell>
  );
}
