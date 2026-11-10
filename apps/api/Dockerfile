# syntax=docker/dockerfile:1
# 빌드 컨텍스트는 저장소 루트입니다: docker build -f apps/api/Dockerfile .
FROM node:24-bookworm-slim AS build
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=true \
    CHECKPOINT_DISABLE=1
RUN corepack enable && corepack prepare pnpm@11.19.0 --activate
# Prisma는 설치 시점의 OpenSSL 버전에 맞는 엔진 바이너리를 내려받는다. 런타임 이미지와 같은
# 버전을 감지하도록 빌드 단계에도 openssl을 둔다(배포 시 DB 네트워크는 외부 통신이 불가능하다).
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /repo

# 의존성 계층: 매니페스트만 복사해 소스 변경 시 설치 캐시를 재사용한다.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter "api..."

COPY packages/contracts packages/contracts
COPY apps/api apps/api
# prisma generate와 tsc가 build 스크립트에서 함께 실행된다.
RUN pnpm --filter @whol/contracts build && pnpm --filter api build

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=3001 \
    CHECKPOINT_DISABLE=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=1
WORKDIR /repo/apps/api
# Prisma 마이그레이션 엔진이 OpenSSL 버전을 감지하는 데 필요하다.
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
# 마이그레이션(scripts/migrate.cjs)이 prisma CLI를 쓰므로 워크스페이스 의존성 트리를 그대로 가져온다.
COPY --from=build --chown=node:node /repo /repo
USER node
EXPOSE 3001
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3001/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "dist/main.js"]
