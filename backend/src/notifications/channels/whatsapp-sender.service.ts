import { Injectable, Logger } from '@nestjs/common';
import { EvolutionService } from '../../whatsapp/evolution.service';
import { EvolutionApiError } from '../../whatsapp/evolution-api.error';
import {
  DEFAULT_EMPLOYEE_MESSAGE_TEMPLATE,
  DEFAULT_MANAGER_NOTIFICATION_TEMPLATE,
  SettingsService,
} from '../../settings/settings.service';
import { TaskAssignment } from '../../task-assignments/entities/task-assignment.entity';
import { ChannelResult } from '../channel-result';
import { normalizePhoneNumber } from '../../common/phone/phone.util';

/**
 * Görev bildirimlerinin gerçek WhatsApp kanalı. Evolution API üzerinden
 * gönderir; throttle EvolutionService.sendText içinde merkezi olarak uygulanır.
 */
@Injectable()
export class WhatsAppSender {
  private readonly logger = new Logger(WhatsAppSender.name);

  constructor(
    private readonly evolutionService: EvolutionService,
    private readonly settingsService: SettingsService,
  ) {}

  async sendTaskMessage(assignment: TaskAssignment): Promise<ChannelResult> {
    const template = await this.settingsService.getTemplateOrDefault(
      'whatsapp_employee_message_template',
      DEFAULT_EMPLOYEE_MESSAGE_TEMPLATE,
    );

    const text = template
      .replace('{message_body}', assignment.task?.messageBody ?? '')
      .replace('{short_code}', assignment.shortCode);

    try {
      const result = await this.evolutionService.sendText(assignment.employee.phone, text);
      assignment.whatsappMessageId = result.messageId;
      this.logger.log(
        `WhatsApp gönderildi → ${assignment.employee?.fullName} (${assignment.employee?.phone}) | kod: ${assignment.shortCode}`,
      );
      return { channel: 'whatsapp', ok: true };
    } catch (error) {
      return this.toFailure(error);
    }
  }

  async sendManagerNotification(assignment: TaskAssignment): Promise<ChannelResult> {
    const rawManagerPhone = await this.settingsService.getValue<string>('manager_notify_phone');

    if (!rawManagerPhone) {
      return {
        channel: 'whatsapp',
        ok: false,
        retryable: false,
        reason: 'settings.manager_notify_phone ayarlı değil',
      };
    }

    // Ayarlar sayfasından girilen numara, çalışan telefonlarının aksine
    // (bkz. sendTaskMessage → assignment.employee.phone) kayıt anında normalize
    // edilmiyor — burada normalize etmezsek "05XX..." gibi yerel formatlar
    // Evolution API'ye geçersiz numara olarak gider ve sessizce başarısız olur.
    let managerPhone: string;
    try {
      managerPhone = normalizePhoneNumber(rawManagerPhone);
    } catch (error) {
      return {
        channel: 'whatsapp',
        ok: false,
        retryable: false,
        reason: `settings.manager_notify_phone geçersiz format: ${(error as Error).message}`,
      };
    }

    const template = await this.settingsService.getTemplateOrDefault(
      'whatsapp_manager_notification_template',
      DEFAULT_MANAGER_NOTIFICATION_TEMPLATE,
    );

    const text = template
      .replace('{employee_name}', assignment.employee?.fullName ?? '')
      .replace('{task_title}', assignment.task?.title ?? '')
      .replace('{short_code}', assignment.shortCode);

    try {
      await this.evolutionService.sendText(managerPhone, text);
      this.logger.log(`WhatsApp yönetici bildirimi gönderildi → kod: ${assignment.shortCode}`);
      return { channel: 'whatsapp', ok: true };
    } catch (error) {
      return this.toFailure(error);
    }
  }

  /** Webhook'tan gelen bir mesaja doğrudan yanıt (tamamlama teyidi, uyarı vb.). */
  async sendReply(phone: string, text: string): Promise<ChannelResult> {
    try {
      await this.evolutionService.sendText(phone, text);
      return { channel: 'whatsapp', ok: true };
    } catch (error) {
      return this.toFailure(error);
    }
  }

  private toFailure(error: unknown): ChannelResult {
    const isEvolutionError = error instanceof EvolutionApiError;
    const reason = (error as Error)?.message ?? 'Bilinmeyen WhatsApp gönderim hatası';
    const retryable = isEvolutionError ? (error as EvolutionApiError).isConnectionError : true;

    this.logger.error(`WhatsApp gönderimi başarısız (retryable=${retryable}): ${reason}`);

    return { channel: 'whatsapp', ok: false, retryable, reason };
  }
}
