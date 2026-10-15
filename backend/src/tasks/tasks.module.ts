import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Task } from './entities/task.entity';
import { TaskRecipient } from './entities/task-recipient.entity';
import { Schedule } from '../schedules/entities/schedule.entity';
import { Employee } from '../employees/entities/employee.entity';
import { TaskRun } from '../task-runs/entities/task-run.entity';
import { TaskEngineModule } from '../task-engine/task-engine.module';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task, TaskRecipient, Schedule, Employee, TaskRun]),
    TaskEngineModule,
  ],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TypeOrmModule],
})
export class TasksModule {}
