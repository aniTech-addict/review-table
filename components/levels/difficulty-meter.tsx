import { cn } from '@/lib/utils';
import type { DifficultyScore } from '@/types/review';

interface DifficultyMeterProps {
	difficulty: DifficultyScore;
	className?: string;
}

export function DifficultyMeter({ difficulty, className }: DifficultyMeterProps) {
	const activeColor =
		difficulty <= 2
			? 'bg-emerald-500'
			: difficulty === 3
				? 'bg-amber-500'
				: 'bg-rose-500';

	return (
		<div
			className={cn('inline-flex items-end gap-1', className)}
			aria-label={`Difficulty ${difficulty} out of 5`}
			title={`Difficulty ${difficulty} / 5`}
		>
			{Array.from({ length: 5 }, (_, index) => {
				const isFilled = index < difficulty;
				return (
					<span
						key={index}
						className={cn(
							'w-1.5 rounded-xs transition-colors',
							index === 0 && 'h-2.5',
							index === 1 && 'h-3',
							index === 2 && 'h-3.5',
							index === 3 && 'h-4',
							index === 4 && 'h-4.5',
							isFilled ? activeColor : 'bg-zinc-200 dark:bg-zinc-800',
						)}
					/>
				);
			})}
		</div>
	);
}
