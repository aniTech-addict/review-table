import type { ExpectedBug, Level, LevelFile, ReviewComment, Track } from '@/db/schema';

export type DifficultyScore = 1 | 2 | 3 | 4 | 5;

export type LevelSummary = Omit<Level, 'difficulty'> & {
	difficulty: DifficultyScore;
	fileCount: number;
};

export type FileTreeNode =
	| {
			type: 'folder';
			name: string;
			path: string;
			children: FileTreeNode[];
	  }
	| {
			type: 'file';
			name: string;
			filePath: string;
			fileId: string;
	  };

export interface FileLineRange {
	fileId: string;
	startLine: number; // Always <= endLine
	endLine: number;
}

export interface LevelWorkspaceData {
	track: Track;
	level: Omit<Level, 'difficulty'> & { difficulty: DifficultyScore };
	files: LevelFile[];
	existingComments: ReviewComment[];
}

export interface CommentEvaluationResult {
	commentId: string;
	fileId: string;
	startLine: number;
	endLine: number;
	matchedBugIds: string[];
	isHit: boolean;
}

export interface BugMatchResult {
	bug: ExpectedBug;
	found: boolean;
	matchedCommentIds: string[];
}

export interface LevelSubmissionResult {
	score: number; // 0..100 percentage of expected bugs found
	totalBugs: number;
	foundCount: number;
	missedCount: number;
	commentResults: CommentEvaluationResult[];
	bugResults: BugMatchResult[];
}
