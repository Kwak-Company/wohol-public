import { CanActivate, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { isIPv4 } from 'node:net';
import { AppError } from './errors';

/**
 * 단일 인스턴스 배포(EC2 한 대) 기준의 메모리 내 고정 윈도 rate limit이다.
 * 여러 인스턴스로 수평 확장하면 인스턴스별로 따로 계산되므로 공유 저장소로 옮겨야 한다.
 */

const RATE_LIMIT = 'rateLimit';
const SKIP_RATE_LIMIT = 'skipRateLimit';

export type RateLimitOptions = {
  limit: number;
  windowMs: number;
  /** true면 Docker 내부망·루프백에서 온 요청(웹 서버의 서버 렌더링 호출)은 세지 않는다. */
  skipInternal?: boolean;
};

/** 컨트롤러·핸들러에 붙여 기본값 대신 쓸 제한을 지정한다. */
export const RateLimit = (
  limit: number,
  windowMs: number,
  options: Pick<RateLimitOptions, 'skipInternal'> = {},
) => SetMetadata(RATE_LIMIT, { limit, windowMs, ...options } satisfies RateLimitOptions);

/** 컨테이너 안에서만 오는 트래픽(헬스체크)처럼 IP별 제한이 의미 없는 곳에 붙인다. */
export const SkipRateLimit = () => SetMetadata(SKIP_RATE_LIMIT, true);

/**
 * 사설 대역·루프백 주소인지 판단한다. 외부 접속자는 반드시 Caddy를 거치고, Caddy가 넣은
 * X-Forwarded-For를 `trust proxy 1`로 읽어 req.ip가 공인 주소가 된다. Caddy를 거치지 않는
 * 요청(웹 컨테이너가 `http://api:3001`로 직접 부르는 호출)만 Docker 내부 주소로 보인다.
 */
export function isInternalAddress(ip: string | undefined): boolean {
  if (!ip) return false;
  const address = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  if (isIPv4(address)) {
    const [a, b] = address.split('.').map(Number);
    return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  }
  const lower = address.toLowerCase();
  return lower === '::1' || /^f[cd][0-9a-f]{2}:/.test(lower);
}

const DEFAULT: RateLimitOptions = { limit: 120, windowMs: 60_000 };
const SWEEP_INTERVAL_MS = 5 * 60_000;

type Bucket = { count: number; resetAt: number };

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();
  private lastSweep = Date.now();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_RATE_LIMIT, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) return true;

    const { limit, windowMs, skipInternal } =
      this.reflector.getAllAndOverride<RateLimitOptions>(RATE_LIMIT, [
        context.getHandler(),
        context.getClass(),
      ]) ?? DEFAULT;

    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();
    if (skipInternal && isInternalAddress(req.ip)) return true;
    const now = Date.now();
    this.sweep(now);

    const key = `${req.ip}:${context.getClass().name}.${context.getHandler().name}`;
    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      this.buckets.set(key, bucket);
    }
    bucket.count += 1;

    res.set('RateLimit-Limit', String(limit));
    res.set('RateLimit-Remaining', String(Math.max(0, limit - bucket.count)));
    if (bucket.count > limit) {
      res.set('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      throw new AppError('RATE_LIMITED', 429, 'Too many requests, please try again later');
    }
    return true;
  }

  /** 재방문 없는 IP의 만료된 버킷을 주기적으로 비워 메모리가 무한히 늘지 않게 한다. */
  private sweep(now: number): void {
    if (now - this.lastSweep < SWEEP_INTERVAL_MS) return;
    this.lastSweep = now;
    for (const [key, bucket] of this.buckets) if (bucket.resetAt <= now) this.buckets.delete(key);
  }
}
