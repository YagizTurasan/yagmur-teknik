import { Controller, Get, HttpException, HttpStatus } from '@nestjs/common';
import { Public } from '../auth/public.decorator';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  /**
   * Readiness: gerçek bağımlılıkları (Postgres, Redis, Evolution API) kontrol
   * eder. Herhangi biri erişilemezse 503 döner — dış izleme/uptime araçlarının
   * gerçek arıza durumunu görebilmesi için.
   */
  @Public()
  @Get()
  async check() {
    const result = await this.healthService.checkAll();

    if (result.status !== 'ok') {
      throw new HttpException(result, HttpStatus.SERVICE_UNAVAILABLE);
    }

    return result;
  }

  /**
   * Liveness: sadece Nest process'inin ayakta olduğunu doğrular, hiçbir dış
   * bağımlılığa bakmaz. İleride bir container orkestratörü eklenirse, kısa
   * süreli bir DB/Redis kesintisinde backend'i gereksiz yere yeniden
   * başlatmasın diye readiness'ten (yukarıdaki `check()`) ayrı tutulur.
   */
  @Public()
  @Get('live')
  live() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
