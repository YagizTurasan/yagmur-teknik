import { Body, Controller, Get, Post, Res, UseGuards } from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { Public } from './public.decorator';
import { LoginThrottleGuard } from './login-throttle.guard';
import { CurrentUser } from './current-user.decorator';
import { AuthenticatedUser } from './authenticated-user.interface';

const COOKIE_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 saat (JWT_EXPIRES_IN ile uyumlu varsayılan)

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @UseGuards(LoginThrottleGuard)
  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) reply: FastifyReply) {
    const { token, user } = await this.authService.login(dto);

    reply.setCookie(this.authService.getCookieName(), token, {
      httpOnly: true,
      secure: this.authService.isCookieSecure(),
      sameSite: 'lax',
      path: '/',
      maxAge: COOKIE_MAX_AGE_MS / 1000,
    });

    return { user };
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) reply: FastifyReply) {
    reply.clearCookie(this.authService.getCookieName(), { path: '/' });
    return { success: true };
  }

  @Get('me')
  async me(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.authService.getMe(currentUser.sub);
  }

  @Post('change-password')
  async changePassword(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ) {
    await this.authService.changePassword(currentUser.sub, dto);
    return { success: true };
  }
}
