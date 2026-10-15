import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/user-role.enum';

const BCRYPT_SALT_ROUNDS = 10;

// Uygulama ilk açıldığında users tablosu boşsa .env'den bir başlangıç admin
// kullanıcısı oluşturur. Login endpoint'i Prompt 5'te eklenecek.
@Injectable()
export class AdminSeedService implements OnModuleInit {
  private readonly logger = new Logger(AdminSeedService.name);

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    const existingUserCount = await this.usersRepository.count();
    if (existingUserCount > 0) {
      return;
    }

    const adminUsername = this.configService.get<string>('ADMIN_USERNAME');
    const adminPassword = this.configService.get<string>('ADMIN_PASSWORD');

    if (!adminUsername || !adminPassword) {
      this.logger.warn(
        'ADMIN_USERNAME / ADMIN_PASSWORD .env içinde tanımlı değil; başlangıç admin kullanıcısı oluşturulamadı.',
      );
      return;
    }

    const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_SALT_ROUNDS);

    const admin = this.usersRepository.create({
      username: adminUsername,
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true,
    });

    await this.usersRepository.save(admin);
    this.logger.log(
      `Başlangıç admin kullanıcısı oluşturuldu: "${adminUsername}"`,
    );
  }
}
