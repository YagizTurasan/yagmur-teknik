import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { FastifyRequest } from 'fastify';
import { IS_PUBLIC_KEY } from './public.decorator';
import { AuthenticatedUser } from './authenticated-user.interface';

/**
 * Tüm uçları varsayılan olarak korur (APP_GUARD ile global). @Public()
 * işaretli route'lar bu kontrolden muaf tutulur (bkz. public.decorator.ts).
 * JWT, httpOnly cookie'den okunur — Authorization header kullanılmaz.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const cookieName = this.configService.get<string>('AUTH_COOKIE_NAME', 'yagmur_session');
    const token = request.cookies?.[cookieName];

    if (!token) {
      throw new UnauthorizedException('Oturum bulunamadı, lütfen giriş yapın.');
    }

    try {
      const payload = this.jwtService.verify<AuthenticatedUser>(token);
      (request as FastifyRequest & { user: AuthenticatedUser }).user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Oturum geçersiz veya süresi dolmuş, lütfen tekrar giriş yapın.');
    }
  }
}
