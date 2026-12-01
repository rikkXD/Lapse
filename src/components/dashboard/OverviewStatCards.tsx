import { AlertCircle, CalendarClock, CheckCircle2, FileText } from 'lucide-react';

interface OverviewStatCardsProps {
  totalActive: number;
  upcomingDeadlines: number;
  urgentCount: number;
  recentlyCompletedCount: number;
}

export function OverviewStatCards({
  totalActive,
  upcomingDeadlines,
  urgentCount,
  recentlyCompletedCount,
}: OverviewStatCardsProps) {
  const stats = [
    {
      label: 'Active Notes',
      value: totalActive,
      icon: FileText,
      tone: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Upcoming Deadlines',
      value: upcomingDeadlines,
      icon: CalendarClock,
      tone: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Urgent (1–2 days)',
      value: urgentCount,
      icon: AlertCircle,
      tone: urgentCount > 0 ? 'text-rose-700 bg-rose-50' : 'text-slate-600 bg-slate-100',
    },
    {
      label: 'Completed (7d active)',
      value: recentlyCompletedCount,
      icon: CheckCircle2,
      tone: 'text-emerald-700 bg-emerald-50',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-xs text-slate-500">{stat.label}</div>
              <div className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
                {stat.value}
              </div>
            </div>
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${stat.tone}`}
            >
              <Icon className="w-4 h-4" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
