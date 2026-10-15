import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskAssignment } from './entities/task-assignment.entity';
import { AssignmentStatus } from './enums/assignment-status.enum';
import { FindAssignmentsQueryDto } from './dto/find-assignments-query.dto';
import { CompletionResult } from './assignment-completion-result';
import { NotificationDispatcher } from '../notifications/notification-dispatcher';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

@Injectable()
export class TaskAssignmentsService {
  constructor(
    @InjectRepository(TaskAssignment)
    private readonly assignmentsRepository: Repository<TaskAssignment>,
    private readonly dispatcher: NotificationDispatcher,
  ) {}

  async findAll(query: FindAssignmentsQueryDto) {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;

    const qb = this.assignmentsRepository
      .createQueryBuilder('assignment')
      .leftJoinAndSelect('assignment.employee', 'employee')
      .leftJoinAndSelect('assignment.task', 'task')
      .orderBy('assignment.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.status) {
      qb.andWhere('assignment.status = :status', { status: query.status });
    }
    if (query.employee_id) {
      qb.andWhere('assignment.employeeId = :employeeId', { employeeId: query.employee_id });
    }
    if (query.task_id) {
      qb.andWhere('assignment.taskId = :taskId', { taskId: query.task_id });
    }
    if (query.date_from) {
      qb.andWhere('assignment.createdAt >= :dateFrom', { dateFrom: query.date_from });
    }
    if (query.date_to) {
      qb.andWhere('assignment.createdAt <= :dateTo', { dateTo: query.date_to });
    }

    const [items, total] = await qb.getManyAndCount();

    return { items, total, page, limit };
  }

  async findByShortCode(shortCode: string): Promise<TaskAssignment> {
    const assignment = await this.assignmentsRepository.findOne({
      where: { shortCode },
      relations: ['employee', 'task', 'taskRun'],
    });
    if (!assignment) {
      throw new NotFoundException(`"${shortCode}" koduna sahip bir gönderim bulunamadı.`);
    }
    return assignment;
  }

  /**
   * "G-142 tamam" akışının çekirdeği. Prompt 3'te WhatsApp webhook'u bu
   * metodu doğrudan çağıracak; bu yüzden hatalı durumlar için exception
   * fırlatmak yerine ayırt edilebilir bir sonuç (outcome) döndürülür.
   */
  async completeAssignment(
    shortCode: string,
    confirmationText: string,
  ): Promise<CompletionResult> {
    const assignment = await this.assignmentsRepository.findOne({
      where: { shortCode },
      relations: ['employee', 'task'],
    });

    if (!assignment) {
      return { outcome: 'not_found', assignment: null };
    }

    if (assignment.status === AssignmentStatus.COMPLETED) {
      return { outcome: 'already_completed', assignment };
    }

    if (assignment.status === AssignmentStatus.CANCELLED) {
      return { outcome: 'cancelled', assignment };
    }

    assignment.status = AssignmentStatus.COMPLETED;
    assignment.completedAt = new Date();
    assignment.confirmationText = confirmationText;
    await this.assignmentsRepository.save(assignment);

    await this.dispatcher.notifyManagerCompleted(assignment);

    return { outcome: 'completed', assignment };
  }

  /**
   * E-mail'deki "Görevi Tamamladım" linkinin (GET /confirm/:token) çekirdeği.
   * Token tek başına yetki kanıtıdır; completeAssignment zaten idempotent
   * olduğu için aynı token tekrar kullanılırsa "already_completed" döner.
   */
  async completeByConfirmationToken(token: string): Promise<CompletionResult> {
    const assignment = await this.assignmentsRepository.findOneBy({
      confirmationToken: token,
    });

    if (!assignment) {
      return { outcome: 'not_found', assignment: null };
    }

    return this.completeAssignment(assignment.shortCode, 'E-posta ile onaylandı');
  }
}
