import type { ReactNode } from 'react';
import {
  Archive as ArchiveIcon,
  CalendarClock,
  Clock,
  FileText,
  HardDrive,
  LayoutDashboard,
  Plus,
} from 'lucide-react';
import type { PageId } from '../../types/note';

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof LayoutDashboard;
  count?: number;
}

interface AppShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onNewNote: () => void;
  counts: {
    workspace: number;
    timeline: number;
    archive: number;
  };
  children: ReactNode;
}

export function AppShell({
  activePage,
  onNavigate,
  onNewNote,
  counts,
  children,
}: AppShellProps) {
  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'my-notes', label: 'My Notes', icon: FileText, count: counts.workspace },
    { id: 'timeline', label: 'Timeline', icon: CalendarClock, count: counts.timeline },
    { id: 'archive', label: 'Archive', icon: ArchiveIcon, count: counts.archive },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-slate-900 leading-tight">
              Lapse
            </div>
            <div className="text-[11px] text-slate-500 leading-tight">
              Time-aware notes
            </div>
          </div>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={onNewNote}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Note
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-slate-900' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`text-xs tabular-nums px-1.5 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-white text-slate-700 border border-slate-200'
                        : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 text-xs text-slate-500 flex items-start gap-2">
          <HardDrive className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
          <span className="leading-relaxed">
            Stored locally in this browser via IndexedDB. No cloud sync.
          </span>
        </div>
      </aside>

      {/* Mobile / Tablet Header */}
      <header className="lg:hidden sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-slate-900 text-white flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              Lapse
            </span>
          </div>
          <button
            type="button"
            onClick={onNewNote}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Note
          </button>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="px-2 pb-2 grid grid-cols-4 gap-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`inline-flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
                {typeof item.count === 'number' && (
                  <span
                    className={`tabular-nums px-1 rounded text-[10px] shrink-0 ${
                      isActive ? 'bg-slate-700 text-slate-100' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-60 min-w-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
