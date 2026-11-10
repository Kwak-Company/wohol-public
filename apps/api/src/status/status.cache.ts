import { Global, Module } from '@nestjs/common';

/**
 * 공개 현황 집계 결과를 API 프로세스 메모리에 잠깐 보관한다(단일 인스턴스 배포 기준).
 * 사례·성별이 바뀌는 API 쓰기는 커밋 뒤 invalidate()를 불러 바로 비우므로, 회원 저장은 즉시 반영된다.
 * 다른 프로세스에서 도는 CLI(TXT 주입·되돌리기)는 비울 수 없어 TTL이 지나면 반영된다.
 */
export const STATUS_CACHE_TTL_MS = 30_000;
const MAX_ENTRIES = 500;

type Entry = { expiresAt: number; value: Promise<unknown> };

export class PublicStatusCache {
  private readonly entries = new Map<string, Entry>();

  constructor(private readonly ttlMs = STATUS_CACHE_TTL_MS) {}

  async get<T>(key: string, load: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const hit = this.entries.get(key);
    if (hit && hit.expiresAt > now) return hit.value as Promise<T>;
    if (hit) this.entries.delete(key);

    const value = load();
    // 조회를 시작하자마자 넣어 같은 키의 동시 요청이 진행 중인 조회 하나를 함께 기다리게 한다.
    // invalidate()가 이 항목을 지우면, 이후 요청은 쓰기 뒤의 데이터로 새로 조회한다.
    this.entries.set(key, { expiresAt: now + this.ttlMs, value });
    this.evict(now);
    try {
      return await value;
    } catch (error) {
      if (this.entries.get(key)?.value === value) this.entries.delete(key);
      throw error;
    }
  }

  invalidate(): void {
    this.entries.clear();
  }

  /** 커서·날짜 조합으로 키가 많이 생겨도 메모리가 늘지 않게 만료분과 오래된 키부터 지운다. */
  private evict(now: number): void {
    if (this.entries.size <= MAX_ENTRIES) return;
    for (const [key, entry] of this.entries) if (entry.expiresAt <= now) this.entries.delete(key);
    for (const key of this.entries.keys()) {
      if (this.entries.size <= MAX_ENTRIES) break;
      this.entries.delete(key);
    }
  }
}

/** 사례·회원·TXT 주입 모듈이 같은 인스턴스를 받아 쓰기 뒤 캐시를 비울 수 있게 전역으로 둔다. */
@Global()
@Module({
  providers: [{ provide: PublicStatusCache, useFactory: () => new PublicStatusCache() }],
  exports: [PublicStatusCache],
})
export class PublicStatusCacheModule {}
