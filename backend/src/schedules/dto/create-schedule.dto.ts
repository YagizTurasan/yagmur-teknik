import { Type } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { SimpleScheduleConfigDto } from './simple-schedule-config.dto';

export class CreateScheduleDto {
  // Gelişmiş mod: doğrudan cron ifadesi. simple_config ile birlikte VERİLEMEZ.
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  cron_expression?: string;

  // Basit mod: arka planda cron'a çevrilir.
  @IsOptional()
  @ValidateNested()
  @Type(() => SimpleScheduleConfigDto)
  simple_config?: SimpleScheduleConfigDto;

  @IsOptional()
  @IsString()
  timezone?: string;
}
