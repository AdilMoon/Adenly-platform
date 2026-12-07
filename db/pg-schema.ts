import { bigint, index, integer, pgTable, text } from 'drizzle-orm/pg-core';

export const pgAccounts = pgTable('accounts', {
  userId: text('user_id').primaryKey().notNull(),
  stateJson: text('state_json').notNull(),
  revision: integer('revision').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const pgAuthUsers = pgTable('auth_users', {
  id: text('id').primaryKey().notNull(),
  email: text('email').notNull().unique(),
  salt: text('salt').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: text('created_at').notNull(),
});

export const pgAuthSessions = pgTable('auth_sessions', {
  tokenHash: text('token_hash').primaryKey().notNull(),
  userId: text('user_id').notNull().references(() => pgAuthUsers.id, { onDelete: 'cascade' }),
  expiresAt: bigint('expires_at', { mode: 'number' }).notNull(),
}, (table) => [index('auth_sessions_user').on(table.userId)]);

export const pgAuthThrottle = pgTable('auth_throttle', {
  key: text('key').primaryKey().notNull(),
  attempts: integer('attempts').notNull(),
  until: bigint('until', { mode: 'number' }).notNull(),
});

export const pgAuthSessionMeta = pgTable('auth_session_meta', {
  tokenHash: text('token_hash').primaryKey().notNull().references(() => pgAuthSessions.tokenHash, { onDelete: 'cascade' }),
  sessionId: text('session_id').notNull().unique(),
  label: text('label').notNull(),
  createdAt: bigint('created_at', { mode: 'number' }).notNull(),
  lastSeenAt: bigint('last_seen_at', { mode: 'number' }).notNull(),
});

export const pgAuthAudit = pgTable('auth_audit', {
  id: text('id').primaryKey().notNull(),
  userId: text('user_id').notNull().references(() => pgAuthUsers.id, { onDelete: 'cascade' }),
  action: text('action').notNull(),
  detail: text('detail').notNull(),
  createdAt: text('created_at').notNull(),
}, (table) => [index('auth_audit_user').on(table.userId, table.createdAt)]);

export const pgAccountSnapshots = pgTable('account_snapshots', {
  id: text('id').primaryKey().notNull(),
  userId: text('user_id').notNull(),
  revision: integer('revision').notNull(),
  xp: integer('xp').notNull(),
  lessonsCount: integer('lessons_count').notNull(),
  language: text('language').notNull(),
  note: text('note').notNull(),
  stateJson: text('state_json').notNull(),
  createdAt: text('created_at').notNull(),
}, (table) => [index('account_snapshots_user').on(table.userId, table.createdAt)]);

export const pgTutorMessages = pgTable('tutor_messages', {
  id: text('id').primaryKey().notNull(),
  userId: text('user_id').notNull().references(() => pgAuthUsers.id, { onDelete: 'cascade' }),
  lang: text('lang').notNull(),
  role: text('role').notNull(),
  text: text('text').notNull(),
  speak: text('speak').notNull(),
  source: text('source').notNull(),
  createdAt: text('created_at').notNull(),
}, (table) => [index('tutor_messages_user_lang').on(table.userId, table.lang, table.createdAt)]);

export const pgSharedDecks = pgTable('shared_decks', {
  code: text('code').primaryKey().notNull(),
  userId: text('user_id').references(() => pgAuthUsers.id, { onDelete: 'cascade' }),
  lang: text('lang').notNull(),
  title: text('title').notNull(),
  authorName: text('author_name').notNull(),
  wordsJson: text('words_json').notNull(),
  importsCount: integer('imports_count').notNull().default(0),
  createdAt: text('created_at').notNull(),
}, (table) => [index('shared_decks_lang').on(table.lang, table.importsCount)]);
