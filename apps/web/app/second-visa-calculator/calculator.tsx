'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { API_URLS } from '@whol/contracts';
import { CALCULATOR_EVENTS, trackEvent, type CalculatorNextAction } from '../../lib/analytics';
import { calculate, canberraToday } from '../../lib/second-visa/calculator';
import { POLICY_GUIDE_PATH, type Target } from '../../lib/second-visa/rules';
import {
  LOCAL_STORAGE_KEY,
  MAX_PERIODS,
  emptyPeriod,
  emptyRecord,
  isRecordComplete,
  missingFields,
  parseStoredRecord,
  toCalculatorInput,
  type CalculatorRecord,
  type PeriodDraft,
} from '../../lib/second-visa/storage';
import { fromServerRecord, planLoginSync, toRecordWrite } from '../../lib/second-visa/sync';
import DatePicker from '../ui/date-picker';
import { formatShortDate } from './format';
import PeriodCard from './period-card';
import { RecordApiError, deleteRecord, getRecord, prepareWrites, putRecord } from './record-api';
import ResultView from './result-view';

const REGISTER_URL = `${API_URLS.auth.kakaoStart}?returnTo=/cases/new`;
/** 카카오 로그인 후 계산기로 돌아온다. 브라우저 기록은 돌아온 뒤 옮긴다. */
const LOGIN_URL = `${API_URLS.auth.kakaoStart}?returnTo=/second-visa-calculator`;
/** 입력이 이만큼 멈추면 서버에 저장한다(ms) */
const SAVE_DELAY = 1000;

/** checking: 로그인 확인 중, local: 이 브라우저에 저장, server: 내 계정에 저장 */
type SyncMode = 'checking' | 'local' | 'server';
type SaveState = 'idle' | 'saving' | 'saved' | 'error';
type Choice = { local: CalculatorRecord; server: CalculatorRecord };

function recordSummary(record: CalculatorRecord): string {
  const updated = new Date(record.updatedAt);
  const date = Number.isNaN(updated.getTime()) ? null : canberraToday(updated);
  const target = record.target === 'third' ? '써드' : '세컨';
  return `${target} · 근무 기간 ${record.periods.length}개${date ? ` · ${formatShortDate(date)} 수정` : ''}`;
}

function readStored() {
  try {
    return parseStoredRecord(localStorage.getItem(LOCAL_STORAGE_KEY));
  } catch {
    return { ok: false as const, reason: 'invalid' as const };
  }
}

function writeStored(record: CalculatorRecord) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(record));
  } catch {
    /* 저장할 수 없는 브라우저(사생활 보호 모드 등)에서도 계산은 된다 */
  }
}

function clearStored() {
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    /* 무시 */
  }
}

export default function Calculator() {
  const [record, setRecord] = useState<CalculatorRecord>(() => emptyRecord(new Date(0)));
  // 기간 카드의 React key. 기간을 지워도 다른 카드의 상태가 섞이지 않게 따로 둔다.
  const [keys, setKeys] = useState<number[]>([0]);
  const nextKey = useRef(1);
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [today, setToday] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [tried, setTried] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [sync, setSync] = useState<SyncMode>('checking');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [choice, setChoice] = useState<Choice | null>(null);
  const [resetting, setResetting] = useState(false);
  // 서버 기록의 행 버전(덮어쓰기 충돌 확인용). 서버에 기록이 없으면 null
  const serverVersion = useRef<number | null>(null);
  // 서버 저장을 한 번에 하나씩 순서대로 보낸다
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  // 입력이 멈추기를 기다리는 저장
  const pendingSave = useRef<{
    timer: ReturnType<typeof setTimeout>;
    record: CalculatorRecord;
  } | null>(null);
  const inputStarted = useRef(false);
  const resultRef = useRef<HTMLElement>(null);

  function showRecord(next: CalculatorRecord) {
    setRecord(next);
    setKeys(next.periods.map(() => nextKey.current++));
    setDirty(false);
    setShowResult(isRecordComplete(next));
  }

  /** 서버에 저장한다. 다른 기기가 먼저 고쳐 버전이 어긋나면 최신 버전으로 한 번 더 덮어쓴다. */
  function saveToServer(next: CalculatorRecord, keepalive = false): Promise<boolean> {
    const run = async () => {
      setSaveState('saving');
      try {
        let saved;
        try {
          saved = await putRecord(toRecordWrite(next, serverVersion.current), { keepalive });
        } catch (error) {
          if (!(error instanceof RecordApiError && error.status === 409)) throw error;
          const latest = await getRecord();
          serverVersion.current = latest && latest !== 'signed-out' ? latest.version : null;
          saved = await putRecord(toRecordWrite(next, serverVersion.current), { keepalive });
        }
        serverVersion.current = saved.version;
        // 서버에 저장됐으면 이 브라우저에 남은 옛 기록은 필요 없다(다음 로그인 때 다시 묻지 않도록)
        clearStored();
        setSaveState('saved');
        return true;
      } catch {
        setSaveState('error');
        return false;
      }
    };
    const result = saveQueue.current.then(run);
    saveQueue.current = result;
    return result;
  }

  function cancelPendingSave() {
    if (pendingSave.current) clearTimeout(pendingSave.current.timer);
    pendingSave.current = null;
  }

  function flushPendingSave() {
    const pending = pendingSave.current;
    if (!pending) return;
    cancelPendingSave();
    void saveToServer(pending.record, true);
  }

  // 진입 기록, 오늘(캔버라) 날짜, 지난 입력 복원, 로그인 회원이면 서버 기록과 맞추기
  useEffect(() => {
    trackEvent(CALCULATOR_EVENTS.view);
    setToday(canberraToday(new Date()));
    const stored = readStored();
    if (stored.ok) {
      showRecord(stored.record);
      setNotice('지난번 입력을 불러왔어요. 새로 일한 날만 고치면 돼요.');
    } else if (stored.reason === 'unsupported-version' || stored.reason === 'invalid') {
      clearStored();
      setNotice('저장 형식이 바뀌어 지난 입력을 불러오지 못했어요. 새로 입력해 주세요.');
    }
    setLoaded(true);

    let active = true;
    (async () => {
      let server;
      try {
        server = await getRecord();
      } catch {
        // 서버에 닿지 못하면 로그인 여부를 모른다. 입력은 이 브라우저에 남긴다.
        if (active) setSync('local');
        return;
      }
      if (!active) return;
      if (server === 'signed-out') {
        setLoggedIn(false);
        setSync('local');
        return;
      }
      setLoggedIn(true);
      serverVersion.current = server?.version ?? null;
      const parsedServer = server ? fromServerRecord(server) : null;
      // 로그인 확인 중에 입력한 내용까지 포함하도록 브라우저 기록을 다시 읽는다
      const local = readStored();
      const plan = planLoginSync(local.ok ? local.record : null, parsedServer);
      const unreadable = parsedServer !== null && !parsedServer.ok;
      setSync('server');
      prepareWrites();
      if (plan.kind === 'use-server') {
        clearStored();
        showRecord(plan.record);
        setNotice('저장된 기록을 불러왔어요. 새로 일한 날만 고치면 돼요.');
      } else if (plan.kind === 'ask') {
        setChoice({ local: plan.local, server: plan.server });
        setNotice(null);
      } else if (plan.kind === 'upload') {
        showRecord(plan.record);
        if (await saveToServer(plan.record)) {
          clearStored();
          if (active)
            setNotice('이 폰의 기록을 내 계정에 옮겼어요. 다른 폰에서도 이어서 볼 수 있어요.');
        }
      } else {
        clearStored();
        if (unreadable) showRecord(emptyRecord());
        setNotice(
          unreadable ? '저장된 기록의 형식이 바뀌어 불러오지 못했어요. 새로 입력해 주세요.' : null,
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // 비로그인 입력은 이 브라우저에만 저장한다. 서버로 보내지 않는다(F5).
  useEffect(() => {
    if (loaded && dirty && sync !== 'server') writeStored(record);
  }, [record, loaded, dirty, sync]);

  // 로그인 회원은 입력이 멈춘 뒤 서버에 저장한다.
  useEffect(() => {
    if (sync !== 'server' || !dirty || choice) return;
    if (pendingSave.current) clearTimeout(pendingSave.current.timer);
    const timer = setTimeout(() => {
      pendingSave.current = null;
      void saveToServer(record);
    }, SAVE_DELAY);
    pendingSave.current = { timer, record };
  }, [record, sync, dirty, choice]);

  // 화면을 떠나거나 앱을 내리기 직전에는 기다리지 않고 바로 저장한다
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flushPendingSave();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flushPendingSave);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flushPendingSave);
    };
  });

  async function choose(which: 'local' | 'server') {
    if (!choice) return;
    setChoice(null);
    if (which === 'server') {
      clearStored();
      showRecord(choice.server);
      setNotice('저장된 기록을 불러왔어요. 이 폰의 기록은 지웠어요.');
      return;
    }
    showRecord(choice.local);
    if (await saveToServer(choice.local)) {
      clearStored();
      setNotice('이 폰의 기록을 내 계정에 저장했어요.');
    }
  }

  function update(change: (current: CalculatorRecord) => CalculatorRecord) {
    if (!inputStarted.current) {
      inputStarted.current = true;
      trackEvent(CALCULATOR_EVENTS.inputStart);
    }
    setDirty(true);
    setNotice(null);
    setConfirmReset(false);
    setRecord((current) => ({ ...change(current), updatedAt: new Date().toISOString() }));
  }

  function updatePeriod(index: number, patch: Partial<PeriodDraft>) {
    update((current) => ({
      ...current,
      periods: current.periods.map((period, i) => (i === index ? { ...period, ...patch } : period)),
    }));
  }

  function addPeriod() {
    if (record.periods.length >= MAX_PERIODS) return;
    setKeys((current) => [...current, nextKey.current++]);
    update((current) => ({ ...current, periods: [...current.periods, emptyPeriod()] }));
  }

  function removePeriod(index: number) {
    setKeys((current) => current.filter((_, i) => i !== index));
    update((current) => ({ ...current, periods: current.periods.filter((_, i) => i !== index) }));
  }

  async function reset() {
    if (sync === 'server') {
      // 기다리던 저장은 버리고, 보내는 중인 저장이 끝난 뒤 서버 기록을 지운다
      cancelPendingSave();
      setResetting(true);
      try {
        await saveQueue.current;
        await deleteRecord();
        serverVersion.current = null;
      } catch {
        setResetting(false);
        setConfirmReset(false);
        setNotice('저장된 기록을 지우지 못했어요. 잠시 후 다시 시도해 주세요.');
        return;
      }
      setResetting(false);
      setSaveState('idle');
    }
    clearStored();
    setRecord(emptyRecord());
    setKeys([nextKey.current++]);
    setDirty(false);
    setShowResult(false);
    setTried(false);
    setConfirmReset(false);
    setNotice('입력을 지웠어요. 처음부터 다시 넣어주세요.');
  }

  function viewResult(event: React.FormEvent) {
    event.preventDefault();
    setTried(true);
    if (!isRecordComplete(record)) return;
    setShowResult(true);
    trackEvent(CALCULATOR_EVENTS.resultView);
    requestAnimationFrame(() =>
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  }

  function trackNext(action: CalculatorNextAction) {
    trackEvent(CALCULATOR_EVENTS.nextAction, { action });
  }

  const complete = isRecordComplete(record);
  const result = useMemo(
    () => (today && complete ? calculate(toCalculatorInput(record), { today }) : null),
    [record, today, complete],
  );
  const showMissing = tried || showResult;
  const statusStage = record.target === 'third' ? 3 : 2;

  return (
    <div className="calc-layout" id="calculator">
      <form
        className="calc-section calc-form"
        onSubmit={viewResult}
        noValidate
        aria-labelledby="calc-form-title"
      >
        <div className="calc-section-head">
          <span className="calc-section-eyebrow">CALCULATOR</span>
          <h2 id="calc-form-title">내 근무 기록 넣기</h2>
        </div>

        {notice && (
          <p className="calc-notice" role="status">
            {notice}
          </p>
        )}

        {choice ? (
          <div className="calc-choice-panel" role="group" aria-labelledby="calc-choice-title">
            <h3 id="calc-choice-title">어느 기록을 쓸까요?</h3>
            <p>
              이 폰에 저장된 기록과 내 계정에 저장된 기록이 달라요. 고르지 않은 기록은 지워져요.
            </p>
            <div className="calc-choice-options">
              <button type="button" onClick={() => void choose('local')}>
                <strong>이 폰의 기록</strong>
                <span>{recordSummary(choice.local)}</span>
              </button>
              <button type="button" onClick={() => void choose('server')}>
                <strong>저장된 기록</strong>
                <span>{recordSummary(choice.server)}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="calc-guide-note">
              첫 워홀 비자 기간에 일한 것만 넣어주세요(써드는 세컨 비자 기간).
            </p>

            <div className="calc-row">
              <div className="ui-field">
                <span className="ui-label" id="calc-target-label">
                  목표 차수
                </span>
                <div
                  className="choice-row calc-choice"
                  role="radiogroup"
                  aria-labelledby="calc-target-label"
                >
                  {(
                    [
                      ['second', '세컨 비자'],
                      ['third', '써드 비자'],
                    ] as [Target, string][]
                  ).map(([target, label]) => (
                    <button
                      key={target}
                      type="button"
                      role="radio"
                      aria-checked={record.target === target}
                      className={`choice-btn${record.target === target ? ' active' : ''}`}
                      onClick={() => update((current) => ({ ...current, target }))}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <DatePicker
                  label="지금 비자 만료일"
                  value={record.visaExpiry ?? ''}
                  placeholder="모르면 비워 두세요"
                  onChange={(value) => update((current) => ({ ...current, visaExpiry: value }))}
                />
                {record.visaExpiry ? (
                  <button
                    type="button"
                    className="inline-link calc-clear"
                    onClick={() => update((current) => ({ ...current, visaExpiry: null }))}
                  >
                    만료일 지우기
                  </button>
                ) : (
                  <p className="field-hint">
                    넣으면 등록 후 신청할 때 만료일 전에 채울 수 있는지 알려드려요
                  </p>
                )}
              </div>
            </div>

            <div className="calc-periods">
              {record.periods.map((period, index) => (
                <PeriodCard
                  key={keys[index] ?? index}
                  index={index}
                  period={period}
                  showMissing={showMissing}
                  missing={missingFields(period)}
                  inputErrors={result?.periods[index]?.inputErrors ?? []}
                  canRemove={record.periods.length > 1}
                  onChange={(patch) => updatePeriod(index, patch)}
                  onRemove={() => removePeriod(index)}
                />
              ))}
            </div>

            <button
              type="button"
              className="calc-add"
              onClick={addPeriod}
              disabled={record.periods.length >= MAX_PERIODS}
            >
              + 근무 기간 추가
            </button>

            {tried && !complete && (
              <p className="form-message" role="alert">
                빈 칸을 모두 채워야 결과를 볼 수 있어요.
              </p>
            )}
            <button type="submit" className="submit calc-submit">
              결과 보기
            </button>

            <div className="calc-storage">
              {sync !== 'server' ? (
                <p>입력은 이 브라우저에만 저장돼요. 서버로 보내지 않아요.</p>
              ) : saveState === 'error' ? (
                <p className="calc-save-error" role="alert">
                  저장하지 못했어요. 입력은 이 화면에 남아 있어요.{' '}
                  <button
                    type="button"
                    className="inline-link"
                    onClick={() => {
                      cancelPendingSave();
                      void saveToServer(record);
                    }}
                  >
                    다시 저장
                  </button>
                </p>
              ) : (
                <p role="status">
                  {saveState === 'saving'
                    ? '저장하는 중이에요…'
                    : saveState === 'saved'
                      ? '내 계정에 저장했어요. 다른 폰에서도 이어서 볼 수 있어요.'
                      : '입력은 내 계정에 저장돼요. 다른 폰에서도 이어서 볼 수 있어요.'}
                </p>
              )}
              {confirmReset ? (
                <span className="calc-reset-confirm">
                  <span>
                    {sync === 'server' ? '저장된 기록까지 모두 지울까요?' : '입력을 모두 지울까요?'}
                  </span>
                  <button
                    type="button"
                    className="inline-link"
                    onClick={() => void reset()}
                    disabled={resetting}
                  >
                    {resetting ? '지우는 중…' : '지우기'}
                  </button>
                  <button
                    type="button"
                    className="inline-link"
                    onClick={() => setConfirmReset(false)}
                  >
                    취소
                  </button>
                </span>
              ) : (
                <button type="button" className="inline-link" onClick={() => setConfirmReset(true)}>
                  지우고 새로 하기
                </button>
              )}
            </div>
          </>
        )}
      </form>

      <section
        className="calc-section calc-result"
        aria-labelledby="calc-result-title"
        aria-live="polite"
        ref={resultRef}
      >
        <div className="calc-section-head">
          <span className="calc-section-eyebrow">RESULT</span>
          <h2 id="calc-result-title">계산 결과</h2>
        </div>
        {showResult && result && !choice ? (
          <>
            <ResultView result={result} periods={record.periods} target={record.target} />
            <nav className="calc-next" aria-label="다음에 할 일">
              <Link href={POLICY_GUIDE_PATH} onClick={() => trackNext('guide')}>
                제도 변경 안내 글 보기
              </Link>
              <Link href={`/?stage=${statusStage}#status`} onClick={() => trackNext('status')}>
                세컨·써드 승인 현황 보기
              </Link>
              <a href={REGISTER_URL} onClick={() => trackNext('register')}>
                내 사례 등록
              </a>
              {loggedIn === false && (
                <a href={LOGIN_URL} className="calc-next-login" onClick={() => trackNext('login')}>
                  카카오로 로그인하면 다른 폰에서도 이어서 볼 수 있어요
                </a>
              )}
            </nav>
          </>
        ) : (
          <p className="calc-result-empty">
            {showResult && !complete
              ? '빈 칸을 채우면 결과가 다시 나와요.'
              : '근무 기간을 넣고 "결과 보기"를 누르면 인정 일수, 남은 일수, 두 가지 신청 경로 판정을 보여드려요.'}
          </p>
        )}
      </section>
    </div>
  );
}
