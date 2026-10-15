import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { MessageMatcherService } from './message-matcher.service';
import { TaskAssignmentsService } from '../task-assignments/task-assignments.service';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { AssignmentStatus } from '../task-assignments/enums/assignment-status.enum';
import { CompletionResult } from '../task-assignments/assignment-completion-result';
import { WhatsAppSender } from '../notifications/channels/whatsapp-sender.service';
import { SettingsService } from '../settings/settings.service';
import { normalizePhoneNumber } from '../common/phone/phone.util';

interface UpsertMessageData {
  key?: { remoteJid?: string; fromMe?: boolean; id?: string };
  message?: { conversation?: string; extendedTextMessage?: { text?: string } };
}

interface MessageUpdateData {
  keyId?: string;
  status?: string;
}

const OPEN_STATUSES = [
  AssignmentStatus.PENDING,
  AssignmentStatus.SENT,
  AssignmentStatus.DELIVERED,
];

const DELIVERED_WHATSAPP_STATUSES = ['DELIVERY_ACK', 'READ', 'PLAYED'];

/**
 * Evolution webhook'undan gelen olayların iş mantığı: kod eşleştirme,
 * sahiplik doğrulama, kodsuz "tamam" fallback'i ve çalışana teyit yanıtları.
 */
@Injectable()
export class IncomingMessageService {
  private readonly logger = new Logger(IncomingMessageService.name);

  constructor(
    private readonly matcher: MessageMatcherService,
    private readonly assignmentsService: TaskAssignmentsService,
    @InjectRepository(TaskAssignment)
    private readonly assignmentsRepository: Repository<TaskAssignment>,
    private readonly whatsAppSender: WhatsAppSender,
    private readonly settingsService: SettingsService,
  ) {}

  async handleIncomingText(data: UpsertMessageData): Promise<void> {
    if (!data?.key || data.key.fromMe) {
      return; // kendi gönderdiğimiz mesajın yankısı
    }

    const remoteJid = data.key.remoteJid ?? '';
    if (remoteJid.endsWith('@g.us')) {
      return; // grup mesajı, atla
    }

    // Düz yazılan mesajlar "conversation" alanında gelir; bir mesaja
    // yanıtla/quote ile cevap yazıldığında ise metin "extendedTextMessage.text"
    // içinde gelir (WhatsApp'ın kendi davranışı) — ikisi de kontrol edilmeli.
    const text = data.message?.conversation ?? data.message?.extendedTextMessage?.text;
    if (!text || !text.trim()) {
      return; // boş/medya-only mesaj
    }

    let senderPhone: string;
    try {
      senderPhone = normalizePhoneNumber(remoteJid.split('@')[0]);
    } catch {
      this.logger.warn(`Gelen mesajın numarası normalize edilemedi: "${remoteJid}"`);
      return;
    }

    const shortCode = this.matcher.extractShortCode(text);

    if (shortCode) {
      await this.handleCodedMessage(shortCode, senderPhone, text);
      return;
    }

    const requireCode = await this.settingsService.getBoolean(
      'require_code_for_completion',
      false,
    );
    const hasCompletionIntent = this.matcher.isCompletionIntent(text);

    if (requireCode) {
      if (hasCompletionIntent) {
        await this.whatsAppSender.sendReply(
          senderPhone,
          'Lütfen görev kodunuzla birlikte yanıtlayın, örn: "G-142 tamam".',
        );
      }
      return;
    }

    if (hasCompletionIntent) {
      await this.handleCodelessCompletion(senderPhone, text);
      return;
    }

    this.logger.log(`Eşleşmeyen mesaj, sessizce geçildi (${senderPhone}): "${text}"`);
  }

  /** Opsiyonel: MESSAGES_UPDATE ile teslimat durumunu (delivered) yakalar. */
  async handleMessageStatusUpdate(data: MessageUpdateData): Promise<void> {
    if (!data?.keyId || !data.status) {
      return;
    }
    if (!DELIVERED_WHATSAPP_STATUSES.includes(data.status)) {
      return;
    }

    const assignment = await this.assignmentsRepository.findOneBy({
      whatsappMessageId: data.keyId,
    });

    // completed/failed/cancelled üzerine yazma; sadece "sent" -> "delivered" ilerlesin.
    if (!assignment || assignment.status !== AssignmentStatus.SENT) {
      return;
    }

    assignment.status = AssignmentStatus.DELIVERED;
    await this.assignmentsRepository.save(assignment);
    this.logger.log(
      `Assignment ${assignment.shortCode} teslim edildi olarak işaretlendi (WhatsApp ${data.status}).`,
    );
  }

  private async handleCodedMessage(
    shortCode: string,
    senderPhone: string,
    rawText: string,
  ): Promise<void> {
    const assignment = await this.assignmentsRepository.findOne({
      where: { shortCode },
      relations: ['employee', 'task'],
    });

    if (!assignment) {
      await this.whatsAppSender.sendReply(
        senderPhone,
        `⚠ ${shortCode} için açık bir görev bulunamadı.`,
      );
      return;
    }

    if (assignment.employee?.phone !== senderPhone) {
      this.logger.warn(
        `Numara uyuşmazlığı: ${senderPhone}, ${assignment.employee?.phone} numarasına ait ${shortCode} kodunu kapatmaya çalıştı — reddedildi.`,
      );
      await this.whatsAppSender.sendReply(
        senderPhone,
        `⚠ ${shortCode} size ait görünmüyor, işlem yapılmadı.`,
      );
      return;
    }

    const result = await this.assignmentsService.completeAssignment(shortCode, rawText);
    await this.replyForOutcome(senderPhone, result, shortCode);
  }

  private async handleCodelessCompletion(senderPhone: string, rawText: string): Promise<void> {
    const openAssignments = await this.assignmentsRepository.find({
      where: {
        employee: { phone: senderPhone },
        status: In(OPEN_STATUSES),
      },
      relations: ['employee', 'task'],
      order: { createdAt: 'ASC' },
    });

    if (openAssignments.length === 0) {
      await this.whatsAppSender.sendReply(senderPhone, 'Şu anda açık bir göreviniz görünmüyor.');
      return;
    }

    if (openAssignments.length > 1) {
      const list = openAssignments.map((a) => `${a.shortCode} (${a.task?.title})`).join(', ');
      await this.whatsAppSender.sendReply(
        senderPhone,
        `Birden fazla açık göreviniz var. Lütfen kodla yanıtlayın: ${list}`,
      );
      return;
    }

    const only = openAssignments[0];
    const result = await this.assignmentsService.completeAssignment(only.shortCode, rawText);
    await this.replyForOutcome(senderPhone, result, only.shortCode, only.task?.title);
  }

  private async replyForOutcome(
    senderPhone: string,
    result: CompletionResult,
    shortCode: string,
    taskTitle?: string,
  ): Promise<void> {
    switch (result.outcome) {
      case 'completed':
        await this.whatsAppSender.sendReply(
          senderPhone,
          taskTitle
            ? `✔ "${taskTitle}" (${shortCode}) tamamlandı.`
            : `✔ ${shortCode} tamamlandı olarak işaretlendi. Teşekkürler.`,
        );
        return;
      case 'already_completed':
        await this.whatsAppSender.sendReply(
          senderPhone,
          `ℹ ${shortCode} zaten tamamlanmış görünüyor.`,
        );
        return;
      case 'cancelled':
        await this.whatsAppSender.sendReply(senderPhone, `⚠ ${shortCode} iptal edilmiş, tamamlanamaz.`);
        return;
      case 'not_found':
        await this.whatsAppSender.sendReply(
          senderPhone,
          `⚠ ${shortCode} için açık bir görev bulunamadı.`,
        );
        return;
    }
  }
}
