import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { ReviewWorkspace } from '@/components/review/review-workspace';
import { getMockLevelWorkspace } from '@/lib/mock-data';

async function LevelWorkspaceLoader({
	params,
}: {
	params: Promise<{ levelId: string }>;
}) {
	const { levelId } = await params;
	const data = getMockLevelWorkspace(levelId);

	if (!data) {
		notFound();
	}

	return (
		<ReviewWorkspace
			workspace={data.workspace}
			expectedBugs={data.expectedBugs}
		/>
	);
}

export default function LevelPage({
	params,
}: {
	params: Promise<{ levelId: string }>;
}) {
	return (
		<Suspense
			fallback={
				<div className="flex h-screen items-center justify-center bg-background text-xs text-muted-foreground">
					Loading review workspace...
				</div>
			}
		>
			<LevelWorkspaceLoader params={params} />
		</Suspense>
	);
}
