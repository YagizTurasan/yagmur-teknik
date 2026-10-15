import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { ChevronDownIcon, LogoutIcon } from '../ui/icons';
import { ChangePasswordModal } from './ChangePasswordModal';

export function UserMenu() {
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  if (!user) return null;

  const initial = (user.fullName ?? user.username).charAt(0).toUpperCase();

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-2.5 hover:bg-surface-hover"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-100 text-sm font-bold text-accent-700">
          {initial}
        </span>
        <span className="hidden text-sm font-semibold text-text sm:inline">
          {user.fullName ?? user.username}
        </span>
        <ChevronDownIcon className="h-4 w-4 text-text-muted" />
      </button>

      {isOpen && (
        <div className="absolute right-0 z-40 mt-2 w-52 rounded-card border border-border bg-surface p-1.5 shadow-soft">
          <button
            type="button"
            onClick={() => {
              setIsPasswordModalOpen(true);
              setIsOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-text hover:bg-surface-hover"
          >
            Şifre değiştir
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-error hover:bg-error-bg"
          >
            <LogoutIcon className="h-4 w-4" />
            Çıkış yap
          </button>
        </div>
      )}

      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </div>
  );
}
