import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Schedule } from '../schedules/entities/schedule.entity';
import { computeNextRunAt } from '../schedules/cron.util';
import { TaskEngineService } from '../task-engine/task-engine.service';
import { TriggerSource } from '../task-runs/enums/trigger-source.enum';

/**
 * DB yoklama (polling) tabanlı zamanlayıcı. Hafızada dinamik cron job
 * KAYDETMEZ — her dakika tek bir job çalışıp vadesi gelmiş schedule'ları
 * Postgres'ten okur. Bu, Mac uyku/restart senaryolarına dayanıklıdır:
 * makine uyanınca bir sonraki dakikalık yoklama gecikmiş görevi yakalar.
 *
 * Misfire politikası: next_run_at hesaplanırken referans olarak eski
 * (kaçırılmış) next_run_at değil, gerçek "şimdi" kullanılır. Böylece
 * sistem uzun süre kapalı kalıp birden çok periyot kaçırılmışsa bile
 * TEK SEFER tetiklenir ve next_run_at doğrudan bir sonraki geleceğe atlar.
 */
@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  // Tek instance için basit eşzamanlılık koruması: önceki yoklama turu
  // bitmeden yenisi başlamasın (bir turun 1 dakikadan uzun sürmesi durumunda).
  private isPolling = false;

  constructor(
    @InjectRepository(Schedule)
    private readonly schedulesRepository: Repository<Schedule>,
    private readonly taskEngineService: TaskEngineService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async pollDueSchedules(): Promise<void> {
    if (this.isPolling) {
      this.logger.warn('Önceki yoklama turu hâlâ sürüyor, bu tur atlanıyor.');
      return;
    }
    this.isPolling = true;

    try {
      const now = new Date();

      const dueSchedules = await this.schedulesRepository
        .createQueryBuilder('schedule')
        .innerJoinAndSelect('schedule.task', 'task')
        .leftJoinAndSelect('task.recipients', 'recipients')
        .where('schedule.isActive = true')
        .andWhere('schedule.nextRunAt <= :now', { now })
        .andWhere('task.isActive = true')
        .getMany();

      if (dueSchedules.length === 0) {
        return;
      }

      this.logger.log(`${dueSchedules.length} vadesi gelmiş schedule bulundu.`);

      for (const schedule of dueSchedules) {
        await this.processSchedule(schedule, now);
      }
    } catch (error) {
      this.logger.error(
        'Zamanlayıcı yoklama sırasında beklenmeyen hata.',
        (error as Error).stack,
      );
    } finally {
      this.isPolling = false;
    }
  }

  private async processSchedule(schedule: Schedule, now: Date): Promise<void> {
    try {
      await this.taskEngineService.triggerTask({
        task: schedule.task,
        triggerSource: TriggerSource.SCHEDULED,
        triggeredByUserId: null,
      });
    } catch (error) {
      this.logger.error(
        `Schedule ${schedule.id} (task ${schedule.taskId}) tetiklenirken hata: ${(error as Error).message}`,
      );
    }

    schedule.lastRunAt = now;
    schedule.nextRunAt = computeNextRunAt(schedule.cronExpression, schedule.timezone, now);
    await this.schedulesRepository.save(schedule);

    this.logger.log(
      `Schedule ${schedule.id} işlendi → last_run_at=${now.toISOString()}, next_run_at=${schedule.nextRunAt.toISOString()}`,
    );
  }
}
