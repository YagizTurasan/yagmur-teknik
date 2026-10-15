import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WhatsappStatus } from './entities/whatsapp-status.entity';
import { EvolutionModule } from './evolution.module';
import { WhatsappConnectionService } from './whatsapp-connection.service';
import { WhatsappConnectionController } from './whatsapp-connection.controller';

@Module({
  imports: [TypeOrmModule.forFeature([WhatsappStatus]), EvolutionModule],
  controllers: [WhatsappConnectionController],
  providers: [WhatsappConnectionService],
  exports: [WhatsappConnectionService, EvolutionModule],
})
export class WhatsappModule {}
