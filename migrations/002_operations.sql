ALTER TABLE outbox ADD COLUMN lease uuid;
CREATE INDEX estimates_expiry ON estimates(expires_at);
CREATE INDEX invites_expiry ON invites(expires_at);
CREATE INDEX media_cleanup ON media(archived_at) WHERE removed_at IS NULL;
CREATE INDEX leads_service ON leads ((context->>'service'));
CREATE INDEX rate_limits_expiry ON rate_limits(until);
