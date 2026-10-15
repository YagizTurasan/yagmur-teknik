import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Checkbox } from '../ui/Checkbox';
import { Button } from '../ui/Button';
import { EmployeeMultiSelect } from './EmployeeMultiSelect';
import { useQuickSend } from '../../hooks/useTasks';
import { useToast } from '../ui/ToastProvider';
import { extractErrorMessage } from '../../lib/api-client';
import type { NotificationChannel } from '../../types';

interface QuickSendModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const EMPLOYEE_CHANNEL_OPTIONS: { value: NotificationChannel; label: string }[] = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'E-posta' },
];

const MANAGER_CHANNEL_OPTIONS: { value: NotificationChannel; label: string }[] = [
  { value: 'panel', label: 'Panel bildirimi' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'E-posta' },
];

export function QuickSendModal({ isOpen, onClose }: QuickSendModalProps) {
  const [title, setTitle] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [employeeChannels, setEmployeeChannels] = useState<NotificationChannel[]>(['whatsapp']);
  const [managerChannels, setManagerChannels] = useState<NotificationChannel[]>(['panel']);
  const [recipientIds, setRecipientIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const quickSend = useQuickSend();
  const { showSuccess } = useToast();

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setMessageBody('');
      setEmployeeChannels(['whatsapp']);
      setManagerChannels(['panel']);
      setRecipientIds([]);
      setError(null);
    }
  }, [isOpen]);

  const toggleChannel = (
    list: NotificationChannel[],
    setList: (v: NotificationChannel[]) => void,
    value: NotificationChannel,
  ) => {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (employeeChannels.length === 0) {
      setError('En az bir çalışan bildirim kanalı seçilmeli.');
      return;
    }
    if (managerChannels.length === 0) {
      setError('En az bir yönetici bildirim kanalı seçilmeli.');
      return;
    }
    if (recipientIds.length === 0) {
      setError('En az bir alıcı seçilmeli.');
      return;
    }

    try {
      const result = await quickSend.mutateAsync({
        title,
        message_body: messageBody,
        employee_channels: employeeChannels,
        manager_channels: managerChannels,
        recipient_employee_ids: recipientIds,
      });
      showSuccess(`Hızlı gönderim yapıldı: ${result.assignments.length} alıcıya gönderildi.`);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Hızlı gönderim yapılamadı.'));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Hızlı gönder" size="lg">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <p className="text-sm text-text-muted">
          Bu mesaj kaydedilmeden, tek seferlik olarak seçilen alıcılara hemen gönderilir.
        </p>
        <Input label="Başlık" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text">Mesaj</label>
          <textarea
            value={messageBody}
            onChange={(e) => setMessageBody(e.target.value)}
            required
            rows={3}
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text placeholder:text-text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:border-accent-500"
          />
        </div>

        <EmployeeMultiSelect value={recipientIds} onChange={setRecipientIds} />

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-text">Çalışana bildirim kanalı</span>
            {EMPLOYEE_CHANNEL_OPTIONS.map((opt) => (
              <Checkbox
                key={opt.value}
                id={`quick-employee-channel-${opt.value}`}
                label={opt.label}
                checked={employeeChannels.includes(opt.value)}
                onChange={() => toggleChannel(employeeChannels, setEmployeeChannels, opt.value)}
              />
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-text">Yöneticiye bildirim kanalı</span>
            {MANAGER_CHANNEL_OPTIONS.map((opt) => (
              <Checkbox
                key={opt.value}
                id={`quick-manager-channel-${opt.value}`}
                label={opt.label}
                checked={managerChannels.includes(opt.value)}
                onChange={() => toggleChannel(managerChannels, setManagerChannels, opt.value)}
              />
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-error-bg px-3.5 py-2.5 text-sm font-medium text-error">{error}</div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Vazgeç
          </Button>
          <Button type="submit" variant="primary" isLoading={quickSend.isPending}>
            Şimdi gönder
          </Button>
        </div>
      </form>
    </Modal>
  );
}
