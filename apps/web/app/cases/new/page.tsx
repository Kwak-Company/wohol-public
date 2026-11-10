'use client';
import { useEffect, useState } from 'react';
import {
  API_URLS,
  CASE_STATUS,
  type CaseStatus,
  type ErrorResponse,
  type SuccessResponse,
} from '@whol/contracts';
import SiteShell from '../../site-shell';
import DatePicker from '../../ui/date-picker';
import { todaySeoul } from '../../ui/date-utils';
import Select from '../../ui/select';
import '../../form-page.css';

const STATUS_OPTIONS: { value: CaseStatus; label: string }[] = [
  { value: CASE_STATUS.PENDING, label: '대기' },
  { value: CASE_STATUS.APPROVED, label: '승인' },
];

type MemberCase = {
  id: string;
  visaStage: number;
  appliedOn: string;
  medicalWorkPlanned: boolean;
  status: CaseStatus;
  approvedOn: string | null;
  lastPendingConfirmedOn: string | null;
  version: number;
  deletedAt: string | null;
};

const STAGE_LABELS = ['퍼스트', '세컨드', '서드'];
const STAGES = [1, 2, 3];

async function caseWrite(url: string, method: 'PATCH' | 'DELETE', body?: object) {
  const csrf = await fetch(API_URLS.auth.csrf, { credentials: 'include' });
  if (!csrf.ok) {
    location.href = `${API_URLS.auth.kakaoStart}?returnTo=/cases/new`;
    return null;
  }
  const csrfBody = (await csrf.json()) as SuccessResponse<{ token: string }>;
  const response = await fetch(url, {
    method,
    headers: {
      'x-csrf-token': csrfBody.data.token,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    credentials: 'include',
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    const result = (await response.json()) as ErrorResponse;
    throw new Error(result.error?.message || '사례 변경에 실패했습니다.');
  }
  return response;
}

export default function NewCase() {
  const [status, setStatus] = useState<CaseStatus>(CASE_STATUS.PENDING),
    [message, setMessage] = useState('');
  const [cases, setCases] = useState<MemberCase[]>([]);
  const [casesLoading, setCasesLoading] = useState(true);
  const [casesError, setCasesError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const availableStages = STAGES.filter(
    (stage) => !cases.some((item) => item.visaStage === stage && !item.deletedAt),
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch(API_URLS.cases.mine, {
          credentials: 'include',
          cache: 'no-store',
        });
        if (response.status === 401) {
          location.href = `${API_URLS.auth.kakaoStart}?returnTo=/cases/new`;
          return;
        }
        if (!response.ok) throw new Error('사례를 불러오지 못했습니다. 다시 시도해 주세요.');
        const result = (await response.json()) as SuccessResponse<{ cases: MemberCase[] }>;
        if (active) setCases(result.data.cases);
      } catch {
        if (active) setCasesError('사례를 불러오지 못했습니다. 다시 시도해 주세요.');
      } finally {
        if (active) setCasesLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function updateCase(item: MemberCase, body: object) {
    setBusyId(item.id);
    setActionError('');
    try {
      const response = await caseWrite(API_URLS.cases.byId(item.id), 'PATCH', {
        version: item.version,
        ...body,
      });
      if (!response) return;
      const result = (await response.json()) as SuccessResponse<{ case: MemberCase }>;
      setCases((current) =>
        current.map((entry) => (entry.id === item.id ? result.data.case : entry)),
      );
      setEditingId(null);
      setApprovingId(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : '사례 변경에 실패했습니다.');
    } finally {
      setBusyId(null);
    }
  }

  async function removeCase(item: MemberCase) {
    setBusyId(item.id);
    setActionError('');
    try {
      const response = await caseWrite(API_URLS.cases.byId(item.id), 'DELETE');
      if (!response) return;
      setCases((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, deletedAt: new Date().toISOString() } : entry,
        ),
      );
      setConfirmingDeleteId(null);
      setEditingId(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : '사례 철회에 실패했습니다.');
    } finally {
      setBusyId(null);
    }
  }

  function submitEdit(event: React.FormEvent<HTMLFormElement>, item: MemberCase) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!data.get('appliedOn')) {
      setActionError('신청일을 선택해 주세요.');
      return;
    }
    if (
      (approvingId === item.id || item.status === CASE_STATUS.APPROVED) &&
      !data.get('approvedOn')
    ) {
      setActionError('승인일을 선택해 주세요.');
      return;
    }
    const body: Record<string, unknown> = {
      visaStage: Number(data.get('visaStage')),
      appliedOn: data.get('appliedOn'),
      medicalWorkPlanned: data.get('medicalWorkPlanned') === 'on',
    };
    if (approvingId === item.id) body.status = CASE_STATUS.APPROVED;
    if (approvingId === item.id || item.status === CASE_STATUS.APPROVED) {
      body.approvedOn = data.get('approvedOn');
    }
    void updateCase(item, body);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!data.get('appliedOn')) {
      setMessage('신청일을 선택해 주세요.');
      return;
    }
    if (status === CASE_STATUS.APPROVED && !data.get('approvedOn')) {
      setMessage('승인일을 선택해 주세요.');
      return;
    }
    const body: Record<string, unknown> = {
      visaStage: Number(data.get('visaStage')),
      appliedOn: data.get('appliedOn'),
      medicalWorkPlanned: data.get('medicalWorkPlanned') === 'on',
      status,
    };
    if (status === CASE_STATUS.APPROVED) body.approvedOn = data.get('approvedOn');
    try {
      const csrf = await fetch(API_URLS.auth.csrf, { credentials: 'include' });
      if (!csrf.ok) {
        location.href = `${API_URLS.auth.kakaoStart}?returnTo=/cases/new`;
        return;
      }
      const csrfBody = (await csrf.json()) as SuccessResponse<{ token: string }>;
      const { token } = csrfBody.data;
      const response = await fetch(API_URLS.cases.root, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': token },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        const result = (await response.json()) as ErrorResponse;
        setMessage(result.error?.message || '저장 실패');
        return;
      }
      location.href = '/';
    } catch {
      setMessage('저장 중 오류가 발생했습니다.');
    }
  }
  return (
    <SiteShell>
      <header className="form-hero">
        <span className="eyebrow">호주 워킹홀리데이 비자 현황</span>
        <h1>내 사례 등록</h1>
      </header>
      <main className="form-main">
        <aside className="form-aside">
          <h2>등록한 사례는 이렇게 쓰여요</h2>
          <p>내가 등록한 사례는 신청일별 승인 현황에 함께 집계됩니다.</p>
          <ul>
            <li>퍼스트·세컨드·서드 차수별로 나뉘어 집계돼요.</li>
            <li>의료 분야 종사 예정 여부에 따라 의료·비의료로 나뉘어요.</li>
            <li>사이트에 등록된 사례만 집계하며 실제 전체 신청자 현황은 아니에요.</li>
          </ul>
        </aside>
        <div className="form-card">
          <section className="my-cases" aria-labelledby="my-cases-title">
            <h2 id="my-cases-title">이미 등록한 사례</h2>
            {casesLoading ? (
              <p>사례를 불러오는 중입니다.</p>
            ) : casesError ? (
              <p role="alert">{casesError}</p>
            ) : cases.length === 0 ? (
              <p>아직 등록한 사례가 없습니다.</p>
            ) : (
              <ul>
                {cases.map((item) => (
                  <li key={item.id}>
                    <div className="my-case-summary">
                      <strong>{STAGE_LABELS[item.visaStage - 1] ?? `${item.visaStage}차`}</strong>
                      <span>
                        {item.deletedAt
                          ? '철회됨'
                          : item.status === CASE_STATUS.APPROVED
                            ? '승인'
                            : '대기'}
                      </span>
                      <span>신청일 {item.appliedOn}</span>
                      <span>{item.medicalWorkPlanned ? '의료' : '비의료'}</span>
                      {item.approvedOn && <span>승인일 {item.approvedOn}</span>}
                      {!item.deletedAt &&
                        item.status === CASE_STATUS.PENDING &&
                        item.lastPendingConfirmedOn && (
                          <span>마지막 대기 확인일 {item.lastPendingConfirmedOn}</span>
                        )}
                    </div>
                    {!item.deletedAt && (
                      <>
                        <div className="my-case-actions">
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() => {
                              setEditingId(item.id);
                              setApprovingId(null);
                              setConfirmingDeleteId(null);
                              setActionError('');
                            }}
                          >
                            수정
                          </button>
                          {item.status === CASE_STATUS.PENDING && (
                            <>
                              <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() => {
                                  setEditingId(item.id);
                                  setApprovingId(item.id);
                                  setConfirmingDeleteId(null);
                                  setActionError('');
                                }}
                              >
                                승인 처리
                              </button>
                              <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() =>
                                  void updateCase(item, { status: CASE_STATUS.PENDING })
                                }
                              >
                                대기 재확인
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() => {
                              setConfirmingDeleteId(item.id);
                              setEditingId(null);
                              setActionError('');
                            }}
                          >
                            철회
                          </button>
                        </div>
                        {confirmingDeleteId === item.id && (
                          <div className="my-case-confirm">
                            <p>철회하면 이 사례는 공개 현황에서 제외됩니다. 기록은 보관됩니다.</p>
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => void removeCase(item)}
                            >
                              사례 철회 확인
                            </button>
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => setConfirmingDeleteId(null)}
                            >
                              취소
                            </button>
                          </div>
                        )}
                        {editingId === item.id && (
                          <form
                            className="case-form my-case-edit"
                            onSubmit={(event) => submitEdit(event, item)}
                          >
                            <Select
                              label="비자 차수"
                              name="visaStage"
                              defaultValue={String(item.visaStage)}
                              options={STAGES.filter(
                                (stage) =>
                                  stage === item.visaStage || availableStages.includes(stage),
                              ).map((stage) => ({
                                value: String(stage),
                                label: STAGE_LABELS[stage - 1],
                              }))}
                            />
                            <DatePicker
                              label="신청일"
                              name="appliedOn"
                              defaultValue={item.appliedOn}
                              max={todaySeoul()}
                            />
                            <label className="field-check">
                              <input
                                name="medicalWorkPlanned"
                                type="checkbox"
                                defaultChecked={item.medicalWorkPlanned}
                              />
                              호주에서 의료 분야 종사 예정
                            </label>
                            {(approvingId === item.id || item.status === CASE_STATUS.APPROVED) && (
                              <DatePicker
                                label="승인일"
                                name="approvedOn"
                                defaultValue={item.approvedOn ?? todaySeoul()}
                                max={todaySeoul()}
                              />
                            )}
                            <button className="submit" type="submit" disabled={busyId !== null}>
                              {approvingId === item.id ? '승인 저장' : '수정 저장'}
                            </button>
                            <button
                              className="case-cancel"
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => {
                                setEditingId(null);
                                setApprovingId(null);
                              }}
                            >
                              취소
                            </button>
                          </form>
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {actionError && (
              <p className="form-message" role="alert">
                {actionError}
              </p>
            )}
          </section>
          {casesLoading || casesError ? null : availableStages.length === 0 ? (
            <p>
              퍼스트·세컨드·서드 사례가 모두 등록되어 있습니다. 위에서 기존 사례를 수정할 수 있어요.
            </p>
          ) : (
            <>
              <h2 className="new-case-title">새 사례 등록</h2>
              <form className="case-form" onSubmit={submit}>
                <Select
                  key={availableStages.join('-')}
                  label="비자 차수"
                  name="visaStage"
                  options={availableStages.map((stage) => ({
                    value: String(stage),
                    label: STAGE_LABELS[stage - 1],
                  }))}
                />
                <DatePicker label="신청일" name="appliedOn" max={todaySeoul()} />
                <label className="field-check">
                  <input name="medicalWorkPlanned" type="checkbox" />
                  호주에서 의료 분야 종사 예정
                </label>
                <Select label="상태" options={STATUS_OPTIONS} value={status} onChange={setStatus} />
                {status === CASE_STATUS.APPROVED && (
                  <DatePicker
                    label="승인일"
                    name="approvedOn"
                    defaultValue={todaySeoul()}
                    max={todaySeoul()}
                  />
                )}
                <button className="submit" type="submit">
                  사례 저장
                </button>
              </form>
            </>
          )}
          <p className="form-message" role="alert">
            {message}
          </p>
        </div>
      </main>
    </SiteShell>
  );
}
