import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import fastifyCookie from '@fastify/cookie';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import { FastifyInstance } from 'fastify';
import { AppModule } from './app.module';
import { AppLogger } from './logging/app-logger';
import { SystemLog } from './system-logs/entities/system-log.entity';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const appLogger = new AppLogger();

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
    { bufferLogs: true },
  );
  app.useLogger(appLogger);

  // SIGTERM/SIGINT'te Nest'in onModuleDestroy vb. lifecycle hook'larını
  // çağırabilmesi için gerekli — bkz. IpSlidingWindowGuard'ın periyodik
  // temizlik interval'ini kapatması (aksi halde docker stop sırasında
  // process hook'lar hiç çalışmadan direkt öldürülürdü).
  app.enableShutdownHooks();

  // DataSource tam kurulduktan sonra kalıcı log deposunu bağla — açılış
  // logları (route mapping vb.) DB'ye yazılamaz ama konsol/dosyaya yazılır.
  const dataSource = app.get(DataSource);
  appLogger.attachRepository(dataSource.getRepository(SystemLog));

  const configService = app.get(ConfigService);

  // NestJS'in platform-fastify sarmalayıcısı, getInstance()'ı daha soyut bir
  // FastifyTypeProvider generic'iyle tipliyor; fastify plugin'leri somut
  // FastifyTypeProviderDefault bekliyor. Native instance'a doğru tiple
  // (fastify paketinden) erişmek bu friction'ı çözer — çalışma zamanında
  // ikisi de aynı gerçek Fastify instance'ı.
  const fastifyInstance = app.getHttpAdapter().getInstance() as unknown as FastifyInstance;
  await fastifyInstance.register(fastifyCookie);
  await fastifyInstance.register(fastifyHelmet, {
    // Panel kendi origin'inden script/style yükler; CSP'yi Prompt 6'da
    // gerçek alan adına göre sıkılaştıracağız. Şimdilik güvenli varsayılanlar.
    contentSecurityPolicy: false,
  });
  await fastifyInstance.register(fastifyRateLimit, {
    // Genel/blanket koruma; /auth/login ve /confirm/:token kendi daha sıkı
    // guard'larına sahip (LoginThrottleGuard, ConfirmThrottleGuard).
    max: 300,
    timeWindow: '1 minute',
  });

  app.enableCors({
    origin: configService.get<string>('CORS_ORIGIN'),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = configService.get<number>('BACKEND_PORT', 3000);
  await app.listen(port, '0.0.0.0');

  logger.log(`Backend Fastify sunucusu 0.0.0.0:${port} adresinde çalışıyor`);
}

bootstrap();
