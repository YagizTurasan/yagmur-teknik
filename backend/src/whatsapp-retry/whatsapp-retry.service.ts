import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { Repository } from 'typeorm';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { AssignmentStatus } from '../task-assignments/enums/assignment-status.enum';
import { WhatsappConnectionService } from '../whatsapp/whatsapp-connection.service';
import { WhatsappConnectionState } from '../whatsapp/enums/whatsapp-connection-state.enum';
import { NotificationDispatcher } from '../notifications/notification-dispatcher';
import { AlertsService } from '../alerts/alerts.service';

// Bu kadar retry turu boyunca (bağlantı "connected" olduğu halde) hâlâ
// "pending" kalan bir assignment için tek seferlik "send_failed" alarmı ver.
// Retry her 2 dakikada bir çalıştığı için ~10 dakika sürekli başarısızlık demektir.
const SEND_FAILED_ALERT_AFTER_ATTEMPTS = 5;

/**
 * Bağlantı koptuğu sırada tetiklenip "pending" kalan (henüz hiç
 * gönderilememiş) assignment'ları, bağlantı geri geldiğinde tekrar dener.
 * Böylece geçici bir WhatsApp kopukluğunda mesaj kaybolmaz. Ayrıca, WhatsApp
 * bağlıyken bile ısrarla gönderilemeyen (ör. hatalı numara formatı gibi
 * kalıcı olmayan ama tekrarlayan sorunlar) assignment'lar için tek seferlik
 * "gönderim başarısız" alarmı üretir.
 */
@Injectable()
export class WhatsappRetryService {
  private readonly logger = new Logger(WhatsappRetryService.name);

  // Assignment id -> arka arkaya kaç kez "hâlâ pending" gözlemlendi.
  private readonly attemptCounts = new Map<string, number>();
  // Bu assignment için "send_failed" alarmı zaten gönderildi mi?
  private readonly alerted = new Set<string>();

  constructor(
    @InjectRepository(TaskAssignment)
    private readonly assignmentsRepository: Repository<TaskAssignment>,
    private readonly connectionService: WhatsappConnectionService,
    private readonly dispatcher: NotificationDispatcher,
    private readonly alertsService: AlertsService,
  ) {}

  @Cron('*/2 * * * *')
  async retryPendingAssignments(): Promise<void> {
    const status = await this.connectionService.getStatus();
    if (status.state !== WhatsappConnectionState.CONNECTED) {
      return; // bağlı değilken yeniden denemenin anlamı yok
    }

    const pending = await this.assignmentsRepository.find({
      where: { status: AssignmentStatus.PENDING },
      relations: ['employee', 'task'],
    });

    if (pending.length === 0) {
      this.attemptCounts.clear();
      this.alerted.clear();
      return;
    }

    this.logger.log(
      `${pending.length} bekleyen (pending) gönderim için yeniden deneme yapılıyor.`,
    );

    for (const assignment of pending) {
      await this.dispatcher.dispatchAssignment(assignment);
      await this.trackAttempt(assignment);
    }
  }

  private async trackAttempt(assignment: TaskAssignment): Promise<void> {
    if (assignment.status !== AssignmentStatus.PENDING) {
      // Bu turda gönderildi/başarısız oldu: takibi temizle.
      this.attemptCounts.delete(assignment.id);
      this.alerted.delete(assignment.id);
      return;
    }

    const attempts = (this.attemptCounts.get(assignment.id) ?? 0) + 1;
    this.attemptCounts.set(assignment.id, attempts);

    if (attempts >= SEND_FAILED_ALERT_AFTER_ATTEMPTS && !this.alerted.has(assignment.id)) {
      await this.alertsService.alertSendFailed(
        assignment,
        `WhatsApp bağlıyken ${attempts} deneme sonrası hâlâ gönderilemedi (${assignment.failureReason ?? 'bilinmeyen neden'})`,
      );
      this.alerted.add(assignment.id);
    }
  }
}
