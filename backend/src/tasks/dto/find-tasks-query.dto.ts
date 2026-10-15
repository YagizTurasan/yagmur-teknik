import { Transform } from 'class-transformer';
import { IsEnum, IsOptional } from 'class-validator';
import { TaskTriggerType } from '../enums/task-trigger-type.enum';

export class FindTasksQueryDto {
  @IsOptional()
  @IsEnum(TaskTriggerType)
  trigger_type?: TaskTriggerType;

  @IsOptional()
  @Transform(({ value }) => value === 'true')
  is_active?: boolean;
}
