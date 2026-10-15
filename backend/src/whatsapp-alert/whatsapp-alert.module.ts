import { Module } from '@nestjs/common';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { AlertsModule } from '../alerts/alerts.module';
import { WhatsappAlertService } from './whatsapp-alert.service';

@Module({
  imports: [WhatsappModule, AlertsModule],
  providers: [WhatsappAlertService],
})
export class WhatsappAlertModule {}
