'use client';

import { CheckCircle2, Send, Trash2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { LevelFile, ReviewComment } from '@/db/schema';
import type { FileLineRange, LevelSubmissionResult } from '@/types/review';

interface ReviewDrawerProps {
	files: LevelFile[];
	comments: ReviewComment[];
	submissionResult: LevelSubmissionResult | null;
	onJumpToRange: (range: FileLineRange) => void;
	onDeleteComment: (commentId: string) => void;
	onSubmitReview: () => void;
	onResetReview: () => void;
}

export function ReviewDrawer({
	files,
	comments,
	submissionResult,
	onJumpToRange,
	onDeleteComment,
	onSubmitReview,
	onResetReview,
}: ReviewDrawerProps) {
	const filePathById = new Map(files.map((file) => [file.id, file.filePath]));
	const hitCommentIds = new Set(
		submissionResult?.commentResults.filter((cr) => cr.isHit).map((cr) => cr.commentId) ?? [],
	);

	return (
		<aside className="flex w-full shrink-0 flex-col border-t border-border bg-muted/10 lg:w-96 lg:border-t-0 lg:border-l">
			<div className="flex h-10 items-center justify-between border-b border-border px-4">
				<span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
					Review Comments ({comments.length})
				</span>
				{submissionResult && (
					<Badge variant={submissionResult.score === 100 ? 'default' : 'secondary'}>
						Score: {submissionResult.score}%
					</Badge>
				)}
			</div>

			<div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
				{comments.length === 0 ? (
					<div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
						Click or drag across lines in the code viewer to attach a review comment.
					</div>
				) : (
					<ul className="flex flex-col gap-2">
						{comments.map((comment) => {
							const filePath = filePathById.get(comment.fileId) ?? 'unknown';
							const lineLabel =
								comment.startLine === comment.endLine
									? `L${comment.startLine}`
									: `L${comment.startLine}–L${comment.endLine}`;
							const isHit = hitCommentIds.has(comment.id);

							return (
								<li key={comment.id}>
									<div
										role="button"
										tabIndex={0}
										onClick={() =>
											onJumpToRange({
												fileId: comment.fileId,
												startLine: comment.startLine,
												endLine: comment.endLine,
											})
										}
										onKeyDown={(e) => {
											if (e.key === 'Enter' || e.key === ' ') {
												e.preventDefault();
												onJumpToRange({
													fileId: comment.fileId,
													startLine: comment.startLine,
													endLine: comment.endLine,
												});
											}
										}}
										className="group cursor-pointer rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-foreground/30"
									>
										<div className="mb-1.5 flex items-center justify-between gap-2">
											<div className="flex items-center gap-1.5">
												<Badge variant="outline" className="text-[11px]">
													{filePath}:{lineLabel}
												</Badge>
												{submissionResult &&
													(isHit ? (
														<CheckCircle2 className="size-3.5 text-emerald-500" />
													) : (
														<XCircle className="size-3.5 text-muted-foreground" />
													))}
											</div>
											<button
												type="button"
												onClick={(e) => {
													e.stopPropagation();
													onDeleteComment(comment.id);
												}}
												aria-label="Delete comment"
												className="rounded p-1 text-muted-foreground opacity-60 transition-opacity hover:bg-muted hover:text-destructive group-hover:opacity-100"
											>
												<Trash2 className="size-3.5" />
											</button>
										</div>
										<p className="text-xs leading-relaxed text-foreground">
											{comment.body}
										</p>
									</div>
								</li>
							);
						})}
					</ul>
				)}

				{submissionResult && (
					<Card size="sm" className="mt-2">
						<CardHeader>
							<CardTitle className="text-xs font-semibold">
								Ground-Truth Findings ({submissionResult.foundCount}/
								{submissionResult.totalBugs} found)
							</CardTitle>
						</CardHeader>
						<CardContent className="flex flex-col gap-2.5 pb-3">
							{submissionResult.bugResults.map(({ bug, found }) => {
								const filePath = filePathById.get(bug.fileId) ?? 'unknown';
								const lineLabel =
									bug.startLine === bug.endLine
										? `L${bug.startLine}`
										: `L${bug.startLine}–L${bug.endLine}`;

								return (
									<button
										key={bug.id}
										type="button"
										onClick={() =>
											onJumpToRange({
												fileId: bug.fileId,
												startLine: bug.startLine,
												endLine: bug.endLine,
											})
										}
										className="flex flex-col gap-1 rounded-md border border-border bg-background p-2.5 text-left transition-colors hover:border-foreground/30"
									>
										<div className="flex items-center justify-between gap-2">
											<span className="text-[11px] font-semibold">
												{filePath}:{lineLabel}
											</span>
											<Badge
												variant={found ? 'default' : 'destructive'}
												className="text-[10px]"
											>
												{found ? 'Caught' : 'Missed'} · {bug.bugCategory}
											</Badge>
										</div>
										<p className="text-xs leading-relaxed text-muted-foreground">
											{bug.explanation}
										</p>
									</button>
								);
							})}
						</CardContent>
					</Card>
				)}
			</div>

			<div className="flex items-center gap-2 border-t border-border bg-card p-3">
				{submissionResult ? (
					<Button variant="outline" className="w-full" onClick={onResetReview}>
						Edit &amp; Re-Submit
					</Button>
				) : (
					<Button
						className="w-full"
						disabled={comments.length === 0}
						onClick={onSubmitReview}
					>
						<Send className="size-3.5" />
						Submit Review
					</Button>
				)}
			</div>
		</aside>
	);
}
