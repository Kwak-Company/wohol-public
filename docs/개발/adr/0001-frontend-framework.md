# ADR-001: 프론트엔드에 Next.js 사용

**상태:** 채택
**날짜:** 2026-09-23

## 맥락

워홀닷컴은 한국 사용자가 워킹홀리데이 정보를 검색해 방문하는 흐름이 중요합니다. 백엔드는 별도 NestJS API를 사용합니다.

## 결정

프론트엔드는 Next.js App Router와 TypeScript를 사용합니다. 공개 정보 페이지는 정적 생성 또는 서버 렌더링을 우선 검토합니다. 로그인 후 화면은 필요에 따라 클라이언트 렌더링을 사용합니다.

## 이유

검색 엔진은 JavaScript를 실행할 수 있지만, 처음 받은 HTML에 내용이 있는 페이지는 크롤러가 내용을 읽기 쉽습니다. Next.js는 정적 생성·서버 렌더링, 페이지별 메타데이터, sitemap·robots 설정을 한 프레임워크에서 제공합니다. 공개 페이지는 내용이 빌드 시 확정되면 정적 생성하고, 요청 시점의 데이터가 필요할 때만 서버 렌더링합니다. 이 선택만으로 검색 순위가 보장되지는 않습니다.

## 대안과 비용

React + Vite도 서버 렌더링과 사전 렌더링이 가능합니다. Vite의 직접 SSR API는 저수준이므로 앱에서 사용할 때는 React Router 프레임워크 모드 같은 상위 도구를 함께 선택하는 편이 적절합니다. React Router는 일부 경로만 사전 렌더링할 수도 있습니다. 공개 페이지 수가 적고 빌드 시 내용이 확정된다면 이 방식으로도 검색에 필요한 HTML을 제공할 수 있습니다.

기본적인 Vite SPA는 Next.js보다 개발·정적 배포 구성이 단순합니다. 그러나 공개 페이지의 렌더링, 메타데이터와 경로별 데이터 로딩을 추가하면 초기 단순성의 일부가 사라집니다. Next.js는 이 기능을 통합해서 제공하는 대신 프론트엔드 서버의 배포와 캐시·서버/클라이언트 경계를 관리해야 합니다. NestJS는 비즈니스 API를 맡고 Next.js는 페이지 렌더링을 맡도록 역할을 구분합니다.

## 참고

- [Google Search Central: JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- [Next.js: Metadata and OG images](https://nextjs.org/docs/app/getting-started/metadata-and-og-images)
- [Vite: Server-Side Rendering](https://vite.dev/guide/ssr)
- [React Router: Rendering Strategies](https://reactrouter.com/start/framework/rendering)
