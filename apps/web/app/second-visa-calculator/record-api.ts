// 계산기 회원 기록 API 호출(docs/개발/backend/API_AND_DATA_CONTRACT.md "세컨 비자 계산기 기록 경로").
import {
  API_URLS,
  type CalculatorRecord as ServerRecord,
  type CalculatorRecordResponse,
  type CalculatorRecordWrite,
  type ErrorResponse,
  type SuccessResponse,
} from '@whol/contracts';
import { csrfToken } from '../guides/guide-api';

const URL = API_URLS.secondVisaCalculator.record;

/** 요청 실패. status 0은 네트워크 오류다. */
export class RecordApiError extends Error {
  constructor(readonly status: number) {
    super(`calculator record request failed (${status})`);
  }
}

async function data<T>(response: Response): Promise<T> {
  if (!response.ok) throw new RecordApiError(response.status);
  const body = (await response.json()) as SuccessResponse<T> | ErrorResponse;
  if (!body.success) throw new RecordApiError(response.status);
  return body.data;
}

async function send(input: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(input, { ...init, credentials: 'include', cache: 'no-store' });
  } catch {
    throw new RecordApiError(0);
  }
}

/** 로그인하지 않았으면 'signed-out', 기록이 없으면 null */
export async function getRecord(): Promise<ServerRecord | null | 'signed-out'> {
  const response = await send(URL, { method: 'GET' });
  if (response.status === 401) return 'signed-out';
  return (await data<CalculatorRecordResponse>(response)).record;
}

// CSRF 토큰은 쿠키와 짝이 맞는 동안 다시 쓸 수 있다. 화면을 떠날 때 저장을 한 번의 요청으로
// 보낼 수 있도록 받아 둔다. 거부(403)되면 새로 받아 한 번 더 보낸다.
// 받는 중인 요청을 함께 기다려 토큰(과 쿠키)이 엇갈리지 않게 한다.
let cachedToken: Promise<string | null> | null = null;

async function token(fresh = false): Promise<string> {
  if (!cachedToken || fresh) cachedToken = csrfToken().catch(() => null);
  const value = await cachedToken;
  if (!value) {
    cachedToken = null;
    throw new RecordApiError(401);
  }
  return value;
}

/** 쓰기 요청 전에 CSRF 토큰을 받아 둔다. 실패해도 저장할 때 다시 받는다. */
export function prepareWrites(): void {
  void token().catch(() => undefined);
}

async function write(init: RequestInit & { headers: Record<string, string> }): Promise<Response> {
  let response = await send(URL, {
    ...init,
    headers: { ...init.headers, 'x-csrf-token': await token() },
  });
  if (response.status === 403) {
    response = await send(URL, {
      ...init,
      headers: { ...init.headers, 'x-csrf-token': await token(true) },
    });
  }
  return response;
}

/** keepalive: 화면을 떠나는 중에도 요청이 끝까지 가도록 한다(본문 64KB 이하, 계약상 16KB 이하) */
export async function putRecord(
  body: CalculatorRecordWrite,
  { keepalive = false } = {},
): Promise<ServerRecord> {
  const response = await write({
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    keepalive,
  });
  return (await data<{ record: ServerRecord }>(response)).record;
}

export async function deleteRecord(): Promise<void> {
  const response = await write({ method: 'DELETE', headers: {} });
  if (!response.ok) throw new RecordApiError(response.status);
}
