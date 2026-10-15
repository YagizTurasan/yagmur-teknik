import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Task } from '../../tasks/entities/task.entity';

// Sadece trigger_type = scheduled olan görevlerde kullanılır (task ile 1:1).
@Entity('schedules')
export class Schedule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'task_id', unique: true })
  taskId: string;

  @OneToOne(() => Task, (task) => task.schedule, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'task_id' })
  task: Task;

  // Motorun kullanacağı asıl değer, ör. "0 9 15 * *"
  @Column({ name: 'cron_expression' })
  cronExpression: string;

  // Basit arayüzü geri kurmak için, ör. {"mode":"monthly","day":15,"hour":9}
  // Gelişmiş modda (sadece cron girildiyse) null olabilir.
  @Column({ name: 'simple_config', type: 'jsonb', nullable: true })
  simpleConfig: Record<string, unknown> | null;

  @Column({ default: 'Europe/Istanbul' })
  timezone: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'next_run_at', type: 'timestamptz', nullable: true })
  nextRunAt: Date | null;

  @Column({ name: 'last_run_at', type: 'timestamptz', nullable: true })
  lastRunAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
