CREATE TABLE platform_password_resets (
  email text PRIMARY KEY REFERENCES platform_operators(email) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  requested_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
