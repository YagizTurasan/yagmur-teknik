import { Module } from '@nestjs/common';
import { TaskAssignmentsModule } from '../task-assignments/task-assignments.module';
import { EmailConfirmationController } from './email-confirmation.controller';

@Module({
  imports: [TaskAssignmentsModule],
  controllers: [EmailConfirmationController],
})
export class EmailConfirmationModule {}
