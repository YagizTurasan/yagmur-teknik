import { useEffect, useState } from 'react';
import { Card, CardBody, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Checkbox } from '../components/ui/Checkbox';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { ChangePasswordModal } from '../components/layout/ChangePasswordModal';
import { useSettings, useTestSmtp, useUpdateSetting } from '../hooks/useSettings';
import { useToast } from '../components/ui/ToastProvider';
import { extractErrorMessage } from '../lib/api-client';

// Backend'deki SECRET_UNCHANGED_SENTINEL ile birebir aynı olmalı (settings.service.ts).
// GET /settings, gerçek şifreyi asla döndürmez — bunun yerine bu işaretçiyi gönderir.
const SECRET_UNCHANGED = '__UNCHANGED__';

interface SettingsForm {
  manager_notify_phone: string;
  manager_notify_email: string;
  default_timezone: string;
  whatsapp_employee_message_template: string;
  whatsapp_manager_notification_template: string;
  require_code_for_completion: boolean;
  smtp_host: string;
  smtp_port: number;
  smtp_secure: boolean;
  smtp_user: string;
  smtp_from: string;
}

const EMPTY_FORM: SettingsForm = {
  manager_notify_phone: '',
  manager_notify_email: '',
  default_timezone: 'Europe/Istanbul',
  whatsapp_employee_message_template: '',
  whatsapp_manager_notification_template: '',
  require_code_for_completion: false,
  smtp_host: '',
  smtp_port: 587,
  smtp_secure: false,
  smtp_user: '',
  smtp_from: '',
};

export function SettingsPage() {
  const settings = useSettings();
  const updateSetting = useUpdateSetting();
  const testSmtp = useTestSmtp();
  const { showSuccess, showError } = useToast();

  const [form, setForm] = useState<SettingsForm>(EMPTY_FORM);
  // Şifre alanı özel: sunucudan gerçek değer hiç gelmez, sadece "ayarlı mı" bilgisi gelir.
  // Kullanıcı bu alana bir şey yazmadıkça kaydetme sırasında mevcut şifre korunur.
  const [smtpPasswordSet, setSmtpPasswordSet] = useState(false);
  const [smtpPasswordInput, setSmtpPasswordInput] = useState('');
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ ok: boolean; message: string } | null>(
    null,
  );

  useEffect(() => {
    if (!settings.data) return;
    const byKey = Object.fromEntries(settings.data.map((s) => [s.key, s.value]));
    setForm({
      manager_notify_phone: (byKey.manager_notify_phone as string) ?? '',
      manager_notify_email: (byKey.manager_notify_email as string) ?? '',
      default_timezone: (byKey.default_timezone as string) ?? 'Europe/Istanbul',
      whatsapp_employee_message_template: (byKey.whatsapp_employee_message_template as string) ?? '',
      whatsapp_manager_notification_template: (byKey.whatsapp_manager_notification_template as string) ?? '',
      require_code_for_completion: Boolean(byKey.require_code_for_completion),
      smtp_host: (byKey.smtp_host as string) ?? '',
      smtp_port: typeof byKey.smtp_port === 'number' ? (byKey.smtp_port as number) : 587,
      smtp_secure: Boolean(byKey.smtp_secure),
      smtp_user: (byKey.smtp_user as string) ?? '',
      smtp_from: (byKey.smtp_from as string) ?? '',
    });
    setSmtpPasswordSet(byKey.smtp_pass === SECRET_UNCHANGED);
    setSmtpPasswordInput('');
  }, [settings.data]);

  const saveAll = async () => {
    const smtpPasswordValue = smtpPasswordInput.trim()
      ? smtpPasswordInput.trim()
      : smtpPasswordSet
        ? SECRET_UNCHANGED
        : '';

    await Promise.all([
      ...(Object.keys(form) as (keyof SettingsForm)[]).map((key) =>
        updateSetting.mutateAsync({ key, value: form[key] }),
      ),
      updateSetting.mutateAsync({ key: 'smtp_pass', value: smtpPasswordValue }),
    ]);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSmtpTestResult(null);
    try {
      await saveAll();
      showSuccess('Ayarlar kaydedildi.');
    } catch (err) {
      showError(extractErrorMessage(err, 'Ayarlar kaydedilemedi.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestSmtp = async () => {
    setSmtpTestResult(null);
    try {
      await saveAll();
      const result = await testSmtp.mutateAsync();
      setSmtpTestResult(result);
    } catch (err) {
      setSmtpTestResult({ ok: false, message: extractErrorMessage(err, 'Bağlantı test edilemedi.') });
    }
  };

  if (settings.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-extrabold text-text">Ayarlar</h1>
        <p className="text-sm text-text-muted">Bildirim tercihleri ve sistem ayarları.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Yönetici bildirimleri</CardTitle>
        </CardHeader>
        <CardBody className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Bildirim telefonu"
              value={form.manager_notify_phone}
              onChange={(e) => setForm((f) => ({ ...f, manager_notify_phone: e.target.value }))}
              hint="Erkan Bey'in WhatsApp bildirimlerini alacağı numara."
            />
            <Input
              label="Bildirim e-postası"
              type="email"
              value={form.manager_notify_email}
              onChange={(e) => setForm((f) => ({ ...f, manager_notify_email: e.target.value }))}
              hint="Erkan Bey'in e-posta bildirimlerini alacağı adres."
            />
          </div>
          <Input
            label="Varsayılan saat dilimi"
            value={form.default_timezone}
            onChange={(e) => setForm((f) => ({ ...f, default_timezone: e.target.value }))}
            className="max-w-xs"
          />
          <Checkbox
            label="Tamamlama için kod zorunlu olsun"
            description='Açıksa çalışan WhatsApp yanıtında kısa kodu ("G-142 tamam") yazmak zorunda kalır.'
            checked={form.require_code_for_completion}
            onChange={(e) => setForm((f) => ({ ...f, require_code_for_completion: e.target.checked }))}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>E-posta (SMTP) ayarları</CardTitle>
        </CardHeader>
        <CardBody className="flex flex-col gap-4">
          <p className="text-sm text-text-muted">
            Görev bildirimleri ve "Görevi Tamamladım" onay linkleri bu sunucu üzerinden gönderilir.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="SMTP sunucusu"
              value={form.smtp_host}
              onChange={(e) => setForm((f) => ({ ...f, smtp_host: e.target.value }))}
              placeholder="smtp.gmail.com"
            />
            <Input
              label="Port"
              type="number"
              value={form.smtp_port}
              onChange={(e) => setForm((f) => ({ ...f, smtp_port: Number(e.target.value) || 587 }))}
            />
            <Input
              label="Kullanıcı adı"
              value={form.smtp_user}
              onChange={(e) => setForm((f) => ({ ...f, smtp_user: e.target.value }))}
              placeholder="ornek@gmail.com"
            />
            <Input
              label="Şifre / uygulama şifresi"
              type="password"
              value={smtpPasswordInput}
              onChange={(e) => setSmtpPasswordInput(e.target.value)}
              placeholder={smtpPasswordSet ? '••••••••  (değiştirmek için yeni şifre girin)' : ''}
              hint={smtpPasswordSet ? 'Bir şifre ayarlı. Değiştirmek istemiyorsanız boş bırakın.' : undefined}
            />
          </div>
          <Checkbox
            label="SSL/TLS kullan"
            description='465 gibi baştan şifreli portlar için işaretleyin; 587 gibi STARTTLS portları için kapalı bırakın.'
            checked={form.smtp_secure}
            onChange={(e) => setForm((f) => ({ ...f, smtp_secure: e.target.checked }))}
          />
          <Input
            label="Gönderen adı ve adresi"
            value={form.smtp_from}
            onChange={(e) => setForm((f) => ({ ...f, smtp_from: e.target.value }))}
            placeholder='"Yağmur Görev Sistemi" <bildirim@sirket.com>'
          />

          {smtpTestResult && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                smtpTestResult.ok ? 'bg-success-bg text-success' : 'bg-error-bg text-error'
              }`}
            >
              {smtpTestResult.message}
            </div>
          )}

          <div>
            <Button variant="secondary" onClick={handleTestSmtp} isLoading={testSmtp.isPending}>
              Bağlantıyı test et
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mesaj şablonları</CardTitle>
        </CardHeader>
        <CardBody className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text">Çalışana gönderilen mesaj şablonu</label>
            <textarea
              value={form.whatsapp_employee_message_template}
              onChange={(e) => setForm((f) => ({ ...f, whatsapp_employee_message_template: e.target.value }))}
              rows={3}
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 font-mono text-sm text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:border-accent-500"
            />
            <p className="text-xs text-text-subtle">
              Kullanılabilir yer tutucular: {'{message_body}'}, {'{short_code}'}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-text">Yöneticiye gönderilen bildirim şablonu</label>
            <textarea
              value={form.whatsapp_manager_notification_template}
              onChange={(e) =>
                setForm((f) => ({ ...f, whatsapp_manager_notification_template: e.target.value }))
              }
              rows={3}
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 font-mono text-sm text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:border-accent-500"
            />
            <p className="text-xs text-text-subtle">
              Kullanılabilir yer tutucular: {'{employee_name}'}, {'{task_title}'}, {'{short_code}'}
            </p>
          </div>
        </CardBody>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} isLoading={isSaving}>
          Ayarları kaydet
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Hesap güvenliği</CardTitle>
        </CardHeader>
        <CardBody>
          <p className="mb-3 text-sm text-text-muted">Panel giriş şifrenizi değiştirin.</p>
          <Button variant="secondary" onClick={() => setIsPasswordModalOpen(true)}>
            Şifre değiştir
          </Button>
        </CardBody>
      </Card>

      <ChangePasswordModal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} />
    </div>
  );
}
