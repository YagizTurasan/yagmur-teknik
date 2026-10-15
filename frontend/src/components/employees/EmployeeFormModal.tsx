import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { useCreateEmployee, useUpdateEmployee } from '../../hooks/useEmployees';
import { useToast } from '../ui/ToastProvider';
import { extractErrorMessage } from '../../lib/api-client';
import type { Employee } from '../../types';

interface EmployeeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee?: Employee | null;
}

export function EmployeeFormModal({ isOpen, onClose, employee }: EmployeeFormModalProps) {
  const isEditing = Boolean(employee);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const createEmployee = useCreateEmployee();
  const updateEmployee = useUpdateEmployee();
  const { showSuccess } = useToast();

  useEffect(() => {
    if (isOpen) {
      setFullName(employee?.fullName ?? '');
      setPhone(employee?.phone ?? '');
      setEmail(employee?.email ?? '');
      setNotes(employee?.notes ?? '');
      setError(null);
    }
  }, [isOpen, employee]);

  const isSaving = createEmployee.isPending || updateEmployee.isPending;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const input = {
      fullName,
      phone,
      email: email || undefined,
      notes: notes || undefined,
    };

    try {
      if (isEditing && employee) {
        await updateEmployee.mutateAsync({ id: employee.id, input });
        showSuccess('Çalışan güncellendi.');
      } else {
        await createEmployee.mutateAsync(input);
        showSuccess('Çalışan eklendi.');
      }
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Çalışan kaydedilemedi.'));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? 'Çalışanı düzenle' : 'Yeni çalışan'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Ad Soyad"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          autoFocus
        />
        <Input
          label="Telefon"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          hint="Örn: 0555 123 45 67 ya da +90 555 123 45 67 — otomatik olarak normalize edilir."
          required
        />
        <Input
          label="E-posta (opsiyonel)"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Not (opsiyonel)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        {error && (
          <div className="rounded-xl bg-error-bg px-3.5 py-2.5 text-sm font-medium text-error">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Vazgeç
          </Button>
          <Button type="submit" isLoading={isSaving}>
            Kaydet
          </Button>
        </div>
      </form>
    </Modal>
  );
}
