CREATE TABLE staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL CHECK(email=lower(email)),
  password_hash text,
  role text NOT NULL CHECK(role IN ('OWNER','CONTENT_EDITOR','LEAD_MANAGER','RECRUITER')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX one_active_owner ON staff(role) WHERE role='OWNER' AND active;
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  staff_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX session_expiry ON sessions(expires_at);
CREATE TABLE invites (
  token_hash text PRIMARY KEY,
  staff_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);
CREATE TABLE content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK(kind IN ('page','service','project','post','category','testimonial','faq','job','area','legal','company')),
  slug text NOT NULL,
  draft jsonb NOT NULL,
  published jsonb,
  published_at timestamptz,
  archived_at timestamptz,
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(kind,slug)
);
CREATE INDEX content_public ON content(kind,published_at DESC) WHERE published IS NOT NULL AND archived_at IS NULL;
CREATE INDEX public_blog_category ON content ((published->>'category')) WHERE kind='post' AND published IS NOT NULL;
CREATE INDEX public_blog_text ON content USING gin(to_tsvector('simple',published::text)) WHERE kind='post' AND published IS NOT NULL;
CREATE TABLE content_revisions (
  content_id uuid NOT NULL REFERENCES content(id),
  revision integer NOT NULL,
  snapshot jsonb NOT NULL,
  actor uuid NOT NULL REFERENCES staff(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(content_id,revision)
);
CREATE TABLE rate_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family text NOT NULL CHECK(family IN ('residential','design','commercial')),
  config jsonb NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  effective_at timestamptz NOT NULL,
  expires_at timestamptz CHECK(expires_at>effective_at),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  actor uuid NOT NULL REFERENCES staff(id),
  published_at timestamptz,
  suspended_at timestamptz
);
CREATE UNIQUE INDEX rate_effective_slot ON rate_versions(family,effective_at) WHERE published_at IS NOT NULL AND suspended_at IS NULL;
CREATE INDEX rate_effective ON rate_versions(family,effective_at DESC) WHERE published_at IS NOT NULL;
CREATE TABLE estimates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rate_id uuid NOT NULL REFERENCES rate_versions(id),
  inputs jsonb NOT NULL,
  report jsonb NOT NULL,
  token_hash text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE TABLE leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK(type IN ('GENERAL','SERVICE','ESTIMATE','PACKAGE','SITE_VISIT','JV','REFERRAL')),
  name text NOT NULL,
  phone text NOT NULL,
  locality text,
  email text,
  area text,
  notes text,
  context jsonb NOT NULL DEFAULT '{}',
  source text NOT NULL,
  consent_version text NOT NULL,
  marketing boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'NEW' CHECK(status IN ('NEW','CONTACTED','QUALIFIED','QUOTE_SENT','WON','LOST','SPAM','ARCHIVED')),
  assignee uuid REFERENCES staff(id),
  follow_up date,
  estimate_id uuid REFERENCES estimates(id),
  submission_key uuid UNIQUE NOT NULL,
  submission_hash text NOT NULL,
  duplicate_of uuid REFERENCES leads(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX leads_created ON leads(created_at DESC);
CREATE INDEX leads_phone ON leads(phone,created_at DESC);
CREATE INDEX leads_status ON leads(status,created_at DESC);
CREATE INDEX leads_estimate ON leads(estimate_id);
CREATE TABLE lead_activity (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  actor uuid NOT NULL REFERENCES staff(id),
  kind text NOT NULL,
  detail text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid UNIQUE NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  state text NOT NULL DEFAULT 'QUEUED' CHECK(state IN ('QUEUED','RUNNING','SENT','DEAD')),
  attempts integer NOT NULL DEFAULT 0,
  next_try timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
CREATE INDEX outbox_due ON outbox(next_try) WHERE state IN ('QUEUED','RUNNING');
CREATE TABLE media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK(kind IN ('IMAGE','RESUME')),
  state text NOT NULL CHECK(state IN ('PENDING','CLEAN','APPROVED','REJECTED','ARCHIVED')),
  object_key text UNIQUE NOT NULL,
  alt text,
  caption text,
  rights text,
  metadata jsonb NOT NULL DEFAULT '{}',
  actor uuid REFERENCES staff(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  removed_at timestamptz
);
CREATE TABLE applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES content(id),
  media_id uuid UNIQUE NOT NULL REFERENCES media(id),
  name text NOT NULL,
  phone text,
  email text,
  experience text,
  notes text,
  status text NOT NULL DEFAULT 'NEW' CHECK(status IN ('NEW','REVIEW','SHORTLIST','REJECTED','HIRED','ARCHIVED')),
  consent_version text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK(phone IS NOT NULL OR email IS NOT NULL)
);
CREATE INDEX applications_created ON applications(created_at DESC);
CREATE TABLE audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor uuid REFERENCES staff(id),
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}',
  correlation_id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE rate_limits (
  key text PRIMARY KEY,
  counter integer NOT NULL DEFAULT 0,
  until timestamptz NOT NULL
);
