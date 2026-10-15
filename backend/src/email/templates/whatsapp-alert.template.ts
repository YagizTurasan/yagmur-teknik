import { renderLayout, RenderedEmail } from './layout.template';

export function renderWhatsappDisconnectedEmail(params: { minutesDown: number }): RenderedEmail {
  const minutes = Math.round(params.minutesDown);

  const bodyHtml = `
    <h2 style="margin:0 0 12px;color:#dc2626;font-size:20px;">⚠ WhatsApp Bağlantısı Koptu</h2>
    <p style="font-size:15px;line-height:1.6;color:#374151;">
      WhatsApp bağlantısı yaklaşık <strong>${minutes} dakikadır</strong> kesintide. Sistem otomatik olarak
      yeniden bağlanmayı deniyor.
    </p>
    <p style="font-size:14px;color:#6b7280;">
      Bağlantı düzelene kadar tetiklenen görevler kaybolmaz; sırada bekler ve bağlantı gelince otomatik gönderilir.
    </p>
  `;

  const bodyText = [
    `WhatsApp bağlantısı yaklaşık ${minutes} dakikadır kesintide.`,
    'Sistem otomatik olarak yeniden bağlanmayı deniyor.',
    'Bağlantı düzelene kadar tetiklenen görevler kaybolmaz, bağlantı gelince otomatik gönderilir.',
  ].join('\n');

  return renderLayout({ bodyHtml, bodyText });
}

export function renderWhatsappRecoveredEmail(): RenderedEmail {
  const bodyHtml = `
    <h2 style="margin:0 0 12px;color:#16a34a;font-size:20px;">✔ WhatsApp Bağlantısı Yeniden Kuruldu</h2>
    <p style="font-size:15px;line-height:1.6;color:#374151;">WhatsApp bağlantısı düzeldi, sistem normal şekilde çalışıyor.</p>
  `;

  const bodyText = 'WhatsApp bağlantısı düzeldi, sistem normal şekilde çalışıyor.';

  return renderLayout({ bodyHtml, bodyText });
}
