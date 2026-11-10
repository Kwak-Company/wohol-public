-- 세컨 비자 근무일 계산기 회원 기록(PRD-second-visa-calculator F5). 회원당 1행이며 입력값만 저장한다.
-- 계산 결과는 규칙이 바뀌면 달라져야 하므로 저장하지 않는다. 회원 탈퇴(소프트 삭제)는 서비스가 같은 트랜잭션에서 이 행을 지우고,
-- users 행이 실제로 삭제되면 외래 키가 함께 지운다.
CREATE TABLE second_visa_calculator_records (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  format_version integer NOT NULL CHECK (format_version > 0),
  input jsonb NOT NULL CHECK (jsonb_typeof(input) = 'object' AND octet_length(input::text) <= 32768),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
