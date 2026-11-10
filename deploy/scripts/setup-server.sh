#!/usr/bin/env bash
# 서버에서 root로 한 번 실행한다(여러 번 실행해도 안전). 네트워크, 디렉터리, 백업 타이머를 준비한다.
set -euo pipefail

RELEASE_DIR="$(cd "$(dirname "$0")/.." && pwd)"

# edge: 프록시·웹·API. db: API와 PostgreSQL만. db 네트워크는 외부 통신이 없는 internal 이다.
docker network inspect wohol-edge >/dev/null 2>&1 || docker network create wohol-edge
docker network inspect wohol-db >/dev/null 2>&1 || docker network create --internal wohol-db
# dbadmin: DB의 127.0.0.1:5432 게시 전용(운영자 SSM 포트 포워딩). 다른 컨테이너는 붙이지 않는다.
docker network inspect wohol-dbadmin >/dev/null 2>&1 || docker network create wohol-dbadmin

mkdir -p /opt/wohol/env /opt/wohol/state /opt/wohol/releases /var/lib/wohol/data/postgres
chmod 700 /opt/wohol/env

# 일일 논리 백업(ADR-006). 타이머는 서버 재부팅 후에도 남는다.
install -m 0755 "$RELEASE_DIR/scripts/backup.sh" /opt/wohol/backup.sh
install -m 0644 "$RELEASE_DIR/systemd/wohol-backup.service" /etc/systemd/system/wohol-backup.service
install -m 0644 "$RELEASE_DIR/systemd/wohol-backup.timer" /etc/systemd/system/wohol-backup.timer
systemctl daemon-reload
systemctl enable --now wohol-backup.timer

# 운영자 접속은 SSM만 쓴다. SSH 데몬은 꺼서 이중으로 막는다.
systemctl disable --now sshd 2>/dev/null || true

echo "server setup complete"
