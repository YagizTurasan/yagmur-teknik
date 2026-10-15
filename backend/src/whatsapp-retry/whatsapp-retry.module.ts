import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AlertsModule } from '../alerts/alerts.module';
import { WhatsappRetryService } from './whatsapp-retry.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TaskAssignment]),
    WhatsappModule,
    NotificationsModule,
    AlertsModule,
  ],
  providers: [WhatsappRetryService],
})
export class WhatsappRetryModule {}
