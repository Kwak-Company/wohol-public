'use client';
import { useCallback, useEffect, useState } from 'react';
import { API_URLS, type AdminGuideComment } from '@whol/contracts';
import { apiData, csrfToken } from '../guides/guide-api';

function stamp(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

/** 가이드 최근 댓글과 숨김 처리(ADR-015). */
export default function GuideCommentsAdmin() {
  const [comments, setComments] = useState<AdminGuideComment[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch(API_URLS.admin.guideComments, { credentials: 'include' });
      setComments((await apiData<{ comments: AdminGuideComment[] }>(response)).comments);
      setError('');
    } catch {
      setError('댓글을 불러오지 못했어요.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(comment: AdminGuideComment) {
    setBusy(comment.id);
    try {
      const token = await csrfToken();
      if (!token) return setError('다시 로그인해 주세요.');
      const response = await fetch(API_URLS.admin.guideCommentHidden(comment.id), {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': token },
        credentials: 'include',
        body: JSON.stringify({ hidden: !comment.hidden }),
      });
      if (!response.ok) return setError('처리하지 못했어요.');
      await load();
    } catch {
      setError('처리하지 못했어요.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="admin-section" aria-labelledby="admin-guide-comments">
      <h2 id="admin-guide-comments">가이드 댓글</h2>
      <div className="list-card">
        <h3>최근 댓글 50개</h3>
        {error && (
          <p className="admin-empty" role="alert">
            {error}
          </p>
        )}
        {comments === null ? (
          !error && <p className="admin-empty">불러오는 중이에요...</p>
        ) : comments.length ? (
          <ul>
            {comments.map((comment) => (
              <li key={comment.id} className={comment.hidden ? 'admin-comment-hidden' : undefined}>
                <span>
                  <a href={`/guides/${comment.guideSlug}#comments`}>{comment.guideSlug}</a> ·{' '}
                  <b>{comment.nickname ?? '닉네임 없음'}</b> {comment.body}
                </span>
                <span className="admin-comment-side">
                  <time>{stamp(comment.createdAt)}</time>
                  <button
                    type="button"
                    disabled={busy === comment.id}
                    onClick={() => void toggle(comment)}
                  >
                    {comment.hidden ? '숨김 해제' : '숨기기'}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="admin-empty">아직 없어요.</p>
        )}
      </div>
    </section>
  );
}
