# ADR-010: 방문자 수 집계에 Google Analytics 4 사용

**상태:** 채택
**날짜:** 2026-09-27

## 맥락

로그인 여부와 무관하게 사이트 전체의 일간·월간 방문자 수를 확인할 방법이 없었다. 현재 스키마에는 방문·활동 이벤트를 남기는 테이블이 없고, 배포 구조(ADR-009)도 DB 포트를 공개하지 않으므로 자체 이벤트 적재 후 Grafana로 조회하는 방식은 비용 대비 과하다. 민감정보 유출 우려는 이번 결정에서 고려 대상이 아니다.

## 결정

`apps/web`에 GA4를 붙인다. Next.js 공식 통합 패키지 `@next/third-parties`의 `GoogleAnalytics` 컴포넌트를 `app/layout.tsx`에서 사용하고, 측정 ID는 `NEXT_PUBLIC_GA_MEASUREMENT_ID` 환경 변수로 주입한다. 이 값은 클라이언트에 노출되는 공개 식별자이므로 `.env.example`에 평문으로 둔다. 값이 비어 있으면(로컬 기본값) 컴포넌트를 렌더링하지 않아 개발 중 이벤트가 실제 속성에 섞이지 않게 한다.

## 이유와 영향

GA4는 쿠키 기반 `client_id`로 방문자를 식별해 로그인 여부와 무관하게 집계하고, 일간·월간 활성 사용자 리포트를 기본 제공해 별도 개발 없이 목적을 충족한다. 무료이며 인프라 추가가 없다. 반면 쿠키/스크립트 차단 환경에서는 과소·과대집계가 발생할 수 있고, 데이터는 Google로 전송된다.

`NEXT_PUBLIC_*` 값은 컨테이너 런타임이 아니라 `next build` 시점에 클라이언트 번들에 굽힌다. 이 프로젝트의 이미지 빌드는 GitHub Actions에서 일어나므로(`render-env.sh`가 만드는 서버의 `web.env`는 여기에 영향을 주지 못한다), 측정 ID는 SSM Parameter Store가 아니라 **GitHub Actions 저장소 변수(`vars.NEXT_PUBLIC_GA_MEASUREMENT_ID`)**로 두고 이미지 빌드 스텝에서 `--build-arg`로 주입한다(`apps/web/Dockerfile`, `.github/workflows/deploy.yml`). 이 값은 어차피 모든 방문자의 브라우저로 그대로 나가는 공개 식별자이므로 비밀로 다룰 이유가 없고, 덕분에 ADR-006이 의도적으로 최소 권한으로 남겨둔 배포 CI 역할(`wohol-github-deploy`)에 SSM 읽기 권한을 추가하는 IAM 변경도 필요 없다.

## 대안

- **Microsoft Clarity**: 히트맵·세션 리플레이에 강점이 있으나 표준 DAU/MAU 리포트가 없어 이번 목적엔 약함. 필요해지면 GA4와 함께 추가할 수 있다.
- **자체 이벤트 테이블 + Grafana**: 로그인 사용자 기준 지표까지 함께 볼 수 있으나, 비로그인 방문자 집계와 표준 리포트를 직접 구현해야 해 초기 목적엔 과하다.
- **Cloudflare Web Analytics**: 쿠키 없이 무료로 제공되나, 현재 DNS가 가비아 직결이라 Cloudflare를 프록시로 앞단에 두는 인프라 변경이 선행돼야 한다.
