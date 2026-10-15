import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskAssignment } from './entities/task-assignment.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { TaskAssignmentsController } from './task-assignments.controller';
import { TaskAssignmentsService } from './task-assignments.service';

@Module({
  imports: [TypeOrmModule.forFeature([TaskAssignment]), NotificationsModule],
  controllers: [TaskAssignmentsController],
  providers: [TaskAssignmentsService],
  exports: [TypeOrmModule, TaskAssignmentsService],
})
export class TaskAssignmentsModule {}
