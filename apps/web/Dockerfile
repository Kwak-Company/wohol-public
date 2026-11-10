# syntax=docker/dockerfile:1
# 빌드 컨텍스트는 저장소 루트입니다: docker build -f apps/web/Dockerfile .
FROM node:24-bookworm-slim AS build
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    CI=true \
    NEXT_TELEMETRY_DISABLED=1
RUN corepack enable && corepack prepare pnpm@11.19.0 --activate
WORKDIR /repo

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter "web..."

COPY packages/contracts packages/contracts
COPY apps/web apps/web
# public 폴더가 없어도 이후 COPY가 실패하지 않게 보장한다.
RUN mkdir -p apps/web/public
# next.config.ts의 rewrites 목적지는 빌드 시점에 고정된다.
ARG API_INTERNAL_ORIGIN=http://api:3001
ENV API_INTERNAL_ORIGIN=$API_INTERNAL_ORIGIN
# NEXT_PUBLIC_* 값은 런타임이 아니라 next build 시점에 클라이언트 번들에 굽힌다.
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID=
ENV NEXT_PUBLIC_GA_MEASUREMENT_ID=$NEXT_PUBLIC_GA_MEASUREMENT_ID
RUN pnpm --filter @whol/contracts build && pnpm --filter web build

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    API_INTERNAL_ORIGIN=http://api:3001
WORKDIR /app
# standalone 출력은 저장소 루트를 기준으로 추적되어 apps/web/server.js 로 놓인다.
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
# 홈이 API에 의존하므로 200이 아니라 5xx가 아닌 응답이면 프로세스가 살아 있는 것으로 본다.
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "apps/web/server.js"]
