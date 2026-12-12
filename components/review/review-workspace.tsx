'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { DifficultyMeter } from '@/components/levels/difficulty-meter';
import { EditorTabBar } from '@/components/review/editor-tab-bar';
import { FileTreeSidebar } from '@/components/review/file-tree-sidebar';
import { ReadOnlyCodeEditor } from '@/components/review/read-only-code-editor';
import { ReviewDrawer } from '@/components/review/review-drawer';
import { Badge } from '@/components/ui/badge';
import type { ExpectedBug, LevelFile, ReviewComment } from '@/db/schema';
import { evaluateReview } from '@/lib/evaluator';
import { buildFileTree } from '@/lib/file-tree';
import type { FileLineRange, LevelSubmissionResult, LevelWorkspaceData } from '@/types/review';

interface ReviewWorkspaceProps {
	workspace: LevelWorkspaceData;
	expectedBugs: ExpectedBug[];
}

export function ReviewWorkspace({ workspace, expectedBugs }: ReviewWorkspaceProps) {
	const { track, level, files, existingComments } = workspace;

	const [openFileIds, setOpenFileIds] = useState<string[]>(() =>
		files.length > 0 ? [files[0].id] : [],
	);
	const [activeFileId, setActiveFileId] = useState<string | null>(() =>
		files.length > 0 ? files[0].id : null,
	);
	const [comments, setComments] = useState<ReviewComment[]>(existingComments);
	const [submissionResult, setSubmissionResult] = useState<LevelSubmissionResult | null>(null);
	const [jumpTarget, setJumpTarget] = useState<(FileLineRange & { seq: number }) | null>(null);

	const fileTree = useMemo(() => buildFileTree(files), [files]);

	const openFiles = useMemo(() => {
		const byId = new Map(files.map((file) => [file.id, file]));
		return openFileIds
			.map((id) => byId.get(id))
			.filter((file): file is LevelFile => Boolean(file));
	}, [files, openFileIds]);

	const activeFile = useMemo(
		() => files.find((file) => file.id === activeFileId) ?? null,
		[files, activeFileId],
	);

	const activeFileComments = useMemo(
		() => comments.filter((comment) => comment.fileId === activeFileId),
		[comments, activeFileId],
	);

	const handleSelectFile = (fileId: string) => {
		setOpenFileIds((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]));
		setActiveFileId(fileId);
	};

	const handleCloseTab = (fileId: string) => {
		setOpenFileIds((prev) => {
			const next = prev.filter((id) => id !== fileId);
			if (activeFileId === fileId) {
				const closedIndex = prev.indexOf(fileId);
				const fallbackId = next[closedIndex] ?? next[closedIndex - 1] ?? null;
				setActiveFileId(fallbackId);
			}
			return next;
		});
	};

	const handleAddComment = (range: FileLineRange, body: string) => {
		const newComment: ReviewComment = {
			id: `comment-${crypto.randomUUID()}`,
			levelId: level.id,
			fileId: range.fileId,
			startLine: Math.min(range.startLine, range.endLine),
			endLine: Math.max(range.startLine, range.endLine),
			body,
			createdAt: new Date(),
		};
		setComments((prev) => [...prev, newComment]);
		setSubmissionResult(null);
	};

	const handleDeleteComment = (commentId: string) => {
		setComments((prev) => prev.filter((comment) => comment.id !== commentId));
		setSubmissionResult(null);
	};

	const handleJumpToRange = (range: FileLineRange) => {
		handleSelectFile(range.fileId);
		setJumpTarget((prev) => ({
			...range,
			seq: (prev?.seq ?? 0) + 1,
		}));
	};

	const handleSubmitReview = () => {
		setSubmissionResult(evaluateReview(comments, expectedBugs));
	};

	return (
		<div className="flex h-screen flex-col overflow-hidden bg-background text-foreground">
			<header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
				<div className="flex min-w-0 items-center gap-3">
					<Link
						href="/"
						className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
					>
						<ArrowLeft className="size-3.5" />
						Levels
					</Link>
					<Badge variant="secondary" className="text-xs lowercase">
						{track.slug}
					</Badge>
					<h1 className="truncate text-sm font-semibold">{level.title}</h1>
				</div>

				<div className="flex items-center gap-3">
					<span className="text-xs text-muted-foreground">Difficulty</span>
					<DifficultyMeter difficulty={level.difficulty} />
				</div>
			</header>

			<div className="border-b border-border bg-muted/20 px-4 py-2 text-xs text-muted-foreground">
				{level.context}
			</div>

			<div className="flex min-h-0 flex-1 flex-col lg:flex-row">
				<div className="flex min-h-0 flex-1 overflow-hidden">
					<FileTreeSidebar
						nodes={fileTree}
						activeFileId={activeFileId}
						onSelectFile={handleSelectFile}
					/>
					<div className="flex min-w-0 flex-1 flex-col">
						<EditorTabBar
							openFiles={openFiles}
							activeFileId={activeFileId}
							onSelectTab={setActiveFileId}
							onCloseTab={handleCloseTab}
						/>
						<ReadOnlyCodeEditor
							activeFile={activeFile}
							fileComments={activeFileComments}
							jumpTarget={jumpTarget}
							onAddComment={handleAddComment}
						/>
					</div>
				</div>

				<ReviewDrawer
					files={files}
					comments={comments}
					submissionResult={submissionResult}
					onJumpToRange={handleJumpToRange}
					onDeleteComment={handleDeleteComment}
					onSubmitReview={handleSubmitReview}
					onResetReview={() => setSubmissionResult(null)}
				/>
			</div>
		</div>
	);
}
