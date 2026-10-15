import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import { HealthController } from './health/health.controller';
import { HealthService } from './health/health.service';
import { ShortCodeModule } from './common/short-code/short-code.module';
import { UsersModule } from './users/users.module';
import { EmployeesModule } from './employees/employees.module';
import { TasksModule } from './tasks/tasks.module';
import { SchedulesModule } from './schedules/schedules.module';
import { TaskRunsModule } from './task-runs/task-runs.module';
import { TaskAssignmentsModule } from './task-assignments/task-assignments.module';
import { SettingsModule } from './settings/settings.module';
import { SeedModule } from './seed/seed.module';
import { NotificationsModule } from './notifications/notifications.module';
import { TaskEngineModule } from './task-engine/task-engine.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { WhatsappRetryModule } from './whatsapp-retry/whatsapp-retry.module';
import { EmailModule } from './email/email.module';
import { NotificationFeedModule } from './notification-feed/notification-feed.module';
import { AlertsModule } from './alerts/alerts.module';
import { WhatsappAlertModule } from './whatsapp-alert/whatsapp-alert.module';
import { EmailConfirmationModule } from './email-confirmation/email-confirmation.module';
import { AuthModule } from './auth/auth.module';
import { SystemLogsModule } from './system-logs/system-logs.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres' as const,
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USER'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_NAME'),
        autoLoadEntities: true,
        synchronize: false,
        migrationsRun: true,
        migrations: [__dirname + '/migrations/*{.ts,.js}'],
      }),
    }),
    ScheduleModule.forRoot(),
    AuthModule,
    ShortCodeModule,
    EmailModule,
    NotificationFeedModule,
    AlertsModule,
    WhatsappModule,
    NotificationsModule,
    UsersModule,
    EmployeesModule,
    TaskEngineModule,
    TasksModule,
    SchedulesModule,
    TaskRunsModule,
    TaskAssignmentsModule,
    SchedulerModule,
    WebhooksModule,
    WhatsappRetryModule,
    WhatsappAlertModule,
    EmailConfirmationModule,
    DashboardModule,
    SettingsModule,
    SeedModule,
    SystemLogsModule,
  ],
  controllers: [HealthController],
  providers: [HealthService],
})
export class AppModule implements OnModuleInit {
  private readonly logger = new Logger(AppModule.name);

  constructor(private readonly dataSource: DataSource) {}

  onModuleInit() {
    if (this.dataSource.isInitialized) {
      this.logger.log('PostgreSQL bağlantısı başarıyla kuruldu.');
    }
  }
}
