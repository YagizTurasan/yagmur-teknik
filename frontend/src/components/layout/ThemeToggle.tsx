import { useTheme } from '../../theme/ThemeContext';
import { MoonIcon, SunIcon } from '../ui/icons';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'light' ? 'Koyu temaya geç' : 'Açık temaya geç'}
      title={theme === 'light' ? 'Koyu temaya geç' : 'Açık temaya geç'}
      className="flex h-10 w-10 items-center justify-center rounded-full text-text-muted hover:bg-surface-hover hover:text-text"
    >
      {theme === 'light' ? <MoonIcon className="h-5 w-5" /> : <SunIcon className="h-5 w-5" />}
    </button>
  );
}
