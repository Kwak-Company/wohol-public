'use client';
import { useCallback, useEffect, useState } from 'react';
import { API_URLS } from '@whol/contracts';
import AdminDashboard, { type AdminStats } from './dashboard';
import GuideCommentsAdmin from './guide-comments-admin';
import './admin.css';

const LOGIN_URL = `${API_URLS.auth.kakaoStart}?returnTo=/admin`;

type State =
  | { kind: 'loading' }
  | { kind: 'ready'; stats: AdminStats }
  | { kind: 'unauthenticated' }
  | { kind: 'forbidden' }
  | { kind: 'error' };

export default function AdminView() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  const load = useCallback(async () => {
    try {
      const response = await fetch(API_URLS.admin.stats, { credentials: 'include' });
      if (response.status === 401) return setState({ kind: 'unauthenticated' });
      if (response.status === 403) return setState({ kind: 'forbidden' });
      if (!response.ok) return setState({ kind: 'error' });
      const result = (await response.json()) as { success: true; data: AdminStats };
      setState({ kind: 'ready', stats: result.data });
    } catch {
      setState({ kind: 'error' });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (state.kind === 'ready')
    return (
      <AdminDashboard stats={state.stats} onRefresh={() => void load()}>
        <GuideCommentsAdmin />
      </AdminDashboard>
    );
  return (
    <main className="admin-main">
      <div className="admin-notice" role="status">
        {state.kind === 'loading' && '불러오는 중이에요...'}
        {state.kind === 'unauthenticated' && (
          <>
            로그인이 필요해요. <a href={LOGIN_URL}>카카오로 로그인</a>
          </>
        )}
        {state.kind === 'forbidden' && '관리자 권한이 없는 계정이에요.'}
        {state.kind === 'error' && (
          <>
            불러오지 못했어요.{' '}
            <button type="button" onClick={() => void load()}>
              다시 시도
            </button>
          </>
        )}
      </div>
    </main>
  );
}
