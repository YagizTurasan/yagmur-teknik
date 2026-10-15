import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Checkbox } from '../ui/Checkbox';
import { Button } from '../ui/Button';
import { EmployeeMultiSelect } from './EmployeeMultiSelect';
import { ScheduleFields } from './ScheduleFields';
import { useCreateTask, useUpdateTask, type ScheduleInput } from '../../hooks/useTasks';
import { useToast } from '../ui/ToastProvider';
import { extractErrorMessage } from '../../lib/api-client';
import type { NotificationChannel, TaskDetail, TaskTriggerType } from '../../types';

interface TaskFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  task?: TaskDetail | null;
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

function defaultSchedule(): ScheduleInput {
  return { timezone: 'Europe/Istanbul', simple_config: { mode: 'daily', hour: 9, minute: 0 } };
}

export function TaskFormModal({ isOpen, onClose, task }: TaskFormModalProps) {
  const isEditing = Boolean(task);
  const [title, setTitle] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [triggerType, setTriggerType] = useState<TaskTriggerType>('manual');
  const [employeeChannels, setEmployeeChannels] = useState<NotificationChannel[]>(['whatsapp']);
  const [managerChannels, setManagerChannels] = useState<NotificationChannel[]>(['panel']);
  const [recipientIds, setRecipientIds] = useState<string[]>([]);
  const [schedule, setSchedule] = useState<ScheduleInput>(defaultSchedule());
  const [overdueAfterMinutes, setOverdueAfterMinutes] = useState(120);
  const [error, setError] = useState<string | null>(null);

  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const { showSuccess } = useToast();

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (task) {
      setTitle(task.title);
      setMessageBody(task.messageBody);
      setTriggerType(task.triggerType);
      setEmployeeChannels(task.employeeChannels);
      setManagerChannels(task.managerChannels);
      setRecipientIds(task.recipients.map((r) => r.employeeId));
      setOverdueAfterMinutes(task.overdueAfterMinutes ?? 120);
      setSchedule(
        task.schedule
          ? {
              timezone: task.schedule.timezone,
              cron_expression: task.schedule.simpleConfig ? undefined : task.schedule.cronExpression,
              simple_config: (task.schedule.simpleConfig ?? undefined) as ScheduleInput['simple_config'],
            }
          : defaultSchedule(),
      );
    } else {
      setTitle('');
      setMessageBody('');
      setTriggerType('manual');
      setEmployeeChannels(['whatsapp']);
      setManagerChannels(['panel']);
      setRecipientIds([]);
      setSchedule(defaultSchedule());
      setOverdueAfterMinutes(120);
    }
  }, [isOpen, task]);

  const isSaving = createTask.isPending || updateTask.isPending;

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

    const input = {
      title,
      message_body: messageBody,
      trigger_type: triggerType,
      employee_channels: employeeChannels,
      manager_channels: managerChannels,
      recipient_employee_ids: recipientIds,
      schedule: triggerType === 'scheduled' ? schedule : undefined,
      overdue_after_minutes: overdueAfterMinutes,
    };

    try {
      if (isEditing && task) {
        await updateTask.mutateAsync({ id: task.id, input });
        showSuccess('Görev güncellendi.');
      } else {
        await createTask.mutateAsync(input);
        showSuccess('Görev oluşturuldu.');
      }
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Görev kaydedilemedi.'));
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? 'Görevi düzenle' : 'Yeni görev'} size="lg">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input label="Başlık" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text">Mesaj</label>
          <textarea
            value={messageBody}
            onChange={(e) => setMessageBody(e.target.value)}
            required
            rows={3}
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-text placeholder:text-text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:border-accent-500"
            placeholder="Çalışana gönderilecek görev metni"
          />
        </div>

        <Select
          label="Tetikleme türü"
          value={triggerType}
          onChange={(e) => setTriggerType(e.target.value as TaskTriggerType)}
        >
          <option value="manual">Manuel (elle tetiklenir)</option>
          <option value="scheduled">Zamanlanmış</option>
        </Select>

        {triggerType === 'scheduled' && <ScheduleFields value={schedule} onChange={setSchedule} />}

        <Input
          label="Gecikme eşiği (dakika)"
          type="number"
          min={1}
          max={43200}
          value={overdueAfterMinutes}
          onChange={(e) => setOverdueAfterMinutes(Number(e.target.value) || 120)}
          hint="Bir gönderim bu kadar dakika 'Bekliyor' kalırsa panelde 'Geciken' sayılır. Varsayılan: 120 (2 saat)."
        />

        <EmployeeMultiSelect value={recipientIds} onChange={setRecipientIds} />

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-text">Çalışana bildirim kanalı</span>
            {EMPLOYEE_CHANNEL_OPTIONS.map((opt) => (
              <Checkbox
                key={opt.value}
                id={`employee-channel-${opt.value}`}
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
                id={`manager-channel-${opt.value}`}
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
          <Button type="submit" isLoading={isSaving}>
            Kaydet
          </Button>
        </div>
      </form>
    </Modal>
  );
}
