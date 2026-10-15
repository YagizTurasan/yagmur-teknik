import { IsEnum, IsInt, Max, Min, ValidateIf } from 'class-validator';
import { ScheduleMode } from '../enums/schedule-mode.enum';

export class SimpleScheduleConfigDto {
  @IsEnum(ScheduleMode)
  mode: ScheduleMode;

  @IsInt()
  @Min(0)
  @Max(23)
  hour: number;

  @ValidateIf((o) => o.minute !== undefined)
  @IsInt()
  @Min(0)
  @Max(59)
  minute?: number;

  // weekly modda zorunlu: 0=Pazar ... 6=Cumartesi
  @ValidateIf((o) => o.mode === ScheduleMode.WEEKLY)
  @IsInt()
  @Min(0)
  @Max(6)
  weekday?: number;

  // monthly modda zorunlu: kısa aylarda atlanmaması için 28 ile sınırlı
  @ValidateIf((o) => o.mode === ScheduleMode.MONTHLY)
  @IsInt()
  @Min(1)
  @Max(28)
  day?: number;
}
