import { Module } from '@nestjs/common';
import { EmailModule } from '../email/email.module';
import { SettingsModule } from '../settings/settings.module';
import { NotificationFeedModule } from '../notification-feed/notification-feed.module';
import { AlertsService } from './alerts.service';

@Module({
  imports: [EmailModule, SettingsModule, NotificationFeedModule],
  providers: [AlertsService],
  exports: [AlertsService],
})
export class AlertsModule {}
