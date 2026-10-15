export interface RenderedEmail {
  html: string;
  text: string;
}

/**
 * Tüm e-mail'lerin ortak, sade kurumsal çerçevesi. Her şablon sadece kendi
 * iç içeriğini (bodyHtml/bodyText) sağlar, tekrar boilerplate yazmaz.
 */
export function renderLayout(params: { bodyHtml: string; bodyText: string }): RenderedEmail {
  const html = `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <div style="max-width:560px;margin:0 auto;padding:32px 24px;">
      <div style="background:#ffffff;border-radius:10px;padding:32px;border:1px solid #e5e7eb;">
        ${params.bodyHtml}
      </div>
      <p style="font-size:12px;color:#9ca3af;text-align:center;margin-top:20px;">
        Bu e-posta Yağmur Teknik Görev Takip Sistemi tarafından otomatik gönderilmiştir.
      </p>
    </div>
  </body>
</html>`;

  const text = `${params.bodyText}\n\n---\nBu e-posta Yağmur Teknik Görev Takip Sistemi tarafından otomatik gönderilmiştir.`;

  return { html, text };
}
