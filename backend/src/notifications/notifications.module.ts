import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { SettingsModule } from '../settings/settings.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { AlertsModule } from '../alerts/alerts.module';
import { EmailModule } from '../email/email.module';
import { NotificationFeedModule } from '../notification-feed/notification-feed.module';
import { NotificationDispatcher } from './notification-dispatcher';
import { MultiChannelDispatcher } from './multi-channel-dispatcher.service';
import { WhatsAppSender } from './channels/whatsapp-sender.service';
import { EmailSender } from './channels/email-sender.service';
import { PanelNotifier } from './channels/panel-notifier.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TaskAssignment]),
    SettingsModule,
    WhatsappModule,
    AlertsModule,
    EmailModule,
    NotificationFeedModule,
  ],
  providers: [
    WhatsAppSender,
    EmailSender,
    PanelNotifier,
    MultiChannelDispatcher,
    {
      // Prompt 2'nin log-only stub'ının yerini gerçek çok-kanallı dispatcher aldı.
      // Prompt 4, sadece EmailSender/PanelNotifier'ı gerçek implementasyonla
      // değiştirecek; bu bağlama ve motor kodu değişmeyecek.
      provide: NotificationDispatcher,
      useClass: MultiChannelDispatcher,
    },
  ],
  exports: [NotificationDispatcher, WhatsAppSender],
})
export class NotificationsModule {}
