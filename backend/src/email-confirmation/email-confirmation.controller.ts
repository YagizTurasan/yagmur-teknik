import { Controller, Get, Header, Param, UseGuards } from '@nestjs/common';
import { TaskAssignmentsService } from '../task-assignments/task-assignments.service';
import { renderConfirmationPage } from './confirmation-page.template';
import { Public } from '../auth/public.decorator';
import { ConfirmThrottleGuard } from './confirm-throttle.guard';

/**
 * Login GEREKTİRMEYEN public uç: e-mail'deki "Görevi Tamamladım" linki
 * buraya gelir. Yetki kanıtı token'ın kendisidir (uzun/rastgele, tahmin
 * edilemez — bkz. TaskEngineService'te confirmationToken üretimi).
 */
@Controller()
export class EmailConfirmationController {
  constructor(private readonly assignmentsService: TaskAssignmentsService) {}

  @Public()
  @UseGuards(ConfirmThrottleGuard)
  @Get('confirm/:token')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async confirm(@Param('token') token: string): Promise<string> {
    const result = await this.assignmentsService.completeByConfirmationToken(token);
    return renderConfirmationPage(result.outcome);
  }
}
