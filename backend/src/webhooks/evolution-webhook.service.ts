import { Injectable, Logger } from '@nestjs/common';
import { IncomingMessageService } from './incoming-message.service';
import { WhatsappConnectionService } from '../whatsapp/whatsapp-connection.service';

interface EvolutionWebhookBody {
  event?: string;
  instance?: string;
  data?: unknown;
}

@Injectable()
export class EvolutionWebhookService {
  private readonly logger = new Logger(EvolutionWebhookService.name);

  constructor(
    private readonly incomingMessageService: IncomingMessageService,
    private readonly connectionService: WhatsappConnectionService,
  ) {}

  async handleEvent(body: EvolutionWebhookBody): Promise<void> {
    switch (body.event) {
      case 'messages.upsert':
        await this.incomingMessageService.handleIncomingText(
          body.data as Parameters<IncomingMessageService['handleIncomingText']>[0],
        );
        break;
      case 'connection.update':
        await this.connectionService.handleConnectionUpdateEvent(
          body.data as { state?: string },
        );
        break;
      case 'messages.update':
        await this.incomingMessageService.handleMessageStatusUpdate(
          body.data as Parameters<IncomingMessageService['handleMessageStatusUpdate']>[0],
        );
        break;
      default:
        // İlgilenmediğimiz event'ler (ör. CONTACTS_UPSERT) sessizce yok sayılır.
        this.logger.debug(`İşlenmeyen webhook event'i: ${body.event}`);
        break;
    }
  }
}
