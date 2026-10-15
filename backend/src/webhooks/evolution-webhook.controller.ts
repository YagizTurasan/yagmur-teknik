import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Logger,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EvolutionWebhookService } from './evolution-webhook.service';
import { Public } from '../auth/public.decorator';

@Controller('webhooks')
export class EvolutionWebhookController {
  private readonly logger = new Logger(EvolutionWebhookController.name);

  constructor(
    private readonly webhookService: EvolutionWebhookService,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Post('evolution')
  @HttpCode(200)
  async handle(
    @Headers('x-webhook-token') token: string | undefined,
    @Body() body: { event?: string; instance?: string; data?: unknown },
  ) {
    const expectedToken = this.configService.get<string>('EVOLUTION_WEBHOOK_TOKEN');

    if (!expectedToken || token !== expectedToken) {
      this.logger.warn('Geçersiz/eksik webhook token ile istek reddedildi.');
      throw new UnauthorizedException('Geçersiz webhook token.');
    }

    await this.webhookService.handleEvent(body);
    return { received: true };
  }
}
