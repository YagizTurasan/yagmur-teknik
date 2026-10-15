import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { TaskTriggerType } from '../enums/task-trigger-type.enum';
import { NotificationChannel } from '../enums/notification-channel.enum';
import { CreateScheduleDto } from '../../schedules/dto/create-schedule.dto';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @IsString()
  @IsNotEmpty()
  message_body: string;

  @IsEnum(TaskTriggerType)
  trigger_type: TaskTriggerType;

  // Çalışanlarda "panel" anlamlı değil, sadece whatsapp/email geçerli.
  @IsArray()
  @ArrayMinSize(1)
  @IsIn([NotificationChannel.WHATSAPP, NotificationChannel.EMAIL], { each: true })
  employee_channels: NotificationChannel[];

  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(NotificationChannel, { each: true })
  manager_channels: NotificationChannel[];

  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  recipient_employee_ids: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateScheduleDto)
  schedule?: CreateScheduleDto;

  // Bir gönderim kaç dakika "Bekliyor" kalırsa panelde "Geciken" sayılsın.
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(43200) // 30 gün
  overdue_after_minutes?: number;
}
