import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { Setting } from './entities/setting.entity';

export const DEFAULT_EMPLOYEE_MESSAGE_TEMPLATE =
  '{message_body}\n\n✅ Görevi tamamlayınca yanıt olarak yazın: {short_code} tamam';

export const DEFAULT_MANAGER_NOTIFICATION_TEMPLATE =
  '✔ {employee_name}, "{task_title}" görevini tamamladı. (Kod: {short_code})';

const DEFAULT_KEYS = [
  'manager_notify_phone',
  'manager_notify_email',
  'default_timezone',
  'whatsapp_employee_message_template',
  'whatsapp_manager_notification_template',
  'require_code_for_completion',
  'smtp_host',
  'smtp_port',
  'smtp_secure',
  'smtp_user',
  'smtp_pass',
  'smtp_from',
] as const;

// Panelden görüntülenirken düz metin dönmemesi gereken hassas ayar anahtarları.
export const SECRET_SETTING_KEYS = new Set(['smtp_pass']);
// GET /settings yanıtında gerçek bir değer varken bunun yerine gönderilen işaretçi;
// PUT sırasında bu değer geri gelirse "değişmedi" demektir, üzerine yazma yapılmaz.
// (Sadece ASCII — round-trip'te olası encoding sorunlarından kaçınmak için.)
export const SECRET_UNCHANGED_SENTINEL = '__UNCHANGED__';

@Injectable()
export class SettingsService implements OnModuleInit {
  private readonly logger = new Logger(SettingsService.name);

  constructor(
    @InjectRepository(Setting)
    private readonly settingsRepository: Repository<Setting>,
    private readonly configService: ConfigService,
  ) {}

  // Uygulama ilk açıldığında en az bu 3 ayar için satır olduğundan emin ol.
  async onModuleInit() {
    for (const key of DEFAULT_KEYS) {
      const existing = await this.settingsRepository.findOneBy({ key });
      if (!existing) {
        const setting = this.settingsRepository.create({
          key,
          value: this.getDefaultValue(key),
        });
        await this.settingsRepository.save(setting);
        this.logger.log(`Varsayılan ayar oluşturuldu: "${key}"`);
      }
    }
  }

  private getDefaultValue(key: (typeof DEFAULT_KEYS)[number]): unknown {
    switch (key) {
      case 'manager_notify_phone':
        return this.configService.get<string>(
          'ERKAN_BEY_NOTIFICATION_PHONE',
          '',
        );
      case 'manager_notify_email':
        return this.configService.get<string>(
          'ERKAN_BEY_NOTIFICATION_EMAIL',
          '',
        );
      case 'default_timezone':
        return 'Europe/Istanbul';
      case 'whatsapp_employee_message_template':
        return DEFAULT_EMPLOYEE_MESSAGE_TEMPLATE;
      case 'whatsapp_manager_notification_template':
        return DEFAULT_MANAGER_NOTIFICATION_TEMPLATE;
      case 'require_code_for_completion':
        return false;
      // SMTP: mevcut .env değerleriyle sorunsuz geçiş için varsayılan olarak
      // env'den okunur; panelden değiştirilince DB'deki değer üstün gelir.
      case 'smtp_host':
        return this.configService.get<string>('SMTP_HOST', '');
      case 'smtp_port':
        return Number(this.configService.get<string>('SMTP_PORT', '587')) || 587;
      case 'smtp_secure':
        return this.configService.get<string>('SMTP_SECURE', 'false') === 'true';
      case 'smtp_user':
        return this.configService.get<string>('SMTP_USER', '');
      case 'smtp_pass':
        return this.configService.get<string>('SMTP_PASS', '');
      case 'smtp_from':
        return this.configService.get<string>(
          'SMTP_FROM',
          'Yağmur Görev Sistemi <no-reply@localhost>',
        );
      default:
        return null;
    }
  }

  /** Ham liste — hassas alanlar dahil gerçek değerlerle (sadece backend içi kullanım için). */
  async findAll(): Promise<Setting[]> {
    return this.settingsRepository.find({ order: { key: 'ASC' } });
  }

  /** Panel için: hassas alanlar (ör. smtp_pass) gerçek değeri değil, dolu/boş işaretçisi döner. */
  async findAllRedacted(): Promise<Setting[]> {
    const settings = await this.findAll();
    return settings.map((setting) => {
      if (!SECRET_SETTING_KEYS.has(setting.key)) return setting;
      const hasValue = typeof setting.value === 'string' && setting.value.length > 0;
      return { ...setting, value: hasValue ? SECRET_UNCHANGED_SENTINEL : '' };
    });
  }

  async upsert(key: string, value: unknown): Promise<Setting> {
    // Panel, hassas bir alanı hiç değiştirmeden geri gönderirse (maskelenmiş
    // işaretçiyle), mevcut gerçek değerin üzerine yazmadan aynen koru.
    if (SECRET_SETTING_KEYS.has(key) && value === SECRET_UNCHANGED_SENTINEL) {
      const existing = await this.settingsRepository.findOneBy({ key });
      if (existing) return existing;
      value = '';
    }

    let setting = await this.settingsRepository.findOneBy({ key });

    if (!setting) {
      setting = this.settingsRepository.create({ key, value });
    } else {
      setting.value = value;
    }

    return this.settingsRepository.save(setting);
  }

  /** Tek bir ayarın değerini döndürür; kayıt yoksa null. */
  async getValue<T = unknown>(key: string): Promise<T | null> {
    const setting = await this.settingsRepository.findOneBy({ key });
    return (setting?.value as T) ?? null;
  }

  async getBoolean(key: string, defaultValue: boolean): Promise<boolean> {
    const value = await this.getValue<boolean>(key);
    return typeof value === 'boolean' ? value : defaultValue;
  }

  async getTemplateOrDefault(key: string, fallback: string): Promise<string> {
    const value = await this.getValue<string>(key);
    return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
  }
}
