import { Controller, Post } from '@nestjs/common';
import { EmailService } from './email.service';

@Controller('email')
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  /** Ayarlar sayfasındaki "Bağlantıyı test et" butonu: güncel SMTP ayarlarını
   *  yeniden okuyup canlı bağlantı doğrulaması yapar. */
  @Post('test-smtp')
  async testSmtp() {
    return this.emailService.reload();
  }
}
