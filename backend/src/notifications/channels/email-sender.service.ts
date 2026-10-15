import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from '../../email/email.service';
import { SettingsService } from '../../settings/settings.service';
import { TaskAssignment } from '../../task-assignments/entities/task-assignment.entity';
import { ChannelResult } from '../channel-result';
import { renderTaskAssignmentEmail } from '../../email/templates/task-assignment.template';
import { renderManagerCompletionEmail } from '../../email/templates/manager-completion.template';

/**
 * Görev bildirimlerinin gerçek e-mail kanalı. SMTP yapılandırılmamışsa/
 * doğrulanamamışsa EmailService zaten sessizce "ok:false, retryable:false"
 * döner — burada ekstra bir kontrol gerekmez.
 */
@Injectable()
export class EmailSender {
  private readonly logger = new Logger(EmailSender.name);

  constructor(
    private readonly emailService: EmailService,
    private readonly settingsService: SettingsService,
    private readonly configService: ConfigService,
  ) {}

  async sendTaskMessage(assignment: TaskAssignment): Promise<ChannelResult> {
    const email = assignment.employee?.email;

    if (!email) {
      this.logger.warn(
        `Çalışanın e-posta adresi yok, e-mail atlandı: ${assignment.employee?.fullName} (${assignment.shortCode})`,
      );
      return {
        channel: 'email',
        ok: false,
        retryable: false,
        reason: 'Çalışanın e-posta adresi kayıtlı değil',
      };
    }

    const confirmUrl = `${this.publicBaseUrl()}/confirm/${assignment.confirmationToken}`;
    const { html, text } = renderTaskAssignmentEmail({
      title: assignment.task?.title ?? '',
      messageBody: assignment.task?.messageBody ?? '',
      shortCode: assignment.shortCode,
      confirmUrl,
    });

    const result = await this.emailService.sendMail(
      email,
      `Görev: ${assignment.task?.title ?? assignment.shortCode}`,
      html,
      text,
    );

    return {
      channel: 'email',
      ok: result.ok,
      retryable: !result.ok,
      reason: result.reason,
    };
  }

  async sendManagerNotification(assignment: TaskAssignment): Promise<ChannelResult> {
    const managerEmail = await this.settingsService.getValue<string>('manager_notify_email');

    if (!managerEmail) {
      return {
        channel: 'email',
        ok: false,
        retryable: false,
        reason: 'settings.manager_notify_email ayarlı değil',
      };
    }

    const { html, text } = renderManagerCompletionEmail({
      employeeName: assignment.employee?.fullName ?? '',
      taskTitle: assignment.task?.title ?? '',
      shortCode: assignment.shortCode,
      completedAt: assignment.completedAt ?? new Date(),
    });

    const result = await this.emailService.sendMail(
      managerEmail,
      `Görev tamamlandı: ${assignment.task?.title ?? assignment.shortCode}`,
      html,
      text,
    );

    return {
      channel: 'email',
      ok: result.ok,
      retryable: !result.ok,
      reason: result.reason,
    };
  }

  private publicBaseUrl(): string {
    return this.configService.get<string>('PUBLIC_BASE_URL', 'http://localhost:3000');
  }
}
