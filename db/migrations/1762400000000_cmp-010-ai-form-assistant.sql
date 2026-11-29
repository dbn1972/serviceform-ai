-- CMP-010 AI Form Assistant (SF-M12-001 first bounded slice).
-- Architecture Constitution #20 / AI-GOVERNANCE.md / INT-012:
-- AI may assist with form fields; it never issues statutory eligibility/approval/rejection.
-- All model inference is invoked through CMP-039; this schema stores pins/hashes and assistive text
-- after decision-boundary checks. DigiLocker out of scope.
--
-- Up Migration

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sf_migrator') THEN
    CREATE ROLE sf_migrator NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sf_cmp010_rw') THEN
    CREATE ROLE sf_cmp010_rw NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
END
$$;
COMMENT ON ROLE sf_cmp010_rw IS
  'ADR-0006: CMP-010 privilege role. NOLOGIN. Runtime logins inherit sf_app + this role only.';

CREATE SCHEMA sf_ai_form_assist AUTHORIZATION sf_migrator;
COMMENT ON SCHEMA sf_ai_form_assist IS
  'isolation_class=TENANT_SCOPED; owner=CMP-010; assistive form sessions only; INT-012 advisory';

REVOKE ALL ON SCHEMA sf_ai_form_assist FROM PUBLIC;
GRANT USAGE ON SCHEMA sf_ai_form_assist TO sf_cmp010_rw;
GRANT USAGE ON SCHEMA sf_ai_form_assist TO sf_app;

ALTER DEFAULT PRIVILEGES FOR ROLE sf_migrator IN SCHEMA sf_ai_form_assist REVOKE ALL ON TABLES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE sf_migrator IN SCHEMA sf_ai_form_assist REVOKE ALL ON SEQUENCES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE sf_migrator IN SCHEMA sf_ai_form_assist REVOKE ALL ON FUNCTIONS FROM PUBLIC;

GRANT USAGE ON SCHEMA sf_platform TO sf_migrator;

-- sf:isolation sf_ai_form_assist.assist_session TENANT_SCOPED owner=CMP-010
CREATE TABLE sf_ai_form_assist.assist_session (
  tenant_id uuid NOT NULL,
  session_id uuid NOT NULL,
  cell_id text NOT NULL CHECK (cell_id ~ '^cell-[a-z0-9-]{1,40}$'),
  idempotency_key text NOT NULL CHECK (idempotency_key ~ '^[A-Za-z0-9_.:-]{8,128}$'),
  correlation_id uuid NOT NULL,
  form_version_ref text NOT NULL CHECK (char_length(form_version_ref) BETWEEN 1 AND 128),
  field_code text NOT NULL CHECK (field_code ~ '^[A-Z][A-Z0-9_]{1,63}$'),
  assist_kind text CHECK (assist_kind IS NULL OR assist_kind IN ('EXPLAIN_FIELD', 'SUGGEST_VALUE', 'FORM_HELP')),
  status text NOT NULL CHECK (status IN ('CREATED', 'COMPLETED', 'FAILED', 'BLOCKED')),
  gateway_request_id uuid,
  prompt_hash text CHECK (prompt_hash IS NULL OR prompt_hash ~ '^sha256:[0-9a-f]{64}$'),
  model_provider_id text CHECK (model_provider_id IS NULL OR char_length(model_provider_id) <= 64),
  model_id text CHECK (model_id IS NULL OR char_length(model_id) <= 64),
  model_version text CHECK (model_version IS NULL OR char_length(model_version) <= 64),
  assistive_text text CHECK (assistive_text IS NULL OR char_length(assistive_text) <= 8000),
  suggestion_code text CHECK (suggestion_code IS NULL OR suggestion_code ~ '^[A-Z][A-Z0-9_]{1,63}$'),
  failure_code text CHECK (failure_code IS NULL OR failure_code ~ '^[A-Z][A-Z0-9_]{1,63}$'),
  advisory_only boolean NOT NULL DEFAULT true CHECK (advisory_only),
  statutory_decision boolean NOT NULL DEFAULT false CHECK (NOT statutory_decision),
  authoritative_decision_by_this_component boolean NOT NULL DEFAULT false
    CHECK (authoritative_decision_by_this_component = false),
  invented_statutory_policy_forbidden boolean NOT NULL DEFAULT true
    CHECK (invented_statutory_policy_forbidden = true),
  actor_id uuid NOT NULL,
  actor_type text NOT NULL CHECK (actor_type IN ('CITIZEN', 'OFFICER', 'SYSTEM', 'INTEGRATION', 'PRIVILEGED_ADMIN')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, session_id),
  UNIQUE (tenant_id, idempotency_key)
);
CREATE INDEX assist_session_field_idx ON sf_ai_form_assist.assist_session (tenant_id, form_version_ref, field_code, created_at);
ALTER TABLE sf_ai_form_assist.assist_session ENABLE ROW LEVEL SECURITY;
ALTER TABLE sf_ai_form_assist.assist_session FORCE ROW LEVEL SECURITY;
CREATE POLICY assist_session_isolation ON sf_ai_form_assist.assist_session TO sf_app
  USING (tenant_id = sf_platform.current_tenant_id())
  WITH CHECK (tenant_id = sf_platform.current_tenant_id());
ALTER TABLE sf_ai_form_assist.assist_session OWNER TO sf_migrator;

-- sf:isolation sf_ai_form_assist.idempotency_record TENANT_SCOPED owner=CMP-010
CREATE TABLE sf_ai_form_assist.idempotency_record (
  tenant_id uuid NOT NULL,
  principal_id uuid NOT NULL,
  endpoint text NOT NULL,
  idempotency_key text NOT NULL,
  request_fingerprint text NOT NULL CHECK (request_fingerprint ~ '^sha256:[0-9a-f]{64}$'),
  status text NOT NULL CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'FAILED')),
  response_ref text,
  response_status integer,
  response_body jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (tenant_id, principal_id, endpoint, idempotency_key)
);
ALTER TABLE sf_ai_form_assist.idempotency_record ENABLE ROW LEVEL SECURITY;
ALTER TABLE sf_ai_form_assist.idempotency_record FORCE ROW LEVEL SECURITY;
CREATE POLICY idempotency_record_isolation ON sf_ai_form_assist.idempotency_record TO sf_app
  USING (tenant_id = sf_platform.current_tenant_id())
  WITH CHECK (tenant_id = sf_platform.current_tenant_id());
ALTER TABLE sf_ai_form_assist.idempotency_record OWNER TO sf_migrator;

-- Boundary immutability: advisory flags cannot flip to statutory.
CREATE FUNCTION sf_ai_form_assist.guard_assist_boundary()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = sf_ai_form_assist, pg_temp
AS $$
BEGIN
  IF NEW.advisory_only IS DISTINCT FROM true
     OR NEW.statutory_decision IS DISTINCT FROM false
     OR NEW.authoritative_decision_by_this_component IS DISTINCT FROM false
     OR NEW.invented_statutory_policy_forbidden IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'CMP-010 INT-012 boundary: assistive only'
      USING ERRCODE = '23514', HINT = 'SF_AI_BOUNDARY';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.advisory_only IS DISTINCT FROM NEW.advisory_only
       OR OLD.statutory_decision IS DISTINCT FROM NEW.statutory_decision
       OR OLD.authoritative_decision_by_this_component IS DISTINCT FROM NEW.authoritative_decision_by_this_component THEN
      RAISE EXCEPTION 'CMP-010 boundary flags are immutable'
        USING ERRCODE = '55000', HINT = 'SF_AI_BOUNDARY';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
ALTER FUNCTION sf_ai_form_assist.guard_assist_boundary() OWNER TO sf_migrator;

CREATE TRIGGER assist_session_boundary
  BEFORE INSERT OR UPDATE ON sf_ai_form_assist.assist_session
  FOR EACH ROW EXECUTE FUNCTION sf_ai_form_assist.guard_assist_boundary();

GRANT SELECT, INSERT, UPDATE ON sf_ai_form_assist.assist_session TO sf_cmp010_rw;
GRANT SELECT, INSERT, UPDATE ON sf_ai_form_assist.idempotency_record TO sf_cmp010_rw;
GRANT SELECT, INSERT, UPDATE ON sf_ai_form_assist.assist_session TO sf_app;
GRANT SELECT, INSERT, UPDATE ON sf_ai_form_assist.idempotency_record TO sf_app;

-- Down Migration
DROP TRIGGER IF EXISTS assist_session_boundary ON sf_ai_form_assist.assist_session;
DROP FUNCTION IF EXISTS sf_ai_form_assist.guard_assist_boundary();
DROP TABLE IF EXISTS sf_ai_form_assist.idempotency_record;
DROP TABLE IF EXISTS sf_ai_form_assist.assist_session;
DROP SCHEMA IF EXISTS sf_ai_form_assist;
-- role sf_cmp010_rw retained (ADR-0006)
