-- 방별 체크포인트를 "앞부분 메시지 수"에서 "마지막으로 처리한 메시지 시각"으로 바꾼다(ADR-0012).
-- 기존 배치는 값이 없으며, 다음 주입에서 운영자가 since로 시작 시각을 한 번 지정한다.
ALTER TABLE txt_import_batches
  ADD COLUMN checkpoint_message_at char(16) NULL,
  ADD COLUMN checkpoint_minute_count integer NULL,
  ADD COLUMN checkpoint_minute_sha256 char(64) NULL,
  ADD COLUMN since_message_at char(16) NULL,
  ADD CONSTRAINT txt_import_batches_checkpoint_check CHECK (
    (checkpoint_message_at IS NULL AND checkpoint_minute_count IS NULL AND checkpoint_minute_sha256 IS NULL)
    OR (checkpoint_message_at IS NOT NULL AND checkpoint_minute_count > 0 AND checkpoint_minute_sha256 IS NOT NULL)
  );
