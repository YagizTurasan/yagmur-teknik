import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

// Erkan Bey'in bildirim hedefi, varsayılan timezone gibi global ayarlar.
// Sırlar (SMTP şifresi vb.) .env'de kalır; bu tablo iş-seviyesi ayarlar içindir.
@Entity('settings')
export class Setting {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  key: string;

  @Column({ type: 'jsonb', nullable: true })
  value: unknown;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
