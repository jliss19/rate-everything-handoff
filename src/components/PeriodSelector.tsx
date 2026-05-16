export type TimePeriod = 'day' | 'week' | 'month' | 'all';

export const PERIOD_OPTIONS: { label: string; value: TimePeriod }[] = [
  { label: "Today", value: "day" },
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
  { label: "All Time", value: "all" },
];

export function getSince(period: TimePeriod): number {
  const now = Date.now();
  if (period === 'day') return now - 24 * 60 * 60 * 1000;
  if (period === 'week') return now - 7 * 24 * 60 * 60 * 1000;
  if (period === 'month') return now - 30 * 24 * 60 * 60 * 1000;
  return 0;
}

interface Props {
  value: TimePeriod;
  onChange: (p: TimePeriod) => void;
}

export const PeriodSelector = ({ value, onChange }: Props) => (
  <div className="flex gap-1 flex-wrap">
    {PERIOD_OPTIONS.map(({ label, value: v }) => (
      <button
        key={v}
        onClick={() => onChange(v)}
        className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
          value === v
            ? "bg-primary text-primary-foreground border-primary"
            : "bg-card border-border hover:bg-muted"
        }`}
      >
        {label}
      </button>
    ))}
  </div>
);
