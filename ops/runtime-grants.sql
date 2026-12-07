-- Invoke as the migration owner with psql -v runtime_role=fm_runtime -f ops/runtime-grants.sql.
-- The deployment operator creates the login role securely before running this file.
\set ON_ERROR_STOP on
BEGIN;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO :"runtime_role";
GRANT SELECT, INSERT, UPDATE ON staff, invites, content, rate_versions, media TO :"runtime_role";
GRANT SELECT, INSERT, DELETE ON sessions, estimates, content_aliases TO :"runtime_role";
GRANT SELECT, INSERT, UPDATE, DELETE ON leads, outbox, applications, rate_limits TO :"runtime_role";
GRANT SELECT, INSERT ON audit, content_revisions, lead_activity TO :"runtime_role";
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO :"runtime_role";
COMMIT;
