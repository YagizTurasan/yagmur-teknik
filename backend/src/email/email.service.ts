import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { SettingsService } from '../settings/settings.service';

export interface SendMailResult {
  ok: boolean;
  reason?: string;
}

export interface SmtpReloadResult {
  ok: boolean;
  message: string;
}

/**
 * SMTP üzerinden e-mail gönderen tek merkezi servis. Ayarlar önce `settings`
 * tablosundan (panelden girilebilir), orada yoksa/boşsa .env'den okunur.
 * SMTP yapılandırılmamış ya da doğrulanamamışsa sistemi çökertmez — e-mail
 * kanalını sessizce devre dışı bırakır, çağıranlar bunu ChannelResult üzerinden görür.
 */
@Injectable()
export class EmailService implements OnModuleInit {
  private readonly logger = new Logger(EmailService.name);
  private transporter: Transporter | null = null;
  private enabled = false;
  private from = 'Yağmur Görev Sistemi <no-reply@localhost>';

  constructor(
    private readonly configService: ConfigService,
    private readonly settingsService: SettingsService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.reload();
  }

  /**
   * Ayarları (önce `settings` tablosundan, orada yoksa/boşsa .env'den) yeniden
   * okuyup transporter'ı kurar ve doğrular.
   *
   * NOT: SettingsService'in DEFAULT_KEYS seed'i ile bu servisin onModuleInit'i
   * her ikisi de uygulama açılışında çalışır ve aralarında kesin bir sıralama
   * garantisi yok — seed satırları henüz oluşmamış olabilir. Bu yüzden burada
   * DB değeri boşsa .env'e düşülür; sadece SettingsService'in seed'lediği
   * varsayılana güvenilmez.
   */
  async reload(): Promise<SmtpReloadResult> {
    const dbHost = await this.settingsService.getValue<string>('smtp_host');
    const dbPort = await this.settingsService.getValue<number>('smtp_port');
    const dbSecure = await this.settingsService.getValue<boolean>('smtp_secure');
    const dbUser = await this.settingsService.getValue<string>('smtp_user');
    const dbPass = await this.settingsService.getValue<string>('smtp_pass');
    const dbFrom = await this.settingsService.getValue<string>('smtp_from');

    const host = dbHost || this.configService.get<string>('SMTP_HOST', '');
    const port =
      Number(dbPort) || Number(this.configService.get<string>('SMTP_PORT', '587')) || 587;
    const secure =
      dbSecure ?? this.configService.get<string>('SMTP_SECURE', 'false') === 'true';
    const user = dbUser || this.configService.get<string>('SMTP_USER', '');
    const pass = dbPass || this.configService.get<string>('SMTP_PASS', '');

    this.from =
      dbFrom ||
      this.configService.get<string>('SMTP_FROM', 'Yağmur Görev Sistemi <no-reply@localhost>');

    if (!host || !port || !user || !pass) {
      this.enabled = false;
      this.transporter = null;
      const message =
        'SMTP yapılandırılmamış (Ayarlar sayfasından ya da .env üzerinden host/port/kullanıcı/şifre girin) — e-mail kanalı devre dışı.';
      this.logger.warn(message);
      return { ok: false, message };
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: Boolean(secure),
      auth: { user, pass },
    });

    try {
      await this.transporter.verify();
      this.enabled = true;
      const message = `SMTP bağlantısı doğrulandı (${host}:${port}) — e-mail kanalı aktif.`;
      this.logger.log(message);
      return { ok: true, message };
    } catch (error) {
      this.enabled = false;
      const message = `SMTP doğrulaması başarısız: ${(error as Error).message}`;
      this.logger.error(`${message} — e-mail kanalı devre dışı bırakıldı.`);
      return { ok: false, message };
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async sendMail(
    to: string,
    subject: string,
    html: string,
    text: string,
  ): Promise<SendMailResult> {
    if (!this.enabled || !this.transporter) {
      this.logger.warn(`E-mail gönderilmedi (SMTP devre dışı): alıcı=${to}, konu="${subject}"`);
      return { ok: false, reason: 'SMTP yapılandırılmamış/devre dışı' };
    }

    try {
      await this.transporter.sendMail({ from: this.from, to, subject, html, text });
      this.logger.log(`E-mail gönderildi → ${to} | "${subject}"`);
      return { ok: true };
    } catch (error) {
      const message = (error as Error).message;
      this.logger.error(`E-mail gönderimi başarısız (${to}): ${message}`);
      return { ok: false, reason: message };
    }
  }
}
