import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { TaskEngineService } from '../task-engine/task-engine.service';
import { TriggerSource } from '../task-runs/enums/trigger-source.enum';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TriggerTaskDto } from './dto/trigger-task.dto';
import { QuickSendDto } from './dto/quick-send.dto';
import { FindTasksQueryDto } from './dto/find-tasks-query.dto';

@Controller('tasks')
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly taskEngineService: TaskEngineService,
  ) {}

  @Post()
  create(@Body() dto: CreateTaskDto) {
    return this.tasksService.create(dto);
  }

  @Get()
  findAll(@Query() query: FindTasksQueryDto) {
    return this.tasksService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasksService.findOne(id);
  }

  @Get(':id/runs')
  getRuns(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasksService.getRuns(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTaskDto) {
    return this.tasksService.update(id, dto);
  }

  @Delete(':id')
  softDelete(@Param('id', ParseUUIDPipe) id: string) {
    return this.tasksService.softDelete(id);
  }

  @Post(':id/trigger')
  async trigger(@Param('id', ParseUUIDPipe) id: string, @Body() dto: TriggerTaskDto) {
    const task = await this.tasksService.findOneForTrigger(id);
    if (!task.isActive) {
      throw new BadRequestException('Pasif bir görev tetiklenemez.');
    }

    const run = await this.taskEngineService.triggerTask({
      task,
      triggerSource: TriggerSource.MANUAL,
      // Auth Prompt 5'te eklenecek; şimdilik tetikleyen kullanıcı null.
      triggeredByUserId: null,
      employeeIds: dto.override_employee_ids,
    });

    return this.taskEngineService.getRunWithAssignments(run.id);
  }

  @Post('quick-send')
  async quickSend(@Body() dto: QuickSendDto) {
    const task = await this.tasksService.createAdhocTask(dto);

    const run = await this.taskEngineService.triggerTask({
      task,
      triggerSource: TriggerSource.MANUAL,
      triggeredByUserId: null,
      employeeIds: dto.recipient_employee_ids,
    });

    return this.taskEngineService.getRunWithAssignments(run.id);
  }
}
