import { Controller, Get, Post } from '@nestjs/common';
import { WhatsappConnectionService } from './whatsapp-connection.service';

@Controller('whatsapp')
export class WhatsappConnectionController {
  constructor(private readonly connectionService: WhatsappConnectionService) {}

  @Post('connect')
  connect() {
    return this.connectionService.connect();
  }

  @Get('qr')
  getQr() {
    return this.connectionService.getQr();
  }

  @Get('status')
  getStatus() {
    return this.connectionService.getStatus();
  }

  @Post('disconnect')
  disconnect() {
    return this.connectionService.disconnect();
  }

  @Post('reconnect')
  reconnect() {
    return this.connectionService.reconnect();
  }
}
