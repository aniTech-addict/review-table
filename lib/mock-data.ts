import type { ExpectedBug, LevelFile, Track } from '@/db/schema';
import type { DifficultyScore, LevelSummary, LevelWorkspaceData } from '@/types/review';

const NOW = new Date('2026-01-15T12:00:00Z');

export const MOCK_TRACK: Track = {
	id: 'track-python',
	slug: 'python',
	name: 'Python',
	description: 'Spot concurrency bugs, resource leaks, and subtle Python pitfalls in production-style modules.',
	createdAt: NOW,
};

interface MockLevelBundle {
	level: Omit<LevelSummary, 'fileCount'>;
	files: LevelFile[];
	expectedBugs: ExpectedBug[];
}

const LEVEL_1_FILES: LevelFile[] = [
	{
		id: 'file-l1-main',
		levelId: 'level-1',
		filePath: 'main.py',
		language: 'python',
		orderIndex: 1,
		code: `from db import get_connection, fetch_user_profile
from utils.validator import normalize_tags, is_valid_email


def sync_user_record(email: str, tags: list[str] | None = None) -> dict:
    if not is_valid_email(email):
        raise ValueError(f"Invalid email address: {email}")

    cleaned_tags = normalize_tags(tags)
    profile = fetch_user_profile(email)

    if profile is None:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO users (email, tags) VALUES (%s, %s)",
            (email, ",".join(cleaned_tags)),
        )
        conn.commit()
        return {"email": email, "tags": cleaned_tags, "created": True}

    return {"email": profile["email"], "tags": cleaned_tags, "created": False}
`,
	},
	{
		id: 'file-l1-db',
		levelId: 'level-1',
		filePath: 'db.py',
		language: 'python',
		orderIndex: 2,
		code: `import os
import psycopg2


def get_connection():
    dsn = os.environ["DATABASE_URL"]
    return psycopg2.connect(dsn)


def fetch_user_profile(email: str) -> dict | None:
    conn = get_connection()
    cursor = conn.cursor()
    query = f"SELECT id, email, tags FROM users WHERE email = '{email}'"
    cursor.execute(query)
    row = cursor.fetchone()
    conn.close()
    if row is None:
        return None
    return {"id": row[0], "email": row[1], "tags": row[2]}
`,
	},
	{
		id: 'file-l1-validator',
		levelId: 'level-1',
		filePath: 'utils/validator.py',
		language: 'python',
		orderIndex: 3,
		code: `def is_valid_email(email: str) -> bool:
    return "@" in email and "." in email.split("@")[-1]


def normalize_tags(tags: list[str] | None, seen: list[str] = []) -> list[str]:
    if not tags:
        return seen
    for tag in tags:
        cleaned = tag.strip().lower()
        if cleaned and cleaned not in seen:
            seen.append(cleaned)
    return seen
`,
	},
];

const LEVEL_1_BUGS: ExpectedBug[] = [
	{
		id: 'bug-l1-sqli',
		fileId: 'file-l1-db',
		startLine: 13,
		endLine: 14,
		bugCategory: 'sql-injection',
		explanation:
			'User-supplied `email` is interpolated directly into the SQL string via an f-string instead of using parameterized queries (`cursor.execute("... WHERE email = %s", (email,))`).',
	},
	{
		id: 'bug-l1-mutable-default',
		fileId: 'file-l1-validator',
		startLine: 5,
		endLine: 12,
		bugCategory: 'mutable-default-argument',
		explanation:
			'`seen: list[str] = []` is a mutable default argument shared across all calls to `normalize_tags`, leaking tags from one user into subsequent requests.',
	},
];

const LEVEL_2_FILES: LevelFile[] = [
	{
		id: 'file-l2-limiter',
		levelId: 'level-2',
		filePath: 'limiter.py',
		language: 'python',
		orderIndex: 1,
		code: `import time
from collections import defaultdict


class SlidingWindowLimiter:
    def __init__(self, max_requests: int, window_seconds: float):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: dict[str, list[float]] = defaultdict(list)

    def allow(self, client_id: str) -> bool:
        now = time.time()
        cutoff = now - self.window_seconds
        timestamps = [ts for ts in self._buckets[client_id] if ts > cutoff]
        self._buckets[client_id] = timestamps

        if len(timestamps) >= self.max_requests:
            return False

        timestamps.append(now)
        return True
`,
	},
];

const LEVEL_2_BUGS: ExpectedBug[] = [
	{
		id: 'bug-l2-wall-clock',
		fileId: 'file-l2-limiter',
		startLine: 12,
		endLine: 12,
		bugCategory: 'non-monotonic-clock',
		explanation:
			'`time.time()` uses wall-clock time, which can jump backwards on NTP adjustments; `time.monotonic()` should be used for elapsed intervals.',
	},
];

const LEVEL_3_FILES: LevelFile[] = [
	{
		id: 'file-l3-worker',
		levelId: 'level-3',
		filePath: 'worker.py',
		language: 'python',
		orderIndex: 1,
		code: `import threading
from queue import Queue


class TaskWorker:
    def __init__(self):
        self.queue: Queue[dict] = Queue()
        self.processed = 0

    def enqueue(self, job: dict) -> None:
        self.queue.put(job)

    def _run_once(self) -> None:
        job = self.queue.get()
        try:
            self._handle(job)
            self.processed += 1
        finally:
            self.queue.task_done()

    def _handle(self, job: dict) -> None:
        if job.get("fail"):
            raise RuntimeError("Job failed")

    def start_pool(self, workers: int = 4) -> list[threading.Thread]:
        threads = [threading.Thread(target=self._run_once, daemon=True) for _ in range(workers)]
        for t in threads:
            t.start()
        return threads
`,
	},
];

const LEVEL_3_BUGS: ExpectedBug[] = [
	{
		id: 'bug-l3-race',
		fileId: 'file-l3-worker',
		startLine: 16,
		endLine: 17,
		bugCategory: 'data-race',
		explanation:
			'`self.processed += 1` is a non-atomic read-modify-write shared across worker threads without a `threading.Lock`, causing lost increments under concurrency.',
	},
];

const MOCK_LEVELS: MockLevelBundle[] = [
	{
		level: {
			id: 'level-1',
			trackId: MOCK_TRACK.id,
			orderIndex: 1,
			title: 'User Profile Sync & Tag Normalization',
			difficulty: 2 as DifficultyScore,
			context:
				'Review this user onboarding module before merge. Focus on database safety and state isolation across requests.',
			createdAt: NOW,
		},
		files: LEVEL_1_FILES,
		expectedBugs: LEVEL_1_BUGS,
	},
	{
		level: {
			id: 'level-2',
			trackId: MOCK_TRACK.id,
			orderIndex: 2,
			title: 'Sliding Window Rate Limiter',
			difficulty: 3 as DifficultyScore,
			context:
				'A lightweight in-memory rate limiter for public API routes. Check timing assumptions and edge cases.',
			createdAt: NOW,
		},
		files: LEVEL_2_FILES,
		expectedBugs: LEVEL_2_BUGS,
	},
	{
		level: {
			id: 'level-3',
			trackId: MOCK_TRACK.id,
			orderIndex: 3,
			title: 'Concurrent Task Queue Worker',
			difficulty: 5 as DifficultyScore,
			context:
				'Multi-threaded background job runner. Inspect thread safety, counter updates, and error handling.',
			createdAt: NOW,
		},
		files: LEVEL_3_FILES,
		expectedBugs: LEVEL_3_BUGS,
	},
];

export function getMockTrackAndLevels(): { track: Track; levels: LevelSummary[] } {
	return {
		track: MOCK_TRACK,
		levels: MOCK_LEVELS.map((bundle) => ({
			...bundle.level,
			fileCount: bundle.files.length,
		})),
	};
}

export function getMockLevelWorkspace(levelId: string): {
	workspace: LevelWorkspaceData;
	expectedBugs: ExpectedBug[];
} | null {
	const bundle = MOCK_LEVELS.find((item) => item.level.id === levelId);
	if (!bundle) return null;

	return {
		workspace: {
			track: MOCK_TRACK,
			level: bundle.level,
			files: bundle.files,
			existingComments: [],
		},
		expectedBugs: bundle.expectedBugs,
	};
}
