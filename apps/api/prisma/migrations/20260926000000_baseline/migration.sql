CREATE TABLE schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), gender text CHECK (gender IN ('male','female')), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE user_oauth_accounts (user_id uuid NOT NULL REFERENCES users(id), provider text NOT NULL CHECK (provider='kakao'), provider_subject text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(provider,provider_subject), UNIQUE(user_id,provider));
CREATE TABLE auth_refresh_tokens (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), family_id uuid NOT NULL, token_hash bytea NOT NULL UNIQUE, issued_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, used_at timestamptz, revoked_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX auth_refresh_user_idx ON auth_refresh_tokens(user_id,revoked_at);
CREATE INDEX auth_refresh_family_idx ON auth_refresh_tokens(family_id);

CREATE TABLE visa_cases (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source text NOT NULL CHECK(source IN ('member','txt')),
 owner_user_id uuid REFERENCES users(id), visa_stage integer NOT NULL CHECK(visa_stage IN (1,2,3)),
 applied_on date NOT NULL, medical_work_planned boolean NOT NULL, status text NOT NULL CHECK(status IN ('pending','approved')),
 approved_on date, last_pending_confirmed_on date,
 job_confirmed boolean, job_start_on date, urgent_request boolean, health_exam_done boolean, additional_documents boolean,
 version integer NOT NULL DEFAULT 1 CHECK(version>0), deleted_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((source='member' AND owner_user_id IS NOT NULL) OR (source='txt' AND owner_user_id IS NULL)),
 CHECK ((status='approved' AND approved_on IS NOT NULL AND last_pending_confirmed_on IS NULL AND approved_on>=applied_on) OR
        (status='pending' AND last_pending_confirmed_on IS NOT NULL AND approved_on IS NULL AND last_pending_confirmed_on>=applied_on)),
 CHECK (job_start_on IS NULL OR job_confirmed IS TRUE)
);
CREATE UNIQUE INDEX visa_member_stage_active_idx ON visa_cases(owner_user_id,visa_stage) WHERE source='member' AND deleted_at IS NULL;
CREATE INDEX visa_cases_source_idx ON visa_cases(source,id);

CREATE TABLE txt_import_batches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source_room_key text NOT NULL,
 source_file_sha256 char(64) NOT NULL, normalized_file_sha256 char(64) NOT NULL,
 previous_batch_id uuid REFERENCES txt_import_batches(id), processed_message_count integer NOT NULL CHECK(processed_message_count>=0),
 canonical_prefix_sha256 char(64) NOT NULL, status text NOT NULL CHECK(status IN ('preview','confirmed')),
 new_count integer NOT NULL DEFAULT 0, update_count integer NOT NULL DEFAULT 0, hold_count integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), confirmed_at timestamptz,
 UNIQUE(source_room_key,source_file_sha256,normalized_file_sha256)
);
CREATE UNIQUE INDEX txt_confirmed_source_idx ON txt_import_batches(source_room_key,source_file_sha256) WHERE status='confirmed';
CREATE INDEX txt_room_confirmed_idx ON txt_import_batches(source_room_key,confirmed_at);
CREATE TABLE txt_import_candidates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), batch_id uuid NOT NULL REFERENCES txt_import_batches(id), row_number integer NOT NULL,
 row_id text NOT NULL, visa_stage integer CHECK(visa_stage IN (1,2,3)), applied_on date, medical_work_planned boolean,
 status text CHECK(status IN ('pending','approved')), approved_on date, last_pending_confirmed_on date,
 job_confirmed boolean, job_start_on date, urgent_request boolean, health_exam_done boolean, additional_documents boolean,
 message_refs text[] NOT NULL, evidence_note text, approval_date_basis text CHECK(approval_date_basis IN ('explicit','message_date')),
 decision text NOT NULL CHECK(decision IN ('new','update','hold')), target_case_id uuid REFERENCES visa_cases(id), target_version integer,
 reason text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(batch_id,row_number), UNIQUE(batch_id,row_id),
 CHECK ((decision='hold' AND reason IS NOT NULL) OR
   (decision IN ('new','update') AND visa_stage IS NOT NULL AND applied_on IS NOT NULL AND medical_work_planned IS NOT NULL AND status IS NOT NULL AND
    ((status='approved' AND approved_on IS NOT NULL AND last_pending_confirmed_on IS NULL) OR (status='pending' AND last_pending_confirmed_on IS NOT NULL AND approved_on IS NULL)))),
 CHECK ((decision='update' AND target_case_id IS NOT NULL) OR decision<>'update'),
 CHECK (cardinality(message_refs)>0)
);
CREATE INDEX txt_candidates_decision_idx ON txt_import_candidates(batch_id,decision);
CREATE INDEX txt_candidates_target_idx ON txt_import_candidates(target_case_id);
CREATE TABLE visa_case_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), case_id uuid NOT NULL REFERENCES visa_cases(id), actor_kind text NOT NULL CHECK(actor_kind IN ('member','operator')), import_batch_id uuid REFERENCES txt_import_batches(id), before_snapshot jsonb, after_snapshot jsonb, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX visa_events_case_idx ON visa_case_events(case_id,created_at);
CREATE TABLE txt_visa_case_refs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), case_id uuid NOT NULL REFERENCES visa_cases(id), batch_id uuid NOT NULL REFERENCES txt_import_batches(id), candidate_id uuid NOT NULL REFERENCES txt_import_candidates(id), message_ref text NOT NULL, fingerprint char(64) NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(batch_id,candidate_id,message_ref));
CREATE INDEX txt_refs_message_idx ON txt_visa_case_refs(message_ref);
CREATE INDEX txt_refs_fingerprint_idx ON txt_visa_case_refs(fingerprint);

CREATE INDEX visa_status_idx ON visa_cases(visa_stage,medical_work_planned,applied_on DESC) WHERE deleted_at IS NULL;
CREATE INDEX visa_approved_idx ON visa_cases(visa_stage,medical_work_planned,applied_on DESC,approved_on DESC) WHERE deleted_at IS NULL AND status='approved';
CREATE INDEX visa_pending_idx ON visa_cases(visa_stage,medical_work_planned,last_pending_confirmed_on,applied_on DESC) WHERE deleted_at IS NULL AND status='pending';

INSERT INTO schema_migrations(name) VALUES ('001_identity.sql'), ('002_cases.sql'), ('003_import.sql'), ('004_status_indexes.sql');
