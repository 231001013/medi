import { useState } from 'react';
import { User, Sun, Moon, Monitor, Languages, Trash2, CheckCircle2 } from 'lucide-react';

interface SettingsProps {
  displayName: string;
  onDisplayNameChange: (name: string) => void;
  onClearSessionData: () => void;
}

type Theme = 'light' | 'dark' | 'system';
type Language = 'en' | 'es' | 'fr' | 'hi' | 'ar';

const THEME_OPTIONS: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'hi', label: 'Hindi' },
  { value: 'ar', label: 'Arabic' },
];

export default function Settings({
  displayName, onDisplayNameChange, onClearSessionData,
}: SettingsProps) {
  const [theme, setTheme] = useState<Theme>('light');
  const [language, setLanguage] = useState<Language>('en');
  const [confirmClear, setConfirmClear] = useState(false);
  const [cleared, setCleared] = useState(false);

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    onClearSessionData();
    setConfirmClear(false);
    setCleared(true);
    window.setTimeout(() => setCleared(false), 2500);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          These preferences are temporary for this session and are not saved to an account.
        </p>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 border border-sky-100">
            <User className="h-5 w-5 text-sky-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Patient display name</h3>
            <p className="text-xs text-slate-500">Shown as a friendly greeting during this session.</p>
          </div>
        </div>
        <input
          value={displayName}
          onChange={(e) => onDisplayNameChange(e.target.value)}
          placeholder="Enter your name"
          className="input-field mt-4"
          maxLength={40}
        />
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 border border-amber-100">
            <Sun className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Theme preference</h3>
            <p className="text-xs text-slate-500">Dark and system themes are coming soon.</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => setTheme(value)}
              disabled={value !== 'light'}
              className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-semibold transition-colors ${
                theme === value
                  ? 'border-teal-500 bg-teal-50 text-teal-700'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100">
            <Languages className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Language preference</h3>
            <p className="text-xs text-slate-500">More languages will be available after backend integration.</p>
          </div>
        </div>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as Language)}
          className="input-field mt-4"
        >
          {LANGUAGES.map((l) => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-rose-200">
            <Trash2 className="h-5 w-5 text-rose-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-rose-900">Clear session data</h3>
            <p className="text-xs text-rose-700">
              Removes all uploaded reports and conversations from this session.
            </p>
          </div>
        </div>
        <button
          onClick={handleClear}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-700"
        >
          {confirmClear ? 'Yes, clear everything' : 'Clear session data'}
        </button>
        {cleared && (
          <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> Session data cleared.
          </p>
        )}
      </div>
    </div>
  );
}
