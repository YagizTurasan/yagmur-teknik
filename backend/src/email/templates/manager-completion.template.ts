import { renderLayout, RenderedEmail } from './layout.template';
import { escapeHtml } from './html.util';

export interface ManagerCompletionEmailParams {
  employeeName: string;
  taskTitle: string;
  shortCode: string;
  completedAt: Date;
}

/** Yöneticiye giden tamamlanma e-maili. */
export function renderManagerCompletionEmail(params: ManagerCompletionEmailParams): RenderedEmail {
  const formattedDate = params.completedAt.toLocaleString('tr-TR', {
    timeZone: 'Europe/Istanbul',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const bodyHtml = `
    <h2 style="margin:0 0 12px;color:#16a34a;font-size:20px;">✔ Görev Tamamlandı</h2>
    <p style="font-size:15px;line-height:1.6;color:#374151;">
      <strong>${escapeHtml(params.employeeName)}</strong>, <strong>"${escapeHtml(params.taskTitle)}"</strong> görevini tamamladı.
    </p>
    <table style="font-size:14px;color:#4b5563;margin-top:16px;">
      <tr><td style="padding:4px 12px 4px 0;color:#9ca3af;">Kod</td><td><strong>${params.shortCode}</strong></td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#9ca3af;">Zaman</td><td>${formattedDate}</td></tr>
    </table>
  `;

  const bodyText = [
    `${params.employeeName}, "${params.taskTitle}" görevini tamamladı.`,
    `Kod: ${params.shortCode}`,
    `Zaman: ${formattedDate}`,
  ].join('\n');

  return renderLayout({ bodyHtml, bodyText });
}
