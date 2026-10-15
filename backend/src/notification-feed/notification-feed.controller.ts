import { Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { NotificationFeedService } from './notification-feed.service';
import { FindNotificationsQueryDto } from './dto/find-notifications-query.dto';

@Controller('notifications')
export class NotificationFeedController {
  constructor(private readonly notificationFeedService: NotificationFeedService) {}

  @Get()
  findAll(@Query() query: FindNotificationsQueryDto) {
    return this.notificationFeedService.findAll(query);
  }

  @Get('unread-count')
  async unreadCount() {
    const count = await this.notificationFeedService.unreadCount();
    return { count };
  }

  @Patch('read-all')
  markAllRead() {
    return this.notificationFeedService.markAllRead();
  }

  @Patch(':id/read')
  markRead(@Param('id', ParseUUIDPipe) id: string) {
    return this.notificationFeedService.markRead(id);
  }
}
