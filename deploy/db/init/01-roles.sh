#!/bin/bash
# 데이터 디렉터리가 비어 있을 때 최초 1회만 실행된다. 계정 두 개를 분리한다(EC2_SECURITY.md).
#   wohol_migrator: DDL 권한. 마이그레이션 전용, 데이터베이스와 public 스키마 소유자
#   wohol_app:      DML(SELECT/INSERT/UPDATE/DELETE)만. API가 런타임에 사용
# 비밀번호는 환경 변수로만 받고 스크립트나 로그에 남기지 않는다.
set -euo pipefail

: "${POSTGRES_DB:?}" "${DB_APP_PASSWORD:?}" "${DB_MIGRATOR_PASSWORD:?}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_pw="$DB_APP_PASSWORD" -v migrator_pw="$DB_MIGRATOR_PASSWORD" -v db="$POSTGRES_DB" <<'SQL'
CREATE ROLE wohol_migrator LOGIN PASSWORD :'migrator_pw';
CREATE ROLE wohol_app LOGIN PASSWORD :'app_pw';

ALTER DATABASE :"db" OWNER TO wohol_migrator;
REVOKE ALL ON DATABASE :"db" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"db" TO wohol_app;

ALTER SCHEMA public OWNER TO wohol_migrator;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO wohol_app;

-- 마이그레이션 계정이 앞으로 만드는 테이블·시퀀스에 앱 계정의 최소 권한을 자동 부여한다.
ALTER DEFAULT PRIVILEGES FOR ROLE wohol_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO wohol_app;
ALTER DEFAULT PRIVILEGES FOR ROLE wohol_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO wohol_app;
SQL
