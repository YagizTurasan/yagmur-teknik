import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Schedule } from '../schedules/entities/schedule.entity';
import { TaskEngineModule } from '../task-engine/task-engine.module';
import { SchedulerService } from './scheduler.service';

@Module({
  imports: [TypeOrmModule.forFeature([Schedule]), TaskEngineModule],
  providers: [SchedulerService],
})
export class SchedulerModule {}
