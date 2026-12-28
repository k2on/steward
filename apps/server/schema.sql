-- Applied on every backend start, so keep statements idempotent.
CREATE TABLE IF NOT EXISTS task (
  id text PRIMARY KEY,
  title text NOT NULL,
  done boolean NOT NULL DEFAULT false
);
