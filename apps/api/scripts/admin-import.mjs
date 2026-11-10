#!/usr/bin/env node
/* global process, fetch, console */
// 운영 API에 TXT 주입·통계 조회를 요청한다. DB 터널이 필요 없다.
// 인증: 관리자 API 키(ADR-014)가 있으면 키를 쓴다. 환경 변수 WOHOL_ADMIN_KEY 또는
//       ~/.wohol-admin-key 파일(권한 600, 경로는 WOHOL_ADMIN_KEY_FILE로 변경)에서 읽는다.
//       키가 없으면 예전처럼 관리자 로그인 쿠키를 쓴다(setup 필요).
// 사용: node scripts/admin-import.mjs setup --access <wh_access> --refresh <wh_refresh>   (쿠키 방식만)
//       node scripts/admin-import.mjs stats
//       node scripts/admin-import.mjs cases > txt-cases.json   (갱신 대상 TXT 사례 목록)
//       node scripts/admin-import.mjs preview --room 이름 --source 원본.txt --rows 행.jsonl [--since "YYYY-MM-DD HH:mm"]
//       node scripts/admin-import.mjs confirm --room 이름 --source 원본.txt --rows 행.jsonl --batch UUID
import { existsSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const ORIGIN = process.env.WOHOL_ORIGIN || 'https://wohol.co.kr';
const JAR = process.env.WOHOL_ADMIN_COOKIES || join(homedir(), '.wohol-admin.json');
const KEY_FILE = process.env.WOHOL_ADMIN_KEY_FILE || join(homedir(), '.wohol-admin-key');

function adminKey() {
  if (process.env.WOHOL_ADMIN_KEY) return process.env.WOHOL_ADMIN_KEY.trim();
  if (existsSync(KEY_FILE)) return readFileSync(KEY_FILE, 'utf8').trim() || undefined;
  return undefined;
}

const [command, ...args] = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(`--${name}`);
  return index < 0 ? undefined : args[index + 1];
};

function loadJar() {
  if (!existsSync(JAR)) throw Error(`쿠키 파일이 없습니다. 먼저 setup을 실행하세요: ${JAR}`);
  return JSON.parse(readFileSync(JAR, 'utf8'));
}
function saveJar(jar) {
  writeFileSync(JAR, JSON.stringify(jar), { mode: 0o600 });
  try {
    chmodSync(JAR, 0o600);
  } catch {
    /* Windows */
  }
}
const cookieHeader = (jar) =>
  Object.entries(jar)
    .filter(([, value]) => value)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
function absorb(jar, response) {
  for (const line of response.headers.getSetCookie?.() ?? []) {
    const [pair] = line.split(';');
    const index = pair.indexOf('=');
    if (index > 0) jar[pair.slice(0, index).trim()] = pair.slice(index + 1).trim();
  }
}
async function call(jar, method, path, { body, csrf } = {}) {
  const response = await fetch(`${ORIGIN}${path}`, {
    method,
    headers: {
      cookie: cookieHeader(jar),
      origin: ORIGIN,
      ...(csrf ? { 'x-csrf-token': csrf } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  absorb(jar, response);
  return response;
}
async function csrfToken(jar) {
  const response = await call(jar, 'GET', '/api/v1/auth/csrf');
  if (!response.ok)
    throw Error(
      `CSRF 토큰을 받지 못했습니다 (${response.status}). 쿠키가 만료됐다면 setup을 다시 하세요.`,
    );
  return (await response.json()).data.token;
}
async function rotate(jar) {
  const response = await call(jar, 'POST', '/api/v1/auth/refresh', { csrf: await csrfToken(jar) });
  if (response.status !== 204)
    throw Error(
      `세션 갱신 실패 (${response.status}). 브라우저에서 다시 로그인해 쿠키를 새로 등록하세요.`,
    );
  saveJar(jar);
}
const read = (name) => {
  const file = option(name);
  if (!file) throw Error(`--${name} 필요`);
  return readFileSync(file, 'utf8');
};

/** 키 방식: 쿠키·CSRF 없이 Authorization 헤더만 붙인다. */
function keyClient(key) {
  return async (method, path, body) =>
    fetch(`${ORIGIN}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${key}`,
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
}

/** 쿠키 방식: 갱신 쿠키를 굴려 접근 쿠키를 새로 유지하고, 쓰기에는 CSRF 토큰을 붙인다. */
async function cookieClient() {
  const jar = loadJar();
  await rotate(jar);
  return async (method, path, body) =>
    call(jar, method, path, method === 'GET' ? {} : { body, csrf: await csrfToken(jar) });
}

async function main() {
  if (command === 'setup') {
    const access = option('access');
    const refresh = option('refresh');
    if (!access || !refresh)
      throw Error('--access 와 --refresh 필요 (브라우저 개발자도구 > Application > Cookies)');
    saveJar({ wh_access: access, wh_refresh: refresh });
    console.log(`저장했습니다: ${JAR}`);
    return;
  }
  if (!['stats', 'cases', 'preview', 'confirm'].includes(command))
    throw Error('명령: setup | stats | cases | preview | confirm');
  const key = adminKey();
  const request = key ? keyClient(key) : await cookieClient();
  if (command === 'stats') {
    const response = await request('GET', '/api/v1/admin/stats');
    console.log(JSON.stringify(await response.json(), null, 2));
    return;
  }
  if (command === 'cases') {
    const response = await request('GET', '/api/v1/admin/imports/cases');
    const result = await response.json();
    console.log(JSON.stringify(result.success ? result.data : result, null, 2));
    if (!response.ok) process.exitCode = 1;
    return;
  }
  if (command === 'preview' || command === 'confirm') {
    const body = { room: option('room'), source: read('source'), rows: read('rows') };
    if (command === 'preview' && option('since')) body.since = option('since');
    if (!body.room) throw Error('--room 필요');
    if (command === 'confirm') {
      body.batch = option('batch');
      if (!body.batch) throw Error('--batch 필요');
    }
    const response = await request('POST', `/api/v1/admin/imports/${command}`, body);
    const result = await response.json();
    console.log(JSON.stringify(result.success ? result.data : result, null, 2));
    if (!response.ok) process.exitCode = 1;
    return;
  }
  throw Error('명령: setup | stats | cases | preview | confirm');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
