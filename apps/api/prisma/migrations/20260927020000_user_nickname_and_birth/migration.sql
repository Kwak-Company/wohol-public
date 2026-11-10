ALTER TABLE users ADD COLUMN nickname varchar(20);
ALTER TABLE users ADD CONSTRAINT users_nickname_format_check
  CHECK (nickname IS NULL OR (char_length(nickname) BETWEEN 2 AND 20 AND nickname ~ '^[a-zA-Z0-9가-힣_]+$'));
CREATE UNIQUE INDEX users_nickname_key ON users (nickname);

ALTER TABLE users ADD COLUMN birth_year integer;
ALTER TABLE users ADD COLUMN birth_month integer;
ALTER TABLE users ADD COLUMN birth_day integer;
ALTER TABLE users ADD CONSTRAINT users_birth_year_check CHECK (birth_year IS NULL OR birth_year BETWEEN 1900 AND 2100);
ALTER TABLE users ADD CONSTRAINT users_birth_month_check CHECK (birth_month IS NULL OR birth_month BETWEEN 1 AND 12);
ALTER TABLE users ADD CONSTRAINT users_birth_day_check CHECK (birth_day IS NULL OR birth_day BETWEEN 1 AND 31);
