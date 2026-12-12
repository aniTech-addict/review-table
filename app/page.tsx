import { LevelsList } from '@/components/levels/levels-list';
import { getMockTrackAndLevels } from '@/lib/mock-data';

export default function HomePage() {
	const { track, levels } = getMockTrackAndLevels();

	return (
		<main className="min-h-screen bg-background text-foreground">
			<LevelsList
				trackSlug={track.slug}
				trackDescription={track.description}
				levels={levels}
			/>
		</main>
	);
}
