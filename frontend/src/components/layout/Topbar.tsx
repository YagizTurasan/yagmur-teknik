import { MenuIcon } from '../ui/icons';
import { ThemeToggle } from './ThemeToggle';
import { NotificationBell } from './NotificationBell';
import { WhatsappStatusIndicator } from './WhatsappStatusIndicator';
import { UserMenu } from './UserMenu';

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Menüyü aç"
          className="flex h-10 w-10 items-center justify-center rounded-full text-text-muted hover:bg-surface-hover lg:hidden"
        >
          <MenuIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5">
        <WhatsappStatusIndicator />
        <ThemeToggle />
        <NotificationBell />
        <UserMenu />
      </div>
    </header>
  );
}
