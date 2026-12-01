CREATE TABLE IF NOT EXISTS dm_staff_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  login TEXT NOT NULL,
  credential_salt TEXT NOT NULL,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS dm_staff_sessions_expiry ON dm_staff_sessions (expires_at);

CREATE TABLE IF NOT EXISTS dm_staff_login_limits (
  ip_hash TEXT PRIMARY KEY NOT NULL,
  window_start INTEGER NOT NULL,
  attempts INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS dm_staff_login_limits_by_window ON dm_staff_login_limits (window_start);
