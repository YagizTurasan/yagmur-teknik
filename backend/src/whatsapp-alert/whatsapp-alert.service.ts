import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { WhatsappConnectionService } from '../whatsapp/whatsapp-connection.service';
import { WhatsappConnectionState } from '../whatsapp/enums/whatsapp-connection-state.enum';
import { AlertsService } from '../alerts/alerts.service';

/**
 * WhatsApp bağlantı durumunu izleyip eşik-tabanlı, TEK SEFERLİK alarm üreten
 * ayrı bir gözlemci. Prompt 3'ün WhatsApp/bağlantı koduna (WhatsappConnectionService)
 * DOKUNMADAN, sadece onun dışarı açtığı getStatus()'u okuyarak çalışır.
 */
@Injectable()
export class WhatsappAlertService {
  private readonly logger = new Logger(WhatsappAlertService.name);

  // Bu turdan itibaren "bağlı değil" gözlemlendiği an (backend içi, DB'ye yazılmaz).
  private disconnectedSince: Date | null = null;
  // Mevcut kopukluk için alarm zaten gönderildi mi? (spam'i önlemek için)
  private alertSent = false;

  constructor(
    private readonly connectionService: WhatsappConnectionService,
    private readonly alertsService: AlertsService,
    private readonly configService: ConfigService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async checkConnectionHealth(): Promise<void> {
    const status = await this.connectionService.getStatus();
    const isConnected = status.state === WhatsappConnectionState.CONNECTED;

    if (isConnected) {
      if (this.alertSent) {
        await this.alertsService.alertWhatsappRecovered();
        this.alertSent = false;
      }
      this.disconnectedSince = null;
      return;
    }

    if (!this.disconnectedSince) {
      this.disconnectedSince = new Date();
      return;
    }

    const minutesDown = (Date.now() - this.disconnectedSince.getTime()) / 60000;
    const thresholdMinutes = this.configService.get<number>('WHATSAPP_ALERT_AFTER_MINUTES', 5);

    if (!this.alertSent && minutesDown >= thresholdMinutes) {
      await this.alertsService.alertWhatsappDisconnected(minutesDown);
      this.alertSent = true;
    }
  }
}
