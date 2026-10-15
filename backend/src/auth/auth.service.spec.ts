import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/user-role.enum';

const MAX_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

function buildConfigService(overrides: Record<string, unknown> = {}) {
  const values: Record<string, unknown> = {
    AUTH_MAX_LOGIN_ATTEMPTS: MAX_ATTEMPTS,
    AUTH_LOCKOUT_MINUTES: LOCKOUT_MINUTES,
    ...overrides,
  };
  return { get: jest.fn((key: string, def?: unknown) => values[key] ?? def) } as any;
}

describe('AuthService.login - kilitleme (brute-force koruması)', () => {
  let user: User;
  let repository: { findOneBy: jest.Mock; save: jest.Mock };
  let jwtService: { sign: jest.Mock };
  let configService: ReturnType<typeof buildConfigService>;
  let service: AuthService;

  beforeEach(async () => {
    user = {
      id: 'user-1',
      username: 'admin',
      passwordHash: await bcrypt.hash('dogru-sifre', 10),
      fullName: null,
      email: null,
      role: UserRole.ADMIN,
      isActive: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    repository = {
      findOneBy: jest.fn().mockImplementation(() => Promise.resolve(user)),
      // Testteki "user" nesnesini gercek DB gibi kalici kilmak icin save() ayni referansi geri dondurur.
      save: jest.fn().mockImplementation((u: User) => {
        user = u;
        return Promise.resolve(u);
      }),
    };
    jwtService = { sign: jest.fn().mockReturnValue('fake-jwt-token') };
    configService = buildConfigService();

    service = new AuthService(repository as any, jwtService as any, configService);
  });

  it(`${MAX_ATTEMPTS}. yanlış denemeden sonra hesabı kilitler`, async () => {
    for (let i = 0; i < MAX_ATTEMPTS - 1; i++) {
      await expect(
        service.login({ username: 'admin', password: 'yanlis-sifre' }),
      ).rejects.toThrow(UnauthorizedException);
      expect(user.lockedUntil).toBeNull();
    }

    // Tam MAX_ATTEMPTS'inci yanlış deneme kilidi tetiklemeli.
    await expect(
      service.login({ username: 'admin', password: 'yanlis-sifre' }),
    ).rejects.toThrow(UnauthorizedException);

    expect(user.lockedUntil).not.toBeNull();
    expect(user.lockedUntil!.getTime()).toBeGreaterThan(Date.now());
    expect(user.failedLoginAttempts).toBe(0); // kilitlenince sayaç sıfırlanır
  });

  it('kilitliyken DOĞRU şifreyle bile girişi reddeder (bcrypt hiç çağrılmaz)', async () => {
    user.lockedUntil = new Date(Date.now() + 10 * 60 * 1000);
    const compareSpy = jest.spyOn(bcrypt, 'compare');

    await expect(
      service.login({ username: 'admin', password: 'dogru-sifre' }),
    ).rejects.toThrow(UnauthorizedException);

    expect(compareSpy).not.toHaveBeenCalled();
    compareSpy.mockRestore();
  });

  it('kilit süresi dolduktan sonra doğru şifreyle giriş başarılı olur ve sayaç sıfırlanır', async () => {
    user.failedLoginAttempts = MAX_ATTEMPTS - 1;
    user.lockedUntil = new Date(Date.now() - 1000); // geçmişte kalmış, artık geçersiz kilit

    const result = await service.login({ username: 'admin', password: 'dogru-sifre' });

    expect(result.token).toBe('fake-jwt-token');
    expect(user.failedLoginAttempts).toBe(0);
    expect(user.lockedUntil).toBeNull();
  });

  it('başarılı girişten sonra art arda gelen yanlış denemeler sayacı sıfırdan başlatır', async () => {
    await service.login({ username: 'admin', password: 'dogru-sifre' });
    expect(user.failedLoginAttempts).toBe(0);

    await expect(
      service.login({ username: 'admin', password: 'yanlis-sifre' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(user.failedLoginAttempts).toBe(1);
  });
});
