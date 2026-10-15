import { Injectable, Logger } from '@nestjs/common';
import { NotificationFeedService } from '../../notification-feed/notification-feed.service';
import { NotificationType } from '../../notification-feed/enums/notification-type.enum';
import { TaskAssignment } from '../../task-assignments/entities/task-assignment.entity';
import { ChannelResult } from '../channel-result';

/** Panel (in-app) bildirim kanalı: notifications tablosuna satır yazar. */
@Injectable()
export class PanelNotifier {
  private readonly logger = new Logger(PanelNotifier.name);

  constructor(private readonly notificationFeedService: NotificationFeedService) {}

  async notify(assignment: TaskAssignment): Promise<ChannelResult> {
    await this.notificationFeedService.create({
      type: NotificationType.TASK_COMPLETED,
      title: 'Görev tamamlandı',
      body: `${assignment.employee?.fullName ?? 'Bir çalışan'}, "${assignment.task?.title}" görevini tamamladı. (Kod: ${assignment.shortCode})`,
      relatedTaskId: assignment.taskId,
      relatedAssignmentId: assignment.id,
    });

    this.logger.log(
      `Panel bildirimi oluşturuldu → görev "${assignment.task?.title}" tamamlandı (${assignment.employee?.fullName}, kod ${assignment.shortCode})`,
    );

    return { channel: 'panel', ok: true };
  }
}
