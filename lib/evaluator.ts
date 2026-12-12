import type { ExpectedBug, ReviewComment } from '@/db/schema';
import type { BugMatchResult, CommentEvaluationResult, LevelSubmissionResult } from '@/types/review';

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
	const minA = Math.min(aStart, aEnd);
	const maxA = Math.max(aStart, aEnd);
	const minB = Math.min(bStart, bEnd);
	const maxB = Math.max(bStart, bEnd);
	return Math.max(minA, minB) <= Math.min(maxA, maxB);
}

/**
 * Evaluates user review comments against expected ground-truth bugs by checking
 * line-range overlap within the same file.
 */
export function evaluateReview(
	comments: ReviewComment[],
	bugs: ExpectedBug[],
): LevelSubmissionResult {
	const commentResults: CommentEvaluationResult[] = comments.map((comment) => {
		const matchedBugIds = bugs
			.filter(
				(bug) =>
					bug.fileId === comment.fileId &&
					rangesOverlap(comment.startLine, comment.endLine, bug.startLine, bug.endLine),
			)
			.map((bug) => bug.id);

		return {
			commentId: comment.id,
			fileId: comment.fileId,
			startLine: Math.min(comment.startLine, comment.endLine),
			endLine: Math.max(comment.startLine, comment.endLine),
			matchedBugIds,
			isHit: matchedBugIds.length > 0,
		};
	});

	const bugResults: BugMatchResult[] = bugs.map((bug) => {
		const matchedCommentIds = commentResults
			.filter((cr) => cr.matchedBugIds.includes(bug.id))
			.map((cr) => cr.commentId);

		return {
			bug,
			found: matchedCommentIds.length > 0,
			matchedCommentIds,
		};
	});

	const totalBugs = bugs.length;
	const foundCount = bugResults.filter((br) => br.found).length;
	const missedCount = totalBugs - foundCount;
	const score = totalBugs === 0 ? 100 : Math.round((foundCount / totalBugs) * 100);

	return {
		score,
		totalBugs,
		foundCount,
		missedCount,
		commentResults,
		bugResults,
	};
}
