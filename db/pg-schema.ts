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
