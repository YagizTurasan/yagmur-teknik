import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { WhatsappConnectionState } from '../enums/whatsapp-connection-state.enum';

// Tek satırlık durum kaydı (single-tenant, tek Evolution instance'ı).
// Panel ve izleme buradan okur; gerçek zamanlı webhook + dakikalık sağlık
// kontrolü tarafından güncellenir.
@Entity('whatsapp_status')
export class WhatsappStatus {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'instance_name', unique: true })
  instanceName: string;

  @Column({
    type: 'enum',
    enum: WhatsappConnectionState,
    default: WhatsappConnectionState.DISCONNECTED,
  })
  state: WhatsappConnectionState;

  @Column({ name: 'connected_number', type: 'varchar', nullable: true })
  connectedNumber: string | null;

  @Column({ name: 'last_checked_at', type: 'timestamptz', nullable: true })
  lastCheckedAt: Date | null;

  @Column({ name: 'last_connected_at', type: 'timestamptz', nullable: true })
  lastConnectedAt: Date | null;

  @Column({ name: 'last_disconnected_at', type: 'timestamptz', nullable: true })
  lastDisconnectedAt: Date | null;

  @Column({ name: 'reconnect_attempts', default: 0 })
  reconnectAttempts: number;

  @Column({ name: 'last_error', type: 'text', nullable: true })
  lastError: string | null;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
