'use client';

import { FileCode2, X } from 'lucide-react';
import type { LevelFile } from '@/db/schema';
import { cn } from '@/lib/utils';

interface EditorTabBarProps {
	openFiles: LevelFile[];
	activeFileId: string | null;
	onSelectTab: (fileId: string) => void;
	onCloseTab: (fileId: string) => void;
}

export function EditorTabBar({
	openFiles,
	activeFileId,
	onSelectTab,
	onCloseTab,
}: EditorTabBarProps) {
	if (openFiles.length === 0) {
		return (
			<div className="flex h-10 items-center border-b border-border bg-muted/20 px-3 text-xs text-muted-foreground">
				No files open
			</div>
		);
	}

	return (
		<div
			role="tablist"
			aria-label="Open files"
			className="flex h-10 items-center overflow-x-auto border-b border-border bg-muted/20"
		>
			{openFiles.map((file) => {
				const isActive = file.id === activeFileId;
				return (
					<div
						key={file.id}
						role="tab"
						aria-selected={isActive}
						className={cn(
							'group flex h-full shrink-0 items-center gap-2 border-r border-border px-3 text-xs transition-colors',
							isActive
								? 'bg-background font-medium text-foreground'
								: 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
						)}
					>
						<button
							type="button"
							onClick={() => onSelectTab(file.id)}
							className="flex items-center gap-1.5 outline-none"
						>
							<FileCode2 className="size-3.5 shrink-0" />
							<span>{file.filePath}</span>
						</button>
						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								onCloseTab(file.id);
							}}
							aria-label={`Close ${file.filePath}`}
							className="rounded p-0.5 text-muted-foreground opacity-70 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100"
						>
							<X className="size-3" />
						</button>
					</div>
				);
			})}
		</div>
	);
}
