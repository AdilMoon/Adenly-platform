CREATE TABLE IF NOT EXISTS auth_session_meta (
  token_hash TEXT PRIMARY KEY NOT NULL REFERENCES auth_sessions(token_hash) ON DELETE CASCADE,
  session_id TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  last_seen_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_audit (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS auth_audit_user ON auth_audit(user_id, created_at);

CREATE TABLE IF NOT EXISTS account_snapshots (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  xp INTEGER NOT NULL,
  lessons_count INTEGER NOT NULL,
  language TEXT NOT NULL,
  note TEXT NOT NULL,
  state_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS account_snapshots_user ON account_snapshots(user_id, created_at);

CREATE TABLE IF NOT EXISTS tutor_messages (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  lang TEXT NOT NULL,
  role TEXT NOT NULL,
  text TEXT NOT NULL,
  speak TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS tutor_messages_user_lang ON tutor_messages(user_id, lang, created_at);
