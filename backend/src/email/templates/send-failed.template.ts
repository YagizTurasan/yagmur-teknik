import { renderLayout, RenderedEmail } from './layout.template';
import { escapeHtml } from './html.util';

export interface SendFailedEmailParams {
  employeeName: string;
  taskTitle: string;
  shortCode: string;
  reason: string;
}

export function renderSendFailedEmail(params: SendFailedEmailParams): RenderedEmail {
  const bodyHtml = `
    <h2 style="margin:0 0 12px;color:#dc2626;font-size:20px;">⚠ Gönderim Başarısız</h2>
    <p style="font-size:15px;line-height:1.6;color:#374151;">
      <strong>"${escapeHtml(params.taskTitle)}"</strong> görevi <strong>${escapeHtml(params.employeeName)}</strong> kişisine gönderilemedi.
    </p>
    <table style="font-size:14px;color:#4b5563;margin-top:16px;">
      <tr><td style="padding:4px 12px 4px 0;color:#9ca3af;">Kod</td><td><strong>${params.shortCode}</strong></td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#9ca3af;">Neden</td><td>${escapeHtml(params.reason)}</td></tr>
    </table>
  `;

  const bodyText = [
    `"${params.taskTitle}" görevi ${params.employeeName} kişisine gönderilemedi.`,
    `Kod: ${params.shortCode}`,
    `Neden: ${params.reason}`,
  ].join('\n');

  return renderLayout({ bodyHtml, bodyText });
}
