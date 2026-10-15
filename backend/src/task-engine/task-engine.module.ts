import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskRun } from '../task-runs/entities/task-run.entity';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { Employee } from '../employees/entities/employee.entity';
import { ShortCodeModule } from '../common/short-code/short-code.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { TaskEngineService } from './task-engine.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TaskRun, TaskAssignment, Employee]),
    ShortCodeModule,
    NotificationsModule,
  ],
  providers: [TaskEngineService],
  exports: [TaskEngineService],
})
export class TaskEngineModule {}
