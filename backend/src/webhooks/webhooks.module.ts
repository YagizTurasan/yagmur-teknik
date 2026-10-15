import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { TaskAssignmentsModule } from '../task-assignments/task-assignments.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SettingsModule } from '../settings/settings.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { EvolutionWebhookController } from './evolution-webhook.controller';
import { EvolutionWebhookService } from './evolution-webhook.service';
import { IncomingMessageService } from './incoming-message.service';
import { MessageMatcherService } from './message-matcher.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TaskAssignment]),
    TaskAssignmentsModule,
    NotificationsModule,
    SettingsModule,
    WhatsappModule,
  ],
  controllers: [EvolutionWebhookController],
  providers: [EvolutionWebhookService, IncomingMessageService, MessageMatcherService],
})
export class WebhooksModule {}
