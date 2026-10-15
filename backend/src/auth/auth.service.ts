import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AuthenticatedUser } from './authenticated-user.interface';

const BCRYPT_SALT_ROUNDS = 10;

export interface SafeUser {
  id: string;
  username: string;
  fullName: string | null;
  email: string | null;
  role: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginDto): Promise<{ token: string; user: SafeUser }> {
    const user = await this.usersRepository.findOneBy({ username: dto.username });

    // Kullanıcı yoksa da var gibi genel bir hata döndür (kullanıcı adı sızdırmasın).
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Kullanıcı adı veya şifre hatalı.');
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      const remainingMinutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      throw new UnauthorizedException(
        `Çok fazla başarısız deneme nedeniyle hesap geçici olarak kilitlendi. ${remainingMinutes} dakika sonra tekrar deneyin.`,
      );
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);

    if (!passwordMatches) {
      await this.registerFailedAttempt(user);
      throw new UnauthorizedException('Kullanıcı adı veya şifre hatalı.');
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    await this.usersRepository.save(user);

    const token = this.issueToken(user);
    return { token, user: this.toSafeUser(user) };
  }

  async getMe(userId: string): Promise<SafeUser> {
    const user = await this.usersRepository.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }
    return this.toSafeUser(user);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.usersRepository.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('Kullanıcı bulunamadı.');
    }

    const currentMatches = await bcrypt.compare(dto.current_password, user.passwordHash);
    if (!currentMatches) {
      throw new BadRequestException('Mevcut şifre hatalı.');
    }

    user.passwordHash = await bcrypt.hash(dto.new_password, BCRYPT_SALT_ROUNDS);
    await this.usersRepository.save(user);
    this.logger.log(`Kullanıcı "${user.username}" şifresini değiştirdi.`);
  }

  getCookieName(): string {
    return this.configService.get<string>('AUTH_COOKIE_NAME', 'yagmur_session');
  }

  isCookieSecure(): boolean {
    return this.configService.get<string>('COOKIE_SECURE', 'false') === 'true';
  }

  private async registerFailedAttempt(user: User): Promise<void> {
    const maxAttempts = this.configService.get<number>('AUTH_MAX_LOGIN_ATTEMPTS', 5);
    const lockoutMinutes = this.configService.get<number>('AUTH_LOCKOUT_MINUTES', 15);

    user.failedLoginAttempts += 1;

    if (user.failedLoginAttempts >= maxAttempts) {
      user.lockedUntil = new Date(Date.now() + lockoutMinutes * 60000);
      user.failedLoginAttempts = 0;
      this.logger.warn(
        `Kullanıcı "${user.username}" ${maxAttempts} başarısız denemeden sonra ${lockoutMinutes} dakika kilitlendi.`,
      );
    }

    await this.usersRepository.save(user);
  }

  private issueToken(user: User): string {
    const payload: AuthenticatedUser = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };
    return this.jwtService.sign(payload);
  }

  private toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    };
  }
}
