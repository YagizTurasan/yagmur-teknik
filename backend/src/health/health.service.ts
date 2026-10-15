import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import axios from 'axios';
import Redis from 'ioredis';

const CHECK_TIMEOUT_MS = 2000;

export type ComponentStatus = 'ok' | 'error';

export interface HealthCheckResult {
  status: ComponentStatus;
  timestamp: string;
  checks: {
    postgres: ComponentStatus;
    redis: ComponentStatus;
    evolution: ComponentStatus;
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * `/health` için gerçek bağımlılık kontrolleri. Her kontrol kısa bir
 * zaman aşımıyla sınırlıdır ki takılı kalan bir bağımlılık, health check'in
 * kendisini de asıp gerçek durumu asla raporlayamamasına yol açmasın.
 */
@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {}

  async checkAll(): Promise<HealthCheckResult> {
    const [postgres, redis, evolution] = await Promise.all([
      this.checkPostgres(),
      this.checkRedis(),
      this.checkEvolution(),
    ]);

    const allOk = postgres === 'ok' && redis === 'ok' && evolution === 'ok';

    return {
      status: allOk ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      checks: { postgres, redis, evolution },
    };
  }

  private async checkPostgres(): Promise<ComponentStatus> {
    try {
      await withTimeout(this.dataSource.query('SELECT 1'), CHECK_TIMEOUT_MS);
      return 'ok';
    } catch (error) {
      this.logger.warn(`Postgres health kontrolü başarısız: ${(error as Error).message}`);
      return 'error';
    }
  }

  private async checkRedis(): Promise<ComponentStatus> {
    const host = this.configService.get<string>('REDIS_HOST', 'redis');
    const port = Number(this.configService.get('REDIS_PORT', 6379));

    // Backend'in kendisi Redis'i doğrudan kullanmıyor (sadece Evolution API'nin
    // kendi önbelleği için var), bu yüzden kalıcı bir client tutmuyoruz — her
    // health check'te tek seferlik, izole bir bağlantı açılıp kapatılır.
    const client = new Redis({
      host,
      port,
      lazyConnect: true,
      connectTimeout: CHECK_TIMEOUT_MS,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
    });
    // ioredis, bağlantı hatasında 'error' event'i fırlatır; dinleyici yoksa
    // Node bunu yakalanmamış hata sayıp process'i çökertir.
    client.on('error', () => undefined);

    try {
      await withTimeout(client.connect(), CHECK_TIMEOUT_MS);
      const pong = await withTimeout(client.ping(), CHECK_TIMEOUT_MS);
      return pong === 'PONG' ? 'ok' : 'error';
    } catch (error) {
      this.logger.warn(`Redis health kontrolü başarısız: ${(error as Error).message}`);
      return 'error';
    } finally {
      client.disconnect();
    }
  }

  private async checkEvolution(): Promise<ComponentStatus> {
    const baseURL = this.configService.get<string>('EVOLUTION_API_URL', '');
    try {
      const response = await axios.get(baseURL, { timeout: CHECK_TIMEOUT_MS });
      return response.status === 200 ? 'ok' : 'error';
    } catch (error) {
      this.logger.warn(`Evolution API health kontrolü başarısız: ${(error as Error).message}`);
      return 'error';
    }
  }
}
