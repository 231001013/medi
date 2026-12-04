import { Menu, MessageSquarePlus } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
  actionLabel?: string;
  onAction?: () => void;
}

export default function Header({ title, subtitle, onMenuClick, actionLabel, onAction }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="flex items-center gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold text-slate-900">{title}</h2>
          {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
        </div>
        {actionLabel && onAction && (
          <button onClick={onAction} className="btn-primary !px-4 !py-2">
            <MessageSquarePlus className="h-4 w-4" />
            {actionLabel}
          </button>
        )}
      </div>
    </header>
  );
}
