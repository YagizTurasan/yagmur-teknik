import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { NotificationType } from '../enums/notification-type.enum';

// Panelin (Prompt 5) çan/liste ile göstereceği in-app bildirim akışı.
@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: NotificationType })
  type: NotificationType;

  @Column()
  title: string;

  @Column({ type: 'text' })
  body: string;

  @Column({ name: 'related_task_id', type: 'uuid', nullable: true })
  relatedTaskId: string | null;

  @Column({ name: 'related_assignment_id', type: 'uuid', nullable: true })
  relatedAssignmentId: string | null;

  @Index()
  @Column({ name: 'is_read', default: false })
  isRead: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
