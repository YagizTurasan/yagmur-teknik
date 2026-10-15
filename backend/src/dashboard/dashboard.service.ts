import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { TaskAssignment } from '../task-assignments/entities/task-assignment.entity';
import { AssignmentStatus } from '../task-assignments/enums/assignment-status.enum';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(TaskAssignment)
    private readonly assignmentsRepository: Repository<TaskAssignment>,
  ) {}

  async summary() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [sentToday, pending, completedToday, overdue] = await Promise.all([
      this.assignmentsRepository.count({
        where: { sentAt: MoreThanOrEqual(startOfToday) },
      }),
      this.assignmentsRepository.count({
        where: { status: AssignmentStatus.PENDING },
      }),
      this.assignmentsRepository.count({
        where: { completedAt: MoreThanOrEqual(startOfToday) },
      }),
      // "Geciken" eşiği artık göreve özel (tasks.overdue_after_minutes) — tek bir
      // global sabit değil. Her assignment, kendi görevindeki dakika değerine göre
      // karşılaştırılır (bkz. Task entity: overdueAfterMinutes, varsayılan 120).
      this.assignmentsRepository
        .createQueryBuilder('assignment')
        .innerJoin('assignment.task', 'task')
        .where('assignment.status = :status', { status: AssignmentStatus.PENDING })
        .andWhere(
          `assignment.created_at <= NOW() - (task.overdue_after_minutes || ' minutes')::interval`,
        )
        .getCount(),
    ]);

    return { sentToday, pending, completedToday, overdue };
  }
}
