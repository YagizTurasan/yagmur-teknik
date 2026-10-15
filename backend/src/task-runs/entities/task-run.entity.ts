import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Task } from '../../tasks/entities/task.entity';
import { User } from '../../users/entities/user.entity';
import { TaskAssignment } from '../../task-assignments/entities/task-assignment.entity';
import { TriggerSource } from '../enums/trigger-source.enum';

// Görev her tetiklendiğinde (manuel ya da cron) bir kayıt; gönderimleri gruplar.
@Entity('task_runs')
export class TaskRun {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'task_id' })
  taskId: string;

  @ManyToOne(() => Task)
  @JoinColumn({ name: 'task_id' })
  task: Task;

  @Column({ name: 'trigger_source', type: 'enum', enum: TriggerSource })
  triggerSource: TriggerSource;

  @Column({ name: 'triggered_by_user_id', type: 'uuid', nullable: true })
  triggeredByUserId: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'triggered_by_user_id' })
  triggeredByUser: User | null;

  @Column({
    name: 'triggered_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  triggeredAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => TaskAssignment, (assignment) => assignment.taskRun)
  assignments: TaskAssignment[];
}
