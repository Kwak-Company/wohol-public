-- 관리자 API 키(ADR-014). 키 원본은 저장하지 않고 SHA-256 해시만 둔다.
CREATE TABLE admin_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  key_prefix text NOT NULL,
  key_hash bytea NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
CREATE INDEX admin_api_keys_user_idx ON admin_api_keys (user_id);

-- 어떤 키로 확정한 배치인지 남긴다. 키가 새면 이 값과 confirmed_at으로 롤백 범위를 찾는다(운영 런북).
-- 쿠키 로그인이나 import CLI로 확정한 배치는 NULL이다.
ALTER TABLE txt_import_batches ADD COLUMN confirmed_by_key_id uuid REFERENCES admin_api_keys(id);
CREATE INDEX txt_import_batches_key_idx ON txt_import_batches (confirmed_by_key_id);

-- API 런타임 계정은 키를 읽고 마지막 사용 시각만 바꿀 수 있다. 발급·폐기는 운영 계정의 CLI로만 한다.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'wohol_app') THEN
    REVOKE ALL ON admin_api_keys FROM wohol_app;
    GRANT SELECT ON admin_api_keys TO wohol_app;
    GRANT UPDATE (last_used_at) ON admin_api_keys TO wohol_app;
  END IF;
END $$;
