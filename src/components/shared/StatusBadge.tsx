import type { DeadlineUrgency } from '../../types/note';
import { URGENCY_META } from '../../utils/statusUtils';

interface StatusBadgeProps {
  status: DeadlineUrgency;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const meta = URGENCY_META[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      } ${meta.badgeClassName}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClassName}`} />
      {meta.label}
    </span>
  );
}
