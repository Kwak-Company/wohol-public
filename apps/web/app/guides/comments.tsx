'use client';
import { useCallback, useEffect, useId, useState } from 'react';
import {
  API_URLS,
  GUIDE_COMMENT_MAX_LENGTH,
  type ErrorResponse,
  type GuideComment,
  type GuideComments,
  type SuccessResponse,
} from '@whol/contracts';
import { apiData, csrfToken, formatCount } from './guide-api';

type Viewer =
  | { kind: 'checking' }
  | { kind: 'guest' }
  | { kind: 'member'; nickname: string | null };

const PLACEHOLDER = {
  hidden: '운영자가 숨긴 댓글입니다.',
  withdrawn: '탈퇴한 회원의 댓글입니다.',
} as const;

function stamp(iso: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

export default function Comments({ slug }: { slug: string }) {
  const [list, setList] = useState<GuideComments | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [viewer, setViewer] = useState<Viewer>({ kind: 'checking' });
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState<string | null>(null);
  const inputId = useId();
  const loginUrl = `${API_URLS.auth.kakaoStart}?returnTo=${encodeURIComponent(`/guides/${slug}#comments`)}`;

  const load = useCallback(async () => {
    try {
      const response = await fetch(API_URLS.guides.comments(slug), { credentials: 'include' });
      setList(await apiData<GuideComments>(response));
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, [slug]);

  useEffect(() => {
    void load();
    (async () => {
      try {
        const response = await fetch(API_URLS.users.me, { credentials: 'include' });
        if (!response.ok) return setViewer({ kind: 'guest' });
        const me = (await response.json()) as SuccessResponse<{ nickname: string | null }>;
        setViewer({ kind: 'member', nickname: me.data.nickname });
      } catch {
        setViewer({ kind: 'guest' });
      }
    })();
  }, [load]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = body.trim();
    if (!text) return setError('내용을 입력해 주세요.');
    setSending(true);
    setError('');
    try {
      const token = await csrfToken();
      if (!token) {
        location.href = loginUrl;
        return;
      }
      const response = await fetch(API_URLS.guides.comments(slug), {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': token },
        credentials: 'include',
        body: JSON.stringify({ body: text }),
      });
      if (response.status === 401) {
        location.href = loginUrl;
        return;
      }
      if (!response.ok) {
        const result = (await response.json()) as ErrorResponse;
        setError(
          response.status === 429
            ? '잠시 후 다시 시도해 주세요.'
            : result.error?.code === 'NICKNAME_REQUIRED'
              ? '닉네임을 먼저 정해 주세요.'
              : '댓글을 올리지 못했어요.',
        );
        return;
      }
      setBody('');
      await load();
    } catch {
      setError('댓글을 올리지 못했어요.');
    } finally {
      setSending(false);
    }
  }

  async function remove(comment: GuideComment) {
    setError('');
    try {
      const token = await csrfToken();
      if (!token) return setError('다시 로그인해 주세요.');
      const response = await fetch(API_URLS.guides.commentById(slug, comment.id), {
        method: 'DELETE',
        headers: { 'x-csrf-token': token },
        credentials: 'include',
      });
      if (!response.ok && response.status !== 404) return setError('댓글을 지우지 못했어요.');
      setConfirming(null);
      await load();
    } catch {
      setError('댓글을 지우지 못했어요.');
    }
  }

  return (
    <section id="comments" className="guide-comments" aria-labelledby="guide-comments-title">
      <h2 id="guide-comments-title">
        댓글{list ? <span className="guide-comments-count"> {formatCount(list.total)}</span> : null}
      </h2>

      {loadError ? (
        <p className="guide-comments-empty">
          댓글을 불러오지 못했어요.{' '}
          <button type="button" className="guide-text-button" onClick={() => void load()}>
            다시 시도
          </button>
        </p>
      ) : !list ? (
        <p className="guide-comments-empty">불러오는 중이에요...</p>
      ) : list.comments.length === 0 ? (
        <p className="guide-comments-empty">첫 댓글을 남겨 주세요.</p>
      ) : (
        <ol className="guide-comment-list">
          {list.comments.map((comment) => (
            <li key={comment.id} className={comment.state !== 'visible' ? 'is-muted' : undefined}>
              <div className="guide-comment-head">
                <b>{comment.nickname ?? '알 수 없음'}</b>
                <time dateTime={comment.createdAt}>{stamp(comment.createdAt)}</time>
                {comment.mine &&
                  (confirming === comment.id ? (
                    <span className="guide-comment-confirm">
                      지울까요?
                      <button type="button" onClick={() => void remove(comment)}>
                        삭제
                      </button>
                      <button type="button" onClick={() => setConfirming(null)}>
                        취소
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="guide-text-button"
                      onClick={() => setConfirming(comment.id)}
                    >
                      삭제
                    </button>
                  ))}
              </div>
              <p>{comment.state === 'visible' ? comment.body : PLACEHOLDER[comment.state]}</p>
            </li>
          ))}
        </ol>
      )}

      {viewer.kind === 'guest' && (
        <p className="guide-comment-gate">
          댓글은 로그인한 회원만 쓸 수 있어요. <a href={loginUrl}>카카오로 로그인</a>
        </p>
      )}
      {viewer.kind === 'member' && !viewer.nickname && (
        <p className="guide-comment-gate">
          댓글에는 닉네임이 보여요. <a href="/account">마이페이지에서 닉네임 정하기</a>
        </p>
      )}
      {viewer.kind === 'member' && viewer.nickname && (
        <form className="guide-comment-form" onSubmit={submit}>
          <label htmlFor={inputId}>
            <b>{viewer.nickname}</b>(으)로 댓글 쓰기
          </label>
          <textarea
            id={inputId}
            className="field-textarea"
            value={body}
            maxLength={GUIDE_COMMENT_MAX_LENGTH}
            onChange={(event) => setBody(event.target.value)}
            placeholder="궁금한 점이나 경험을 나눠 주세요. 개인정보(연락처·실명)는 적지 마세요."
            aria-invalid={Boolean(error)}
            aria-describedby={`${inputId}-hint`}
          />
          <div className="guide-comment-actions">
            <span id={`${inputId}-hint`}>
              {body.length}/{GUIDE_COMMENT_MAX_LENGTH}
            </span>
            <button className="submit" type="submit" disabled={sending}>
              {sending ? '올리는 중...' : '댓글 올리기'}
            </button>
          </div>
        </form>
      )}
      <p className="form-message" role="alert">
        {error}
      </p>
    </section>
  );
}
