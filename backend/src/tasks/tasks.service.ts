import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { TaskRecipient } from './entities/task-recipient.entity';
import { TaskTriggerType } from './enums/task-trigger-type.enum';
import { Schedule } from '../schedules/entities/schedule.entity';
import { Employee } from '../employees/entities/employee.entity';
import { TaskRun } from '../task-runs/entities/task-run.entity';
import { AssignmentStatus } from '../task-assignments/enums/assignment-status.enum';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { QuickSendDto } from './dto/quick-send.dto';
import { FindTasksQueryDto } from './dto/find-tasks-query.dto';
import { CreateScheduleDto } from '../schedules/dto/create-schedule.dto';
import {
  computeNextRunAt,
  simpleConfigToCron,
  validateCronExpression,
} from '../schedules/cron.util';

const DEFAULT_TIMEZONE = 'Europe/Istanbul';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly tasksRepository: Repository<Task>,
    @InjectRepository(TaskRecipient)
    private readonly taskRecipientsRepository: Repository<TaskRecipient>,
    @InjectRepository(Schedule)
    private readonly schedulesRepository: Repository<Schedule>,
    @InjectRepository(Employee)
    private readonly employeesRepository: Repository<Employee>,
    @InjectRepository(TaskRun)
    private readonly taskRunsRepository: Repository<TaskRun>,
    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateTaskDto): Promise<Task> {
    this.validateScheduleShape(dto.trigger_type, dto.schedule);
    await this.assertEmployeeIdsExist(dto.recipient_employee_ids);

    const savedTaskId = await this.dataSource.transaction(async (manager) => {
      const task = manager.create(Task, {
        title: dto.title,
        messageBody: dto.message_body,
        triggerType: dto.trigger_type,
        employeeChannels: dto.employee_channels,
        managerChannels: dto.manager_channels,
        overdueAfterMinutes: dto.overdue_after_minutes,
      });
      const savedTask = await manager.save(task);

      await this.syncRecipients(manager, savedTask.id, dto.recipient_employee_ids);

      if (dto.trigger_type === TaskTriggerType.SCHEDULED && dto.schedule) {
        await this.upsertSchedule(manager, savedTask.id, dto.schedule);
      }

      return savedTask.id;
    });

    return this.findOne(savedTaskId);
  }

  async findAll(filters: FindTasksQueryDto) {
    const qb = this.tasksRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.schedule', 'schedule')
      .leftJoinAndSelect('task.recipients', 'recipients')
      .orderBy('task.createdAt', 'DESC');

    if (filters.trigger_type) {
      qb.andWhere('task.triggerType = :triggerType', {
        triggerType: filters.trigger_type,
      });
    }
    if (filters.is_active !== undefined) {
      qb.andWhere('task.isActive = :isActive', { isActive: filters.is_active });
    }

    const tasks = await qb.getMany();
    return tasks.map((task) => this.toListItem(task));
  }

  async findOne(id: string) {
    const task = await this.tasksRepository.findOne({
      where: { id },
      relations: ['recipients', 'recipients.employee', 'schedule'],
    });
    if (!task) {
      throw new NotFoundException('Görev bulunamadı.');
    }

    const recentRuns = await this.taskRunsRepository.find({
      where: { taskId: id },
      order: { triggeredAt: 'DESC' },
      take: 5,
      relations: ['assignments'],
    });

    return {
      ...task,
      recentRuns: recentRuns.map((run) => this.toRunSummary(run)),
    };
  }

  async findOneEntity(id: string): Promise<Task> {
    const task = await this.tasksRepository.findOneBy({ id });
    if (!task) {
      throw new NotFoundException('Görev bulunamadı.');
    }
    return task;
  }

  async findOneForTrigger(id: string): Promise<Task> {
    const task = await this.tasksRepository.findOne({
      where: { id },
      relations: ['recipients'],
    });
    if (!task) {
      throw new NotFoundException('Görev bulunamadı.');
    }
    return task;
  }

  async update(id: string, dto: UpdateTaskDto): Promise<ReturnType<TasksService['findOne']>> {
    const task = await this.findOneEntity(id);
    const effectiveTriggerType = dto.trigger_type ?? task.triggerType;

    if (dto.employee_channels && dto.employee_channels.length === 0) {
      throw new BadRequestException('employee_channels en az bir kanal içermeli.');
    }
    if (dto.manager_channels && dto.manager_channels.length === 0) {
      throw new BadRequestException('manager_channels en az bir kanal içermeli.');
    }

    if (dto.recipient_employee_ids) {
      await this.assertEmployeeIdsExist(dto.recipient_employee_ids);
    }

    if (effectiveTriggerType === TaskTriggerType.SCHEDULED) {
      if (dto.schedule) {
        this.assertScheduleInputShape(dto.schedule);
      } else {
        const existingSchedule = await this.schedulesRepository.findOneBy({ taskId: id });
        if (!existingSchedule) {
          throw new BadRequestException(
            'trigger_type=scheduled için "schedule" alanı zorunludur (bu görevin henüz bir zamanlaması yok).',
          );
        }
      }
    } else if (dto.schedule) {
      throw new BadRequestException('trigger_type=manual için "schedule" gönderilmemelidir.');
    }

    await this.dataSource.transaction(async (manager) => {
      if (dto.title !== undefined) task.title = dto.title;
      if (dto.message_body !== undefined) task.messageBody = dto.message_body;
      if (dto.trigger_type !== undefined) task.triggerType = dto.trigger_type;
      if (dto.employee_channels !== undefined) task.employeeChannels = dto.employee_channels;
      if (dto.manager_channels !== undefined) task.managerChannels = dto.manager_channels;
      if (dto.is_active !== undefined) task.isActive = dto.is_active;
      if (dto.overdue_after_minutes !== undefined) task.overdueAfterMinutes = dto.overdue_after_minutes;

      await manager.save(task);

      if (dto.recipient_employee_ids !== undefined) {
        await this.syncRecipients(manager, task.id, dto.recipient_employee_ids);
      }

      if (effectiveTriggerType === TaskTriggerType.SCHEDULED) {
        if (dto.schedule) {
          await this.upsertSchedule(manager, task.id, dto.schedule);
        }
        // dto.schedule verilmediyse var olan schedule'a dokunulmaz.
      } else {
        // manual'a geçildiyse (ya da zaten manual ise) var olan schedule kaldırılır.
        await manager.delete(Schedule, { taskId: task.id });
      }
    });

    return this.findOne(id);
  }

  async softDelete(id: string): Promise<Task> {
    const task = await this.findOneEntity(id);
    task.isActive = false;
    // NOT: schedule kaydı silinmez/pasife alınmaz; zamanlayıcı poll sorgusu
    // her durumda task.isActive=true şartını arayacağı için ek bir işlem gerekmez.
    return this.tasksRepository.save(task);
  }

  async createAdhocTask(dto: QuickSendDto): Promise<Task> {
    await this.assertEmployeeIdsExist(dto.recipient_employee_ids);

    return this.dataSource.transaction(async (manager) => {
      const task = manager.create(Task, {
        title: dto.title,
        messageBody: dto.message_body,
        triggerType: TaskTriggerType.MANUAL,
        employeeChannels: dto.employee_channels,
        managerChannels: dto.manager_channels,
        isAdhoc: true,
      });
      const savedTask = await manager.save(task);
      await this.syncRecipients(manager, savedTask.id, dto.recipient_employee_ids);

      savedTask.recipients = dto.recipient_employee_ids.map(
        (employeeId) =>
          ({ taskId: savedTask.id, employeeId }) as TaskRecipient,
      );

      return savedTask;
    });
  }

  async getRuns(taskId: string) {
    await this.findOneEntity(taskId);

    const runs = await this.taskRunsRepository.find({
      where: { taskId },
      order: { triggeredAt: 'DESC' },
      relations: ['assignments'],
    });

    return runs.map((run) => this.toRunSummary(run));
  }

  private toListItem(task: Task) {
    const { recipients, schedule, ...rest } = task;
    return {
      ...rest,
      recipientCount: recipients?.length ?? 0,
      schedule: schedule
        ? {
            cronExpression: schedule.cronExpression,
            simpleConfig: schedule.simpleConfig,
            timezone: schedule.timezone,
            isActive: schedule.isActive,
            nextRunAt: schedule.nextRunAt,
            lastRunAt: schedule.lastRunAt,
          }
        : null,
    };
  }

  private toRunSummary(run: TaskRun) {
    const assignments = run.assignments ?? [];
    return {
      id: run.id,
      triggerSource: run.triggerSource,
      triggeredByUserId: run.triggeredByUserId,
      triggeredAt: run.triggeredAt,
      totalAssignments: assignments.length,
      completedCount: assignments.filter((a) => a.status === AssignmentStatus.COMPLETED)
        .length,
      pendingCount: assignments.filter((a) => a.status === AssignmentStatus.PENDING).length,
      failedCount: assignments.filter((a) => a.status === AssignmentStatus.FAILED).length,
    };
  }

  private validateScheduleShape(
    triggerType: TaskTriggerType,
    schedule?: CreateScheduleDto,
  ): void {
    if (triggerType === TaskTriggerType.SCHEDULED) {
      if (!schedule) {
        throw new BadRequestException(
          'trigger_type=scheduled için "schedule" alanı zorunludur.',
        );
      }
      this.assertScheduleInputShape(schedule);
    } else if (schedule) {
      throw new BadRequestException('trigger_type=manual için "schedule" gönderilmemelidir.');
    }
  }

  private assertScheduleInputShape(schedule: CreateScheduleDto): void {
    if (!schedule.cron_expression && !schedule.simple_config) {
      throw new BadRequestException(
        'schedule içinde "cron_expression" veya "simple_config" alanlarından biri zorunludur.',
      );
    }
    if (schedule.cron_expression && schedule.simple_config) {
      throw new BadRequestException(
        'schedule içinde aynı anda hem "cron_expression" hem "simple_config" verilemez.',
      );
    }
  }

  private async assertEmployeeIdsExist(ids: string[]): Promise<void> {
    if (ids.length === 0) {
      throw new BadRequestException('En az bir alıcı (recipient_employee_ids) olmalı.');
    }
    const uniqueIds = Array.from(new Set(ids));
    const found = await this.employeesRepository.findBy({ id: In(uniqueIds) });
    if (found.length !== uniqueIds.length) {
      throw new BadRequestException(
        'recipient_employee_ids içinde geçersiz/var olmayan çalışan id(leri) var.',
      );
    }
  }

  private async syncRecipients(
    manager: EntityManager,
    taskId: string,
    employeeIds: string[],
  ): Promise<void> {
    await manager.delete(TaskRecipient, { taskId });
    const uniqueIds = Array.from(new Set(employeeIds));
    const recipients = uniqueIds.map((employeeId) =>
      manager.create(TaskRecipient, { taskId, employeeId }),
    );
    await manager.save(recipients);
  }

  private async upsertSchedule(
    manager: EntityManager,
    taskId: string,
    dto: CreateScheduleDto,
  ): Promise<void> {
    this.assertScheduleInputShape(dto);

    const timezone = dto.timezone ?? DEFAULT_TIMEZONE;
    const cronExpression = dto.simple_config
      ? simpleConfigToCron(dto.simple_config)
      : (dto.cron_expression as string);
    const simpleConfig = dto.simple_config
      ? ((dto.simple_config as unknown) as Record<string, unknown>)
      : null;

    validateCronExpression(cronExpression);
    const nextRunAt = computeNextRunAt(cronExpression, timezone);

    let schedule = await manager.findOneBy(Schedule, { taskId });
    if (!schedule) {
      schedule = manager.create(Schedule, { taskId });
    }
    schedule.cronExpression = cronExpression;
    schedule.simpleConfig = simpleConfig;
    schedule.timezone = timezone;
    schedule.nextRunAt = nextRunAt;
    await manager.save(schedule);
  }
}
