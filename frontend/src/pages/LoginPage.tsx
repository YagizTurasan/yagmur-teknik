import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import logo from '../assets/images/logo.png';

export function LoginPage() {
  const { user, login, isLoggingIn, loginError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  if (user) {
    const from = (location.state as { from?: Location })?.from?.pathname ?? '/';
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await login({ username, password });
      navigate('/', { replace: true });
    } catch {
      // Hata mesajı loginError üzerinden zaten gösteriliyor.
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <div className="rounded-2xl bg-white px-6 py-4 shadow-soft">
            <img src={logo} alt="Yağmur Teknik" className="h-9 w-auto" />
          </div>
          <p className="text-sm text-text-muted">Görev Takip Paneli</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-card border border-border bg-surface p-6 shadow-soft"
        >
          <h2 className="text-base font-bold text-text">Giriş yap</h2>

          <Input
            label="Kullanıcı adı"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoFocus
          />
          <Input
            label="Şifre"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {loginError && (
            <div className="rounded-xl bg-error-bg px-3.5 py-2.5 text-sm font-medium text-error">
              {loginError}
            </div>
          )}

          <Button type="submit" isLoading={isLoggingIn} className="mt-1 w-full">
            Giriş yap
          </Button>
        </form>
      </div>
    </div>
  );
}
