import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationDispatcher } from './notification-dispatcher';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { AssignmentStatus } from '../task-assignments/enums/assignment-status.enum';
import { NotificationChannel } from '../tasks/enums/notification-channel.enum';
import { ChannelResult } from './channel-result';
import { WhatsAppSender } from './channels/whatsapp-sender.service';
import { EmailSender } from './channels/email-sender.service';
import { PanelNotifier } from './channels/panel-notifier.service';
import { AlertsService } from '../alerts/alerts.service';
import { WhatsappConnectionService } from '../whatsapp/whatsapp-connection.service';
import { WhatsappBatchCircuit } from './whatsapp-batch-circuit';

/**
 * Prompt 2'nin log-only stub'ının yerini alan gerçek çok-kanallı dispatcher.
 * Motor (TaskEngineService, TaskAssignmentsService) bu sınıfı bilmez, sadece
 * NotificationDispatcher arayüzünü çağırır — bkz. notifications.module.ts'teki
 * `useClass` bağlaması.
 */
@Injectable()
export class MultiChannelDispatcher implements NotificationDispatcher {
  private readonly logger = new Logger(MultiChannelDispatcher.name);

  constructor(
    @InjectRepository(TaskAssignment)
    private readonly assignmentsRepository: Repository<TaskAssignment>,
    private readonly whatsAppSender: WhatsAppSender,
    private readonly emailSender: EmailSender,
    private readonly panelNotifier: PanelNotifier,
    private readonly alertsService: AlertsService,
    private readonly whatsappConnectionService: WhatsappConnectionService,
  ) {}

  // Bir "dispatching" kilidi bu süreden uzun süredir duruyorsa terk edilmiş
  // sayılır (ör. süreç çökmüş olabilir) ve yeniden denemeye izin verilir.
  private static readonly STALE_CLAIM_MS = 60_000;

  async dispatchAssignment(
    assignment: TaskAssignment,
    circuit?: WhatsappBatchCircuit,
  ): Promise<void> {
    // Aynı "pending" kaydı, ilk gönderim (TaskEngineService) ile periyodik
    // yeniden deneme (WhatsappRetryService) aynı anda işlemeye çalışabilir.
    // Atomik koşullu UPDATE ile bu satırı "kilitliyoruz"; başka bir süreç
    // zaten kilitlemişse (affected=0) sessizce çıkıyoruz — mükerrer gönderim
    // burada engelleniyor.
    const staleBefore = new Date(Date.now() - MultiChannelDispatcher.STALE_CLAIM_MS);
    const claim = await this.assignmentsRepository
      .createQueryBuilder()
      .update(TaskAssignment)
      .set({ dispatchingAt: new Date() })
      .where('id = :id', { id: assignment.id })
      .andWhere('status = :status', { status: AssignmentStatus.PENDING })
      .andWhere('(dispatching_at IS NULL OR dispatching_at < :staleBefore)', { staleBefore })
      .execute();

    if (!claim.affected) {
      this.logger.warn(
        `Assignment ${assignment.shortCode} zaten başka bir süreç tarafından gönderiliyor, atlandı.`,
      );
      return;
    }

    const channels = assignment.task?.employeeChannels ?? [];
    const results: ChannelResult[] = [];

    if (channels.includes(NotificationChannel.WHATSAPP)) {
      results.push(await this.sendWhatsappWithFailFast(assignment, circuit));
    }
    if (channels.includes(NotificationChannel.EMAIL)) {
      // E-mail kanalı WhatsApp'ın bağlantı durumundan/devre kesiciden
      // tamamen bağımsız çalışır — WhatsApp kopukken bile e-mail gitmeye devam eder.
      results.push(await this.emailSender.sendTaskMessage(assignment));
    }

    if (results.length === 0) {
      this.logger.warn(
        `Assignment ${assignment.shortCode} için tanımlı bir employee_channels yok, gönderim yapılmadı.`,
      );
      assignment.dispatchingAt = null;
      await this.assignmentsRepository.save(assignment);
      return;
    }

    const anyOk = results.some((r) => r.ok);
    const allRetryable = results.every((r) => r.ok || r.retryable);

    if (anyOk) {
      assignment.status = AssignmentStatus.SENT;
      assignment.sentAt = new Date();
      assignment.failureReason = results.some((r) => !r.ok) ? this.summarize(results) : null;
    } else if (allRetryable) {
      // Bağlantı/geçici sorun: pending'de bırak, WhatsappRetryService tekrar dener.
      assignment.failureReason = this.summarize(results);
    } else {
      assignment.status = AssignmentStatus.FAILED;
      assignment.failureReason = this.summarize(results);
    }

    assignment.dispatchingAt = null;
    await this.assignmentsRepository.save(assignment);

    if (assignment.status === AssignmentStatus.FAILED) {
      await this.alertsService.alertSendFailed(assignment, assignment.failureReason ?? '');
    }
  }

  async notifyManagerCompleted(assignment: TaskAssignment): Promise<void> {
    const channels = assignment.task?.managerChannels ?? [];

    if (channels.includes(NotificationChannel.WHATSAPP)) {
      await this.whatsAppSender.sendManagerNotification(assignment);
    }
    if (channels.includes(NotificationChannel.EMAIL)) {
      await this.emailSender.sendManagerNotification(assignment);
    }
    if (channels.includes(NotificationChannel.PANEL)) {
      await this.panelNotifier.notify(assignment);
    }
  }

  /**
   * WhatsApp kopukken (ör. 20 alıcılı bir toplu gönderimde) her alıcı için
   * 3 deneme × 15sn timeout harcanması ("boşa ~45sn/alıcı") önlenir:
   *
   * 1. Devre kesici zaten tetiklenmişse (bu toplu gönderimde art arda
   *    bağlantı hatası alındıysa) hiç denemeden atla.
   * 2. `whatsapp_status` tablosundan (ağ çağrısı yapmadan) hızlıca bağlı mı
   *    diye bak; değilse hiç denemeden atla.
   * 3. Yukarıdakiler "bağlı" dese bile durum bilgisi bayat olabilir — bu
   *    yüzden gerçek bir deneme yapılır ve sonucu devre kesiciye bildirilir;
   *    art arda 2 bağlantı hatası sonraki alıcılar için denemeyi keser.
   */
  private async sendWhatsappWithFailFast(
    assignment: TaskAssignment,
    circuit?: WhatsappBatchCircuit,
  ): Promise<ChannelResult> {
    if (circuit?.isTripped()) {
      this.logger.warn(
        `Assignment ${assignment.shortCode}: devre kesici tetiklenmiş, WhatsApp denenmedi.`,
      );
      return {
        channel: 'whatsapp',
        ok: false,
        retryable: true,
        reason:
          'WhatsApp art arda bağlantı hatası verdi, bu toplu gönderimde tekrar denenmedi (retry servisi tekrar deneyecek)',
      };
    }

    const connected = await this.whatsappConnectionService.isConnected();
    if (!connected) {
      this.logger.warn(
        `Assignment ${assignment.shortCode}: WhatsApp bağlı değil, gönderim denenmedi.`,
      );
      return {
        channel: 'whatsapp',
        ok: false,
        retryable: true,
        reason: 'WhatsApp bağlı değil, yeniden denenecek',
      };
    }

    const result = await this.whatsAppSender.sendTaskMessage(assignment);
    circuit?.recordResult(result);
    return result;
  }

  private summarize(results: ChannelResult[]): string {
    return results
      .filter((r) => !r.ok)
      .map((r) => `${r.channel}: ${r.reason}`)
      .join('; ');
  }
}
