-- 가이드 조회수와 회원 댓글(ADR-015). 가이드 본문은 웹 저장소 Markdown이며 여기서는 slug로만 가리킨다.
CREATE TABLE guide_view_daily (
  guide_slug varchar(80) NOT NULL CHECK (guide_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  view_on date NOT NULL,
  visitor_key bytea NOT NULL CHECK (octet_length(visitor_key) = 32),
  PRIMARY KEY (guide_slug, view_on, visitor_key)
);

CREATE TABLE guide_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guide_slug varchar(80) NOT NULL CHECK (guide_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  user_id uuid NOT NULL REFERENCES users(id),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz NULL,
  hidden_at timestamptz NULL,
  hidden_by uuid NULL REFERENCES users(id),
  CHECK ((hidden_at IS NULL) = (hidden_by IS NULL))
);
CREATE INDEX guide_comments_slug_created_idx ON guide_comments(guide_slug, created_at) WHERE deleted_at IS NULL;
CREATE INDEX guide_comments_created_idx ON guide_comments(created_at);
