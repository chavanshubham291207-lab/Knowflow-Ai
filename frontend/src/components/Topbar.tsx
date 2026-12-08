import { Menu, User } from 'lucide-react';

interface TopbarProps {
  onMenuClick: () => void;
}

export function Topbar({ onMenuClick }: TopbarProps) {
  return (
    <header className="h-16 border-b border-outline-variant bg-surface-container-low/80 backdrop-blur px-4 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-outline-variant bg-surface-container text-on-surface-variant hover:text-on-surface"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider text-on-surface-variant">
            Workspace
          </span>
          <span className="text-outline-variant">/</span>
          <span className="text-sm font-medium text-on-surface">Default Workspace</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant">
          <div className="w-6 h-6 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
            <User className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-medium text-on-surface hidden sm:inline">
            Workspace Member
          </span>
        </div>
      </div>
    </header>
  );
}
