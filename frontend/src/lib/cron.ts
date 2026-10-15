import parser from 'cron-parser';

export type ScheduleMode = 'daily' | 'weekly' | 'monthly';

export interface SimpleScheduleConfig {
  mode: ScheduleMode;
  hour: number;
  minute: number;
  weekday?: number;
  day?: number;
}

export const WEEKDAY_LABELS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

/** Backend'deki schedules/cron.util.ts simpleConfigToCron ile birebir aynı algoritma. */
export function simpleConfigToCron(config: SimpleScheduleConfig): string {
  const { mode, hour, minute } = config;
  if (mode === 'daily') return `${minute} ${hour} * * *`;
  if (mode === 'weekly') return `${minute} ${hour} * * ${config.weekday ?? 0}`;
  return `${minute} ${hour} ${config.day ?? 1} * *`;
}

/** Verilen cron ifadesinden sonraki N çalışma zamanını hesaplar. Geçersizse fırlatır. */
export function getNextRuns(cronExpression: string, timezone: string, count = 3): Date[] {
  const interval = parser.parseExpression(cronExpression, {
    currentDate: new Date(),
    tz: timezone || 'Europe/Istanbul',
  });
  const runs: Date[] = [];
  for (let i = 0; i < count; i++) {
    runs.push(interval.next().toDate());
  }
  return runs;
}
