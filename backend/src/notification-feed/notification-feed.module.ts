import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationFeedController } from './notification-feed.controller';
import { NotificationFeedService } from './notification-feed.service';

@Module({
  imports: [TypeOrmModule.forFeature([Notification])],
  controllers: [NotificationFeedController],
  providers: [NotificationFeedService],
  exports: [NotificationFeedService],
})
export class NotificationFeedModule {}
