DROP INDEX users_nickname_key;
CREATE UNIQUE INDEX users_nickname_active_key ON users (nickname) WHERE deleted_at IS NULL;
