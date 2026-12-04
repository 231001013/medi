import {
  LayoutDashboard, MessageSquarePlus, FileText, History, HelpCircle, Settings, Activity, X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type PageId =
  | 'dashboard' | 'chat' | 'reports' | 'history' | 'help' | 'settings';

export const NAV_ITEMS: { id: PageId; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'chat', label: 'New Conversation', icon: MessageSquarePlus },
  { id: 'reports', label: 'My Reports', icon: FileText },
  { id: 'history', label: 'Chat History', icon: History },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  page: PageId;
  onNavigate: (page: PageId) => void;
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ page, onNavigate, open, onClose }: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center gap-3 px-5 py-6 border-b border-slate-100">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 shadow-md shadow-teal-600/20">
          <Activity className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900 leading-tight">MediGuide AI</h1>
          <p className="text-xs text-slate-500">Hospital Report Assistant</p>
        </div>
        <button
          onClick={onClose}
          className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 md:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = page === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-teal-50 text-teal-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`h-[18px] w-[18px] ${active ? 'text-teal-600' : 'text-slate-400'}`} />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="rounded-xl bg-sky-50 border border-sky-100 p-3">
          <p className="text-xs font-semibold text-sky-900">Medical safety notice</p>
          <p className="mt-1 text-[11px] leading-relaxed text-sky-700">
            MediGuide AI explains reports in simple words. It never diagnoses or prescribes — always
            consult your doctor.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:block fixed inset-y-0 left-0 w-64 z-30">{content}</aside>
      <div
        className={`fixed inset-0 z-40 bg-slate-900/40 transition-opacity md:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />
      <aside
        className={`fixed inset-y-0 left-0 w-64 z-50 transition-transform duration-200 md:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {content}
      </aside>
    </>
  );
}
