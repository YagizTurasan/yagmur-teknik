import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module';
import { EmailService } from './email.service';
import { EmailController } from './email.controller';

@Module({
  imports: [SettingsModule],
  controllers: [EmailController],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
