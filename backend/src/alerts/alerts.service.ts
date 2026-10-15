import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../email/email.service';
import { SettingsService } from '../settings/settings.service';
import { NotificationFeedService } from '../notification-feed/notification-feed.service';
import { NotificationType } from '../notification-feed/enums/notification-type.enum';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import {
  renderWhatsappDisconnectedEmail,
  renderWhatsappRecoveredEmail,
} from '../email/templates/whatsapp-alert.template';
import { renderSendFailedEmail } from '../email/templates/send-failed.template';

/**
 * WhatsApp bağlantı kopması/toparlanması ve kalıcı gönderim hatası
 * alarmlarının tek merkezi. Hem panel bildirimi (notifications tablosu)
 * hem de (varsa) e-mail üretir. Kimin kullanacağı (WhatsappAlertService,
 * WhatsappRetryService, MultiChannelDispatcher) bu servise bağımlı olur;
 * bu servis onlara bağımlı değildir (döngüsel bağımlılık yok).
 */
@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    private readonly emailService: EmailService,
    private readonly settingsService: SettingsService,
    private readonly notificationFeedService: NotificationFeedService,
    private readonly configService: ConfigService,
  ) {}

  async alertWhatsappDisconnected(minutesDown: number): Promise<void> {
    this.logger.warn(`ALARM: WhatsApp ${Math.round(minutesDown)} dakikadır bağlı değil.`);

    await this.notificationFeedService.create({
      type: NotificationType.WHATSAPP_DISCONNECTED,
      title: 'WhatsApp bağlantısı koptu',
      body: `WhatsApp bağlantısı yaklaşık ${Math.round(minutesDown)} dakikadır kesintide.`,
    });

    const { html, text } = renderWhatsappDisconnectedEmail({ minutesDown });
    await this.sendToAlertRecipients('⚠ WhatsApp bağlantısı koptu', html, text);
  }

  async alertWhatsappRecovered(): Promise<void> {
    this.logger.log('ALARM: WhatsApp bağlantısı yeniden kuruldu.');

    await this.notificationFeedService.create({
      type: NotificationType.WHATSAPP_RECOVERED,
      title: 'WhatsApp bağlantısı düzeldi',
      body: 'WhatsApp bağlantısı yeniden kuruldu, sistem normal çalışıyor.',
    });

    const { html, text } = renderWhatsappRecoveredEmail();
    await this.sendToAlertRecipients('✔ WhatsApp bağlantısı düzeldi', html, text);
  }

  async alertSendFailed(assignment: TaskAssignment, reason: string): Promise<void> {
    this.logger.warn(
      `ALARM: "${assignment.task?.title}" görevi ${assignment.employee?.fullName} kişisine gönderilemedi (${assignment.shortCode}): ${reason}`,
    );

    await this.notificationFeedService.create({
      type: NotificationType.SEND_FAILED,
      title: 'Gönderim başarısız',
      body: `"${assignment.task?.title}" görevi ${assignment.employee?.fullName} kişisine gönderilemedi (kod: ${assignment.shortCode}). Neden: ${reason}`,
      relatedTaskId: assignment.taskId,
      relatedAssignmentId: assignment.id,
    });

    const { html, text } = renderSendFailedEmail({
      employeeName: assignment.employee?.fullName ?? '',
      taskTitle: assignment.task?.title ?? '',
      shortCode: assignment.shortCode,
      reason,
    });
    await this.sendToAlertRecipients(
      `⚠ Gönderim başarısız: ${assignment.task?.title ?? assignment.shortCode}`,
      html,
      text,
    );
  }

  private async sendToAlertRecipients(subject: string, html: string, text: string): Promise<void> {
    const recipients = await this.resolveAlertRecipients();
    if (recipients.length === 0) {
      this.logger.warn(
        'Alarm e-postası gönderilemedi: ne settings.manager_notify_email ne de ADMIN_ALERT_EMAIL ayarlı.',
      );
      return;
    }

    for (const to of recipients) {
      await this.emailService.sendMail(to, subject, html, text);
    }
  }

  private async resolveAlertRecipients(): Promise<string[]> {
    const managerEmail = await this.settingsService.getValue<string>('manager_notify_email');
    const adminEmail = this.configService.get<string>('ADMIN_ALERT_EMAIL');

    return Array.from(
      new Set([managerEmail, adminEmail].filter((email): email is string => !!email)),
    );
  }
}
