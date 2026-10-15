import { useState, type FormEvent } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { useChangePassword } from '../../hooks/useChangePassword';
import { useToast } from '../ui/ToastProvider';
import { extractErrorMessage } from '../../lib/api-client';

export function ChangePasswordModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const changePassword = useChangePassword();
  const { showSuccess } = useToast();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      await changePassword.mutateAsync({
        current_password: currentPassword,
        new_password: newPassword,
      });
      showSuccess('Şifreniz güncellendi.');
      setCurrentPassword('');
      setNewPassword('');
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Şifre değiştirilemedi.'));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Şifre değiştir" size="sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Mevcut şifre"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />
        <Input
          label="Yeni şifre"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          hint="En az 8 karakter, en az bir harf ve bir rakam içermeli."
          required
        />
        {error && (
          <div className="rounded-xl bg-error-bg px-3.5 py-2.5 text-sm font-medium text-error">
            {error}
          </div>
        )}
        <Button type="submit" isLoading={changePassword.isPending} className="w-full">
          Şifreyi güncelle
        </Button>
      </form>
    </Modal>
  );
}
