import { Controller, Get, Query } from '@nestjs/common';
import { SystemLogsService } from './system-logs.service';
import { FindSystemLogsQueryDto } from './dto/find-system-logs-query.dto';

@Controller('system-logs')
export class SystemLogsController {
  constructor(private readonly systemLogsService: SystemLogsService) {}

  @Get()
  findAll(@Query() query: FindSystemLogsQueryDto) {
    return this.systemLogsService.findAll(query);
  }

  @Get('contexts')
  findContexts() {
    return this.systemLogsService.findDistinctContexts();
  }
}
