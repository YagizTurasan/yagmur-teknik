import type { LoggerService, LogLevel } from '@nestjs/common';
import * as winston from 'winston';
// esModuleInterop ile bu paketin default export'u tutarsız davranabiliyor;
// require-import CJS semantiğini garanti eder.
import DailyRotateFile = require('winston-daily-rotate-file');
import type { Repository } from 'typeorm';
import type { SystemLog, SystemLogLevel } from '../system-logs/entities/system-log.entity';

// Nest'in kendi iç çerçeve gürültüsü (route mapping, modül yükleme vb.) —
// konsola/dosyaya yine de yazılır ama kalıcı system_logs tablosunu şişirmesin.
const DB_IGNORED_CONTEXTS = new Set([
  'InstanceLoader',
  'RoutesResolver',
  'RouterExplorer',
  'NestFactory',
  'NestApplication',
]);

const NEST_TO_DB_LEVEL: Record<string, SystemLogLevel> = {
  log: 'info',
  error: 'error',
  warn: 'warn',
  debug: 'debug',
  verbose: 'verbose',
};

/**
 * Uygulama genelinde `new Logger(X.name).log/warn/error(...)` çağrılarının
 * hepsinin aktığı tek merkezi logger. main.ts'te `app.useLogger()` ile
 * global olarak takılır — hiçbir mevcut servis dosyasının değişmesi gerekmez.
 *
 * Üç hedefe birden yazar:
 *  1) Konsol (docker compose logs ile görülen, önceki davranışla aynı)
 *  2) Kalıcı, günlük döngülü dosya (/app/logs — container silinse de kaybolmaz)
 *  3) `system_logs` tablosu (panelden filtrelenip aranabilsin diye)
 *
 * DB deposu, uygulama tam açılıp DataSource hazır olduktan SONRA `attachRepository`
 * ile bağlanır — o ana kadar (açılış logları için) sadece 1 ve 2 çalışır.
 */
export class AppLogger implements LoggerService {
  private readonly winstonLogger: winston.Logger;
  private repository: Repository<SystemLog> | null = null;

  constructor() {
    this.winstonLogger = winston.createLogger({
      level: 'verbose',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message, context }) => {
          const ctx = context ? ` [${context}]` : '';
          return `${timestamp} ${level.toUpperCase()}${ctx} ${message}`;
        }),
      ),
      transports: [
        new winston.transports.Console(),
        new DailyRotateFile({
          dirname: '/app/logs',
          filename: 'backend-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          maxFiles: '30d',
          zippedArchive: true,
        }),
      ],
    });
  }

  attachRepository(repository: Repository<SystemLog>): void {
    this.repository = repository;
  }

  log(message: unknown, context?: string): void {
    this.write('log', message, context);
  }

  error(message: unknown, trace?: string, context?: string): void {
    this.write('error', message, context, trace);
  }

  warn(message: unknown, context?: string): void {
    this.write('warn', message, context);
  }

  debug(message: unknown, context?: string): void {
    this.write('debug', message, context);
  }

  verbose(message: unknown, context?: string): void {
    this.write('verbose', message, context);
  }

  // NestJS'in bufferLogs özelliği bunu çağırabilir; seviyeleri kısıtlamıyoruz.
  setLogLevels(_levels: LogLevel[]): void {
    // no-op: her seviyeyi zaten yakalıyoruz.
  }

  private write(nestLevel: string, rawMessage: unknown, context?: string, trace?: string): void {
    const message = typeof rawMessage === 'string' ? rawMessage : JSON.stringify(rawMessage);
    const winstonLevel = nestLevel === 'log' ? 'info' : nestLevel;

    this.winstonLogger.log(winstonLevel, message, { context });
    if (trace) {
      this.winstonLogger.log(winstonLevel, trace, { context });
    }

    if (!this.repository) return;
    if (context && DB_IGNORED_CONTEXTS.has(context)) return;

    const dbLevel = NEST_TO_DB_LEVEL[nestLevel] ?? 'info';
    this.repository
      .insert({
        level: dbLevel,
        context: context ?? 'App',
        message,
        meta: trace ? { trace } : null,
      })
      .catch(() => {
        // Loglama asla uygulamayı çökertmemeli — DB yazımı başarısız olursa sessizce geç.
      });
  }
}
