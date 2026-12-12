'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { DifficultyMeter } from '@/components/levels/difficulty-meter';
import { Badge } from '@/components/ui/badge';
import type { LevelSummary } from '@/types/review';

interface LevelsListProps {
	trackSlug: string;
	trackDescription: string;
	levels: LevelSummary[];
}

export function LevelsList({ trackSlug, trackDescription, levels }: LevelsListProps) {
	const [query, setQuery] = useState('');

	const filteredLevels = useMemo(() => {
		const trimmed = query.trim().toLowerCase();
		if (!trimmed) return levels;
		return levels.filter((level) => level.title.toLowerCase().includes(trimmed));
	}, [levels, query]);

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-12">
			<header className="flex flex-col gap-2 border-b border-border pb-6">
				<div className="flex items-center gap-3">
					<h1 className="text-2xl font-semibold tracking-tight">Levels</h1>
					<Badge variant="secondary" className="font-mono text-xs lowercase">
						{trackSlug}
					</Badge>
				</div>
				<p className="text-sm text-muted-foreground">{trackDescription}</p>
			</header>

			<div className="relative">
				<Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
				<input
					type="search"
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder="Search Problems"
					aria-label="Search Problems"
					className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
				/>
			</div>

			<div className="overflow-hidden rounded-xl border border-border bg-card">
				<div className="grid grid-cols-[64px_1fr_120px] items-center border-b border-border bg-muted/40 px-4 py-2.5 text-xs font-medium text-muted-foreground">
					<span>#</span>
					<span>Problem</span>
					<span className="text-right">Difficulty</span>
				</div>

				{filteredLevels.length === 0 ? (
					<div className="px-4 py-10 text-center text-sm text-muted-foreground">
						No problems match &ldquo;{query}&rdquo;.
					</div>
				) : (
					<ul className="divide-y divide-border">
						{filteredLevels.map((level) => (
							<li key={level.id}>
								<Link
									href={`/levels/${level.id}`}
									className="grid grid-cols-[64px_1fr_120px] items-center px-4 py-3.5 transition-colors hover:bg-muted/50"
								>
									<span className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-xs font-semibold">
										{level.orderIndex}
									</span>
									<div className="flex min-w-0 flex-col gap-0.5 pr-4">
										<span className="truncate text-sm font-medium text-foreground">
											{level.title}
										</span>
										<span className="text-xs text-muted-foreground">
											{level.fileCount} {level.fileCount === 1 ? 'file' : 'files'}
										</span>
									</div>
									<div className="flex justify-end">
										<DifficultyMeter difficulty={level.difficulty} />
									</div>
								</Link>
							</li>
						))}
					</ul>
				)}
			</div>
		</div>
	);
}
