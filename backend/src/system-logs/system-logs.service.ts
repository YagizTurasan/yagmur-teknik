import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { LessThan, Repository } from 'typeorm';
import { SystemLog, SystemLogLevel } from './entities/system-log.entity';

export interface FindSystemLogsFilter {
  level?: SystemLogLevel;
  context?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

// Bu kadar günden eski kayıtlar, tablo sınırsız büyümesin diye her gün temizlenir.
const RETENTION_DAYS = 30;

@Injectable()
export class SystemLogsService {
  private readonly logger = new Logger(SystemLogsService.name);

  constructor(
    @InjectRepository(SystemLog)
    private readonly repository: Repository<SystemLog>,
  ) {}

  async findAll(filter: FindSystemLogsFilter) {
    const page = filter.page ?? 1;
    const limit = Math.min(filter.limit ?? 50, 200);

    const qb = this.repository.createQueryBuilder('log').orderBy('log.createdAt', 'DESC');

    if (filter.level) qb.andWhere('log.level = :level', { level: filter.level });
    if (filter.context) qb.andWhere('log.context = :context', { context: filter.context });
    if (filter.search) qb.andWhere('log.message ILIKE :search', { search: `%${filter.search}%` });
    if (filter.date_from) qb.andWhere('log.createdAt >= :from', { from: filter.date_from });
    if (filter.date_to) qb.andWhere('log.createdAt <= :to', { to: filter.date_to });

    const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { items, total, page, limit };
  }

  /** Ayarlar/Loglar sayfasında filtre seçeneği olarak kullanılacak benzersiz context listesi. */
  async findDistinctContexts(): Promise<string[]> {
    const rows = await this.repository
      .createQueryBuilder('log')
      .select('DISTINCT log.context', 'context')
      .orderBy('log.context', 'ASC')
      .getRawMany<{ context: string }>();
    return rows.map((r) => r.context);
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupOldLogs(): Promise<void> {
    const threshold = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
    const result = await this.repository.delete({ createdAt: LessThan(threshold) });
    if (result.affected) {
      this.logger.log(`${result.affected} adet ${RETENTION_DAYS} günden eski log kaydı temizlendi.`);
    }
  }
}
