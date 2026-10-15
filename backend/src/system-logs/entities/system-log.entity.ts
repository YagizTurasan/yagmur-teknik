import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type SystemLogLevel = 'error' | 'warn' | 'info' | 'debug' | 'verbose';

// Uygulamanın her yerinde zaten kullanılan NestJS Logger (new Logger(X.name))
// çağrılarının otomatik olarak düştüğü kalıcı, sorgulanabilir kayıt defteri.
// Bkz. backend/src/logging/app-logger.ts — bu tabloya tek yazan odur.
@Entity('system_logs')
export class SystemLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'varchar', length: 10 })
  level: SystemLogLevel;

  // Log'u üreten servis/sınıf adı, ör. "WhatsAppSender", "TaskEngineService".
  @Index()
  @Column({ type: 'varchar', length: 150 })
  context: string;

  @Column({ type: 'text' })
  message: string;

  // Hata stack trace'i gibi ek, yapılandırılmış bilgi (opsiyonel).
  @Column({ type: 'jsonb', nullable: true })
  meta: Record<string, unknown> | null;

  @Index()
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
