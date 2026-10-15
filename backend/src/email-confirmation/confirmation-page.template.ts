import { CompletionOutcome } from '../task-assignments/assignment-completion-result';

interface PageContent {
  icon: string;
  color: string;
  title: string;
  message: string;
}

const CONTENT_BY_OUTCOME: Record<CompletionOutcome, PageContent> = {
  completed: {
    icon: '✔',
    color: '#16a34a',
    title: 'Görev tamamlandı olarak işaretlendi',
    message: 'Teşekkürler! Bu görev başarıyla tamamlandı olarak kaydedildi.',
  },
  already_completed: {
    icon: 'ℹ',
    color: '#2563eb',
    title: 'Bu görev zaten tamamlanmış',
    message: 'Bu görev daha önce tamamlandı olarak işaretlenmiş, tekrar bir işlem yapılmadı.',
  },
  cancelled: {
    icon: '⚠',
    color: '#d97706',
    title: 'Bu görev iptal edilmiş',
    message: 'Bu görev iptal edildiği için tamamlanamaz.',
  },
  not_found: {
    icon: '⚠',
    color: '#6b7280',
    title: 'Geçersiz veya süresi geçmiş bağlantı',
    message: 'Bu onay bağlantısı geçerli değil. Lütfen WhatsApp üzerinden görev kodunuzla onaylamayı deneyin.',
  },
};

/** GET /confirm/:token sonrası kullanıcıya gösterilen sade, kurumsal HTML sayfası. */
export function renderConfirmationPage(outcome: CompletionOutcome): string {
  const content = CONTENT_BY_OUTCOME[outcome];

  return `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${content.title}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <div style="max-width:420px;margin:80px auto;padding:0 20px;">
      <div style="background:#ffffff;border-radius:12px;padding:40px 32px;border:1px solid #e5e7eb;text-align:center;">
        <div style="font-size:48px;color:${content.color};margin-bottom:16px;">${content.icon}</div>
        <h1 style="font-size:20px;color:#111827;margin:0 0 12px;">${content.title}</h1>
        <p style="font-size:15px;color:#4b5563;line-height:1.6;margin:0;">${content.message}</p>
      </div>
      <p style="font-size:12px;color:#9ca3af;text-align:center;margin-top:20px;">
        Yağmur Teknik Görev Takip Sistemi
      </p>
    </div>
  </body>
</html>`;
}
