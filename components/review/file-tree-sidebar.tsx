'use client';

import { useState } from 'react';
import {
	ChevronDown,
	ChevronRight,
	FileCode2,
	Folder,
	FolderOpen,
	PanelLeftClose,
	PanelLeftOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { FileTreeNode } from '@/types/review';

interface FileTreeSidebarProps {
	nodes: FileTreeNode[];
	activeFileId: string | null;
	onSelectFile: (fileId: string) => void;
}

export function FileTreeSidebar({ nodes, activeFileId, onSelectFile }: FileTreeSidebarProps) {
	const [collapsed, setCollapsed] = useState(false);

	if (collapsed) {
		return (
			<aside className="flex w-11 shrink-0 flex-col items-center border-r border-border bg-muted/20 py-2">
				<Button
					variant="ghost"
					size="icon-sm"
					onClick={() => setCollapsed(false)}
					aria-label="Expand file explorer"
					title="Expand file explorer"
				>
					<PanelLeftOpen className="size-4" />
				</Button>
			</aside>
		);
	}

	return (
		<aside className="flex w-60 shrink-0 flex-col border-r border-border bg-muted/20">
			<div className="flex h-10 items-center justify-between border-b border-border px-3">
				<span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
					Explorer
				</span>
				<Button
					variant="ghost"
					size="icon-xs"
					onClick={() => setCollapsed(true)}
					aria-label="Collapse file explorer"
					title="Collapse file explorer"
				>
					<PanelLeftClose className="size-3.5" />
				</Button>
			</div>
			<div className="flex-1 overflow-y-auto p-2">
				<TreeBranch
					nodes={nodes}
					depth={0}
					activeFileId={activeFileId}
					onSelectFile={onSelectFile}
				/>
			</div>
		</aside>
	);
}

interface TreeBranchProps {
	nodes: FileTreeNode[];
	depth: number;
	activeFileId: string | null;
	onSelectFile: (fileId: string) => void;
}

function TreeBranch({ nodes, depth, activeFileId, onSelectFile }: TreeBranchProps) {
	return (
		<ul className="flex flex-col gap-0.5">
			{nodes.map((node) =>
				node.type === 'folder' ? (
					<FolderRow
						key={node.path}
						node={node}
						depth={depth}
						activeFileId={activeFileId}
						onSelectFile={onSelectFile}
					/>
				) : (
					<li key={node.fileId}>
						<button
							type="button"
							onClick={() => onSelectFile(node.fileId)}
							style={{ paddingLeft: `${depth * 12 + 8}px` }}
							className={cn(
								'flex w-full items-center gap-2 rounded-md py-1.5 pr-2 text-left text-xs transition-colors',
								activeFileId === node.fileId
									? 'bg-accent font-medium text-accent-foreground'
									: 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
							)}
						>
							<FileCode2 className="size-3.5 shrink-0" />
							<span className="truncate">{node.name}</span>
						</button>
					</li>
				),
			)}
		</ul>
	);
}

function FolderRow({
	node,
	depth,
	activeFileId,
	onSelectFile,
}: {
	node: Extract<FileTreeNode, { type: 'folder' }>;
	depth: number;
	activeFileId: string | null;
	onSelectFile: (fileId: string) => void;
}) {
	const [open, setOpen] = useState(true);

	return (
		<li>
			<button
				type="button"
				onClick={() => setOpen((prev) => !prev)}
				style={{ paddingLeft: `${depth * 12 + 8}px` }}
				className="flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-xs text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
			>
				{open ? (
					<ChevronDown className="size-3.5 shrink-0" />
				) : (
					<ChevronRight className="size-3.5 shrink-0" />
				)}
				{open ? (
					<FolderOpen className="size-3.5 shrink-0 text-amber-500" />
				) : (
					<Folder className="size-3.5 shrink-0 text-amber-500" />
				)}
				<span className="truncate font-medium">{node.name}</span>
			</button>
			{open && (
				<TreeBranch
					nodes={node.children}
					depth={depth + 1}
					activeFileId={activeFileId}
					onSelectFile={onSelectFile}
				/>
			)}
		</li>
	);
}
