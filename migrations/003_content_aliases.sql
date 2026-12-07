CREATE TABLE content_aliases (
  kind text NOT NULL,
  slug text NOT NULL,
  content_id uuid NOT NULL REFERENCES content(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(kind,slug)
);
CREATE INDEX content_alias_target ON content_aliases(content_id);
