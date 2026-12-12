'use client';

import { useEffect, useRef, useState } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import { MessageSquarePlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import type { LevelFile, ReviewComment } from '@/db/schema';
import type { FileLineRange } from '@/types/review';

type MonacoEditorInstance = Parameters<OnMount>[0];
type MonacoApi = Parameters<OnMount>[1];
type DecorationsCollection = ReturnType<MonacoEditorInstance['createDecorationsCollection']>;

interface ReadOnlyCodeEditorProps {
	activeFile: LevelFile | null;
	fileComments: ReviewComment[];
	jumpTarget: (FileLineRange & { seq: number }) | null;
	onAddComment: (range: FileLineRange, body: string) => void;
}

export function ReadOnlyCodeEditor({
	activeFile,
	fileComments,
	jumpTarget,
	onAddComment,
}: ReadOnlyCodeEditorProps) {
	const editorRef = useRef<MonacoEditorInstance | null>(null);
	const monacoRef = useRef<MonacoApi | null>(null);
	const decorationsRef = useRef<DecorationsCollection | null>(null);
	const selectionDisposableRef = useRef<{ dispose: () => void } | null>(null);
	const activeFileIdRef = useRef<string | null>(activeFile?.id ?? null);

	const [selectedRange, setSelectedRange] = useState<FileLineRange | null>(null);
	const [isComposing, setIsComposing] = useState(false);
	const [draftBody, setDraftBody] = useState('');

	useEffect(() => {
		activeFileIdRef.current = activeFile?.id ?? null;
	}, [activeFile?.id]);

	useEffect(() => {
		return () => {
			selectionDisposableRef.current?.dispose();
		};
	}, []);

	// Apply Monaco decorations for lines that already have user comments
	useEffect(() => {
		const editor = editorRef.current;
		const monaco = monacoRef.current;
		if (!editor || !monaco || !activeFile) return;

		if (!decorationsRef.current) {
			decorationsRef.current = editor.createDecorationsCollection([]);
		}

		const nextDecorations = fileComments.map((comment) => ({
			range: new monaco.Range(comment.startLine, 1, comment.endLine, 1),
			options: {
				isWholeLine: true,
				className: 'review-comment-line',
				linesDecorationsClassName: 'review-comment-gutter',
				hoverMessage: { value: `**Review Comment**: ${comment.body}` },
			},
		}));

		decorationsRef.current.set(nextDecorations);
	}, [activeFile, fileComments]);

	// Jump to a specific line range when triggered from the Review Drawer
	useEffect(() => {
		const editor = editorRef.current;
		const monaco = monacoRef.current;
		if (!editor || !monaco || !jumpTarget || !activeFile) return;
		if (jumpTarget.fileId !== activeFile.id) return;

		editor.revealLineInCenter(jumpTarget.startLine);
		editor.setSelection(
			new monaco.Range(jumpTarget.startLine, 1, jumpTarget.endLine, 1),
		);
	}, [jumpTarget, activeFile]);

	const handleMount: OnMount = (editor, monaco) => {
		editorRef.current = editor;
		monacoRef.current = monaco;
		decorationsRef.current = editor.createDecorationsCollection([]);

		selectionDisposableRef.current?.dispose();
		selectionDisposableRef.current = editor.onDidChangeCursorSelection((event) => {
			const fileId = activeFileIdRef.current;
			if (!fileId) return;

			const { startLineNumber, endLineNumber, startColumn, endColumn } = event.selection;
			const isSingleEmptyClick =
				startLineNumber === endLineNumber && startColumn === endColumn;

			if (isSingleEmptyClick) {
				setSelectedRange({
					fileId,
					startLine: startLineNumber,
					endLine: startLineNumber,
				});
				return;
			}

			setSelectedRange({
				fileId,
				startLine: Math.min(startLineNumber, endLineNumber),
				endLine: Math.max(startLineNumber, endLineNumber),
			});
		});
	};

	const visibleRange =
		selectedRange && activeFile && selectedRange.fileId === activeFile.id
			? selectedRange
			: null;
	const showComposer = isComposing && visibleRange !== null;

	const handleSubmitDraft = () => {
		if (!visibleRange || !draftBody.trim()) return;
		onAddComment(visibleRange, draftBody.trim());
		setDraftBody('');
		setIsComposing(false);
	};

	if (!activeFile) {
		return (
			<div className="flex flex-1 items-center justify-center bg-background text-sm text-muted-foreground">
				Select a file from the explorer to begin reviewing.
			</div>
		);
	}

	const rangeLabel = visibleRange
		? visibleRange.startLine === visibleRange.endLine
			? `L${visibleRange.startLine}`
			: `L${visibleRange.startLine}–L${visibleRange.endLine}`
		: null;

	return (
		<div className="review-readonly-editor relative flex min-h-0 flex-1 flex-col bg-[#1e1e1e]">
			<div className="min-h-0 flex-1">
				<Editor
					height="100%"
					theme="vs-dark"
					path={activeFile.filePath}
					language={activeFile.language}
					value={activeFile.code}
					onMount={handleMount}
					options={{
						readOnly: true,
						domReadOnly: true,
						contextmenu: false,
						minimap: { enabled: false },
						renderLineHighlight: 'gutter',
						scrollBeyondLastLine: false,
						fontFamily: 'var(--font-jetbrains-nerd-mono), monospace',
						fontSize: 13,
						lineNumbersMinChars: 3,
						padding: { top: 12, bottom: 12 },
					}}
				/>
			</div>

			{visibleRange && !showComposer && (
				<div className="flex items-center justify-between border-t border-border bg-card px-4 py-2">
					<span className="text-xs text-muted-foreground">
						Selected <span className="font-semibold text-foreground">{rangeLabel}</span> in{' '}
						<span className="font-mono text-foreground">{activeFile.filePath}</span>
					</span>
					<Button
						size="sm"
						onClick={() => {
							setDraftBody('');
							setIsComposing(true);
						}}
					>
						<MessageSquarePlus className="size-3.5" />
						Comment on {rangeLabel}
					</Button>
				</div>
			)}

			{visibleRange && showComposer && (
				<div className="border-t border-border bg-background/95 p-3">
					<Card size="sm">
						<CardHeader className="flex flex-row items-center justify-between pb-1">
							<CardTitle className="text-xs font-medium">
								Add review comment on {activeFile.filePath} ({rangeLabel})
							</CardTitle>
							<Button
								variant="ghost"
								size="icon-xs"
								onClick={() => setIsComposing(false)}
								aria-label="Cancel comment"
							>
								<X className="size-3.5" />
							</Button>
						</CardHeader>
						<CardContent>
							<Textarea
								value={draftBody}
								onChange={(e) => setDraftBody(e.target.value)}
								placeholder="Describe the bug, security issue, or edge case..."
								rows={3}
								autoFocus
							/>
						</CardContent>
						<CardFooter className="justify-end gap-2 pb-3">
							<Button
								variant="outline"
								size="sm"
								onClick={() => setIsComposing(false)}
							>
								Cancel
							</Button>
							<Button
								size="sm"
								disabled={!draftBody.trim()}
								onClick={handleSubmitDraft}
							>
								Save Comment
							</Button>
						</CardFooter>
					</Card>
				</div>
			)}
		</div>
	);
}
