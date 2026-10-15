import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Schedule } from '../../schedules/entities/schedule.entity';
import { TaskTriggerType } from '../enums/task-trigger-type.enum';
import { NotificationChannel } from '../enums/notification-channel.enum';
import { TaskRecipient } from './task-recipient.entity';

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ name: 'message_body', type: 'text' })
  messageBody: string;

  @Column({ name: 'trigger_type', type: 'enum', enum: TaskTriggerType })
  triggerType: TaskTriggerType;

  // Çalışana hangi kanallardan gidileceği, ör. ["whatsapp","email"]
  @Column({
    name: 'employee_channels',
    type: 'jsonb',
    default: () => `'["whatsapp"]'`,
  })
  employeeChannels: NotificationChannel[];

  // Tamamlanınca Erkan Bey'e hangi kanallardan haber gideceği, ör. ["panel","email"]
  @Column({
    name: 'manager_channels',
    type: 'jsonb',
    default: () => `'["panel"]'`,
  })
  managerChannels: NotificationChannel[];

  @Column({ name: 'created_by_user_id', type: 'uuid', nullable: true })
  createdByUserId: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by_user_id' })
  createdByUser: User | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  // quick-send akışından oluşturulan, kaydedilmeden anında gönderilen görevleri işaretler.
  @Column({ name: 'is_adhoc', default: false })
  isAdhoc: boolean;

  // Bir gönderim bu kadar dakika "Bekliyor" durumunda kalırsa panelde "Geciken"
  // sayılır (bkz. DashboardService.summary). Göreve özel, panelden ayarlanabilir.
  @Column({ name: 'overdue_after_minutes', type: 'int', default: 120 })
  overdueAfterMinutes: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => TaskRecipient, (recipient) => recipient.task)
  recipients: TaskRecipient[];

  @OneToOne(() => Schedule, (schedule) => schedule.task)
  schedule: Schedule;
}
