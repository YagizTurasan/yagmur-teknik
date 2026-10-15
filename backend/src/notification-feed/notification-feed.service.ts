import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationType } from './enums/notification-type.enum';
import { FindNotificationsQueryDto } from './dto/find-notifications-query.dto';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export interface CreateNotificationParams {
  type: NotificationType;
  title: string;
  body: string;
  relatedTaskId?: string | null;
  relatedAssignmentId?: string | null;
}

@Injectable()
export class NotificationFeedService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,
  ) {}

  async create(params: CreateNotificationParams): Promise<Notification> {
    const notification = this.notificationsRepository.create({
      type: params.type,
      title: params.title,
      body: params.body,
      relatedTaskId: params.relatedTaskId ?? null,
      relatedAssignmentId: params.relatedAssignmentId ?? null,
    });
    return this.notificationsRepository.save(notification);
  }

  async findAll(query: FindNotificationsQueryDto) {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;

    const qb = this.notificationsRepository
      .createQueryBuilder('notification')
      .orderBy('notification.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.is_read !== undefined) {
      qb.andWhere('notification.isRead = :isRead', { isRead: query.is_read });
    }

    const [items, total] = await qb.getManyAndCount();
    return { items, total, page, limit };
  }

  async unreadCount(): Promise<number> {
    return this.notificationsRepository.count({ where: { isRead: false } });
  }

  async markRead(id: string): Promise<Notification> {
    const notification = await this.notificationsRepository.findOneBy({ id });
    if (!notification) {
      throw new NotFoundException('Bildirim bulunamadı.');
    }
    notification.isRead = true;
    return this.notificationsRepository.save(notification);
  }

  async markAllRead(): Promise<{ updated: number }> {
    const result = await this.notificationsRepository.update(
      { isRead: false },
      { isRead: true },
    );
    return { updated: result.affected ?? 0 };
  }
}
