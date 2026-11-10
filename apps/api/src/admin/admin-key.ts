import { randomBytes } from 'node:crypto';
import { tokenHash } from '../auth/auth.service';

// 관리자 API 키(ADR-014). 원본은 발급 때 한 번만 보여주고 DB에는 SHA-256 해시만 둔다.
export const ADMIN_KEY_PREFIX = 'whk_';
export const ADMIN_KEY_PATTERN = /^whk_[A-Za-z0-9_-]{43}$/;
const DISPLAY_PREFIX_LENGTH = 12;

export function newAdminKey() {
  const key = `${ADMIN_KEY_PREFIX}${randomBytes(32).toString('base64url')}`;
  return { key, prefix: key.slice(0, DISPLAY_PREFIX_LENGTH), hash: tokenHash(key) };
}

export const adminKeyHash = (key: string) => tokenHash(key);

/** `Authorization: Bearer <key>` 헤더에서 키를 꺼낸다. 헤더가 없으면 undefined. */
export function bearerKey(header: string | undefined): string | undefined | null {
  if (header === undefined) return undefined;
  const match = /^Bearer ([^\s]+)$/.exec(header.trim());
  return match ? match[1] : null;
}
