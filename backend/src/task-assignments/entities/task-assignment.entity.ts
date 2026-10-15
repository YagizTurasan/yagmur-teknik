import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TaskRun } from '../../task-runs/entities/task-run.entity';
import { Task } from '../../tasks/entities/task.entity';
import { Employee } from '../../employees/entities/employee.entity';
import { AssignmentStatus } from '../enums/assignment-status.enum';

// Bir run içinde her alıcıya bir kayıt. Onay eşleştirmesi ve durum takibi burada.
@Entity('task_assignments')
export class TaskAssignment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'task_run_id' })
  taskRunId: string;

  @ManyToOne(() => TaskRun, (taskRun) => taskRun.assignments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'task_run_id' })
  taskRun: TaskRun;

  // Kolay sorgu için denormalize edilmiş task_id
  @Column({ name: 'task_id' })
  taskId: string;

  @ManyToOne(() => Task)
  @JoinColumn({ name: 'task_id' })
  task: Task;

  @Index()
  @Column({ name: 'employee_id' })
  employeeId: string;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: 'employee_id' })
  employee: Employee;

  // Çalışanın cevabıyla eşleşecek anahtar, ör. "G-142"
  @Column({ name: 'short_code', unique: true })
  shortCode: string;

  @Index()
  @Column({
    type: 'enum',
    enum: AssignmentStatus,
    default: AssignmentStatus.PENDING,
  })
  status: AssignmentStatus;

  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt: Date | null;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @Column({ name: 'confirmation_text', type: 'text', nullable: true })
  confirmationText: string | null;

  @Column({ name: 'failure_reason', type: 'text', nullable: true })
  failureReason: string | null;

  // Bir dispatch süreci bu satırı işlemeye başladığında set edilir, bitince temizlenir.
  // TaskEngineService'in ilk gönderimi ile WhatsappRetryService'in periyodik yeniden
  // denemesi aynı anda aynı "pending" kaydı işlemeye çalışıp mükerrer gönderim
  // yapmasın diye atomik "kilit" olarak kullanılır (bkz. MultiChannelDispatcher).
  @Column({ name: 'dispatching_at', type: 'timestamptz', nullable: true })
  dispatchingAt: Date | null;

  // Evolution API'nin döndürdüğü WhatsApp mesaj id'si (opsiyonel teslimat durumu eşleştirmesi için).
  @Column({ name: 'whatsapp_message_id', type: 'varchar', nullable: true })
  whatsappMessageId: string | null;

  // E-mail'deki "Görevi Tamamladım" linkinin tek işe yarayan, tahmin edilemez anahtarı.
  @Column({ name: 'confirmation_token', type: 'varchar', unique: true, nullable: true })
  confirmationToken: string | null;

  @Index()
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
