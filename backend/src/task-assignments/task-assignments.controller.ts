import { Body, Controller, Get, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { TaskAssignmentsService } from './task-assignments.service';
import { FindAssignmentsQueryDto } from './dto/find-assignments-query.dto';
import { CompleteAssignmentDto } from './dto/complete-assignment.dto';

const OUTCOME_MESSAGES: Record<string, string> = {
  completed: 'Görev tamamlandı olarak işaretlendi.',
  already_completed: 'Bu görev zaten tamamlanmış olarak işaretliydi.',
  cancelled: 'Bu görev iptal edilmiş, tamamlanamaz.',
};

@Controller('assignments')
export class TaskAssignmentsController {
  constructor(private readonly assignmentsService: TaskAssignmentsService) {}

  @Get()
  findAll(@Query() query: FindAssignmentsQueryDto) {
    return this.assignmentsService.findAll(query);
  }

  @Get(':shortCode')
  findOne(@Param('shortCode') shortCode: string) {
    return this.assignmentsService.findByShortCode(shortCode);
  }

  @Post(':shortCode/complete')
  async complete(
    @Param('shortCode') shortCode: string,
    @Body() dto: CompleteAssignmentDto,
  ) {
    const result = await this.assignmentsService.completeAssignment(
      shortCode,
      dto.confirmation_text,
    );

    if (result.outcome === 'not_found') {
      throw new NotFoundException(`"${shortCode}" koduna sahip bir gönderim bulunamadı.`);
    }

    return {
      outcome: result.outcome,
      message: OUTCOME_MESSAGES[result.outcome],
      assignment: result.assignment,
    };
  }
}
