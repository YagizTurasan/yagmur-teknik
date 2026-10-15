import { BadRequestException } from '@nestjs/common';
import { CronExpressionParser } from 'cron-parser';
import { ScheduleMode } from './enums/schedule-mode.enum';

export interface SimpleScheduleConfig {
  mode: ScheduleMode;
  hour: number;
  minute?: number;
  weekday?: number; // 0=Pazar ... 6=Cumartesi (standart cron)
  day?: number; // 1-28
}

/**
 * Basit zamanlama arayüzünü (mode/hour/...) motorun kullandığı cron
 * ifadesine çevirir. Dönen cron_expression, simple_config ile birlikte
 * saklanır ki arayüz basit modu geri kurabilsin.
 */
export function simpleConfigToCron(config: SimpleScheduleConfig): string {
  const minute = config.minute ?? 0;
  const hour = config.hour;

  switch (config.mode) {
    case ScheduleMode.DAILY:
      return `${minute} ${hour} * * *`;

    case ScheduleMode.WEEKLY:
      if (config.weekday === undefined) {
        throw new BadRequestException('weekly modda "weekday" alanı zorunludur.');
      }
      return `${minute} ${hour} * * ${config.weekday}`;

    case ScheduleMode.MONTHLY:
      if (config.day === undefined) {
        throw new BadRequestException('monthly modda "day" alanı zorunludur.');
      }
      if (config.day > 28) {
        // Kısa aylarda (ör. Şubat) 29/30/31 atlanabilir. "Ayın son günü" desteği ileride eklenecek.
        throw new BadRequestException(
          'monthly modda "day" değeri 28\'den büyük olamaz (kısa aylarda tetiklenmeyi kaçırabilir).',
        );
      }
      return `${minute} ${hour} ${config.day} * *`;

    default:
      throw new BadRequestException(`Bilinmeyen schedule modu: ${String(config.mode)}`);
  }
}

export function validateCronExpression(cronExpression: string): void {
  try {
    CronExpressionParser.parse(cronExpression);
  } catch {
    throw new BadRequestException(`Geçersiz cron ifadesi: ${cronExpression}`);
  }
}

/**
 * Verilen cron ifadesi + timezone'a göre, fromDate'ten (varsayılan: şimdi)
 * KESİNLİKLE SONRAKİ ilk çalışma zamanını hesaplar. Misfire (kaçırma)
 * durumunda next_run_at'i yeniden hesaplarken fromDate olarak gerçek "şimdi"
 * verilmesi, geçmişte kaçan periyotların tek tek işlenmesini değil, doğrudan
 * bir sonraki geleceğe atlanmasını sağlar.
 */
export function computeNextRunAt(
  cronExpression: string,
  timezone: string,
  fromDate: Date = new Date(),
): Date {
  try {
    const interval = CronExpressionParser.parse(cronExpression, {
      currentDate: fromDate,
      tz: timezone,
    });
    return interval.next().toDate();
  } catch {
    throw new BadRequestException(
      `Geçersiz cron ifadesi ya da timezone: "${cronExpression}" / "${timezone}"`,
    );
  }
}
