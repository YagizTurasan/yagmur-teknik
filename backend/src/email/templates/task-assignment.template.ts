import { renderLayout, RenderedEmail } from './layout.template';
import { escapeHtml } from './html.util';

export interface TaskAssignmentEmailParams {
  title: string;
  messageBody: string;
  shortCode: string;
  confirmUrl: string;
}

/** Çalışana giden görev e-maili: buton + kod + WhatsApp alternatifi. */
export function renderTaskAssignmentEmail(params: TaskAssignmentEmailParams): RenderedEmail {
  const bodyHtml = `
    <h2 style="margin:0 0 12px;color:#111827;font-size:20px;">${escapeHtml(params.title)}</h2>
    <p style="font-size:15px;line-height:1.6;color:#374151;white-space:pre-line;">${escapeHtml(params.messageBody)}</p>
    <div style="margin:28px 0;text-align:center;">
      <a href="${params.confirmUrl}"
         style="background:#16a34a;color:#ffffff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">
        ✔ Görevi Tamamladım
      </a>
    </div>
    <p style="font-size:14px;color:#4b5563;">
      Ya da WhatsApp üzerinden <strong>${params.shortCode} tamam</strong> yazarak da onaylayabilirsiniz.
    </p>
    <p style="font-size:13px;color:#9ca3af;margin-top:20px;">Görev kodu: <strong>${params.shortCode}</strong></p>
  `;

  const bodyText = [
    params.title,
    '',
    params.messageBody,
    '',
    `Görevi tamamladıysanız şu linke tıklayın: ${params.confirmUrl}`,
    `Ya da WhatsApp'tan "${params.shortCode} tamam" yazın.`,
    '',
    `Görev kodu: ${params.shortCode}`,
  ].join('\n');

  return renderLayout({ bodyHtml, bodyText });
}
