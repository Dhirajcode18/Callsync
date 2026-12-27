CREATE TABLE knowledge_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  kind text NOT NULL,
  origin text,
  body text NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX knowledge_owner ON knowledge_sources(org_id,user_id,updated_at DESC);
CREATE TABLE knowledge_passages (
  source_id uuid REFERENCES knowledge_sources(id) ON DELETE CASCADE,
  position integer NOT NULL,
  content text NOT NULL,
  terms text[] NOT NULL,
  weights jsonb NOT NULL,
  PRIMARY KEY(source_id,position)
);
CREATE INDEX knowledge_terms ON knowledge_passages USING gin(terms);
