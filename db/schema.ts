import { integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

// 1. Language Tracks (e.g., TypeScript, Rust, C)
export const tracks = pgTable('tracks', {
	id: uuid('id').defaultRandom().primaryKey(),
	slug: text('slug').notNull().unique(), // e.g., 'typescript', 'rust', 'c'
	name: text('name').notNull(), // e.g., 'TypeScript', 'Rust'
	description: text('description').notNull(),
	createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Levels within a Language Track (each level is a review scenario / PR)
export const levels = pgTable(
	'levels',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		trackId: uuid('track_id')
			.notNull()
			.references(() => tracks.id, { onDelete: 'cascade' }),
		orderIndex: integer('order_index').notNull(), // Number badge on the left of each row
		title: text('title').notNull(),
		difficulty: integer('difficulty').notNull(), // 1 to 5 (drives the 5-bar difficulty meter)
		context: text('context').notNull(), // PR description / review brief
		createdAt: timestamp('created_at').defaultNow().notNull(),
	},
	(table) => [uniqueIndex('track_order_idx').on(table.trackId, table.orderIndex)],
);

// 3. Plain Read-Only Code Files belonging to a Level (1 or N files per level)
export const levelFiles = pgTable('level_files', {
	id: uuid('id').defaultRandom().primaryKey(),
	levelId: uuid('level_id')
		.notNull()
		.references(() => levels.id, { onDelete: 'cascade' }),
	filePath: text('file_path').notNull(), // e.g., 'src/hooks/useStream.ts'
	language: text('language').notNull(), // For Shiki highlighting (can differ per file, e.g., .ts + .sql)
	code: text('code').notNull(), // Immutable plain source file
	orderIndex: integer('order_index').notNull(), // Tab / tree display order
});

// 4. Ground-Truth Bug Ranges (supports 1 or multiple bugs across any file in the level)
export const expectedBugs = pgTable('expected_bugs', {
	id: uuid('id').defaultRandom().primaryKey(),
	fileId: uuid('file_id')
		.notNull()
		.references(() => levelFiles.id, { onDelete: 'cascade' }),
	startLine: integer('start_line').notNull(), // Always <= endLine
	endLine: integer('end_line').notNull(),
	bugCategory: text('bug_category').notNull(), // e.g., 'resource-leak', 'race-condition'
	explanation: text('explanation').notNull(), // Revealed after user submits review
});

// 5. User Review Comments (anchored to a specific file + line range)
export const reviewComments = pgTable('review_comments', {
	id: uuid('id').defaultRandom().primaryKey(),
	levelId: uuid('level_id')
		.notNull()
		.references(() => levels.id, { onDelete: 'cascade' }),
	fileId: uuid('file_id')
		.notNull()
		.references(() => levelFiles.id, { onDelete: 'cascade' }),
	startLine: integer('start_line').notNull(),
	endLine: integer('end_line').notNull(),
	body: text('body').notNull(),
	createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Inferred DB Types
export type Track = typeof tracks.$inferSelect;
export type NewTrack = typeof tracks.$inferInsert;

export type Level = typeof levels.$inferSelect;
export type NewLevel = typeof levels.$inferInsert;

export type LevelFile = typeof levelFiles.$inferSelect;
export type NewLevelFile = typeof levelFiles.$inferInsert;

export type ExpectedBug = typeof expectedBugs.$inferSelect;
export type NewExpectedBug = typeof expectedBugs.$inferInsert;

export type ReviewComment = typeof reviewComments.$inferSelect;
export type NewReviewComment = typeof reviewComments.$inferInsert;
