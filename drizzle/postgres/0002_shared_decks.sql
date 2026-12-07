CREATE TABLE IF NOT EXISTS shared_decks (
  code TEXT PRIMARY KEY NOT NULL,
  user_id TEXT REFERENCES auth_users(id) ON DELETE CASCADE,
  lang TEXT NOT NULL,
  title TEXT NOT NULL,
  author_name TEXT NOT NULL,
  words_json TEXT NOT NULL,
  imports_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS shared_decks_lang ON shared_decks(lang, imports_count);
