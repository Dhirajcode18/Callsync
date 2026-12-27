ALTER TABLE voice_drafts ADD COLUMN demo_token uuid UNIQUE;
ALTER TABLE voice_drafts ADD CONSTRAINT share_published_only
  CHECK (demo_token IS NULL OR published IS NOT NULL);
