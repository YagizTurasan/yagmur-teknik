import { IsArray, IsOptional, IsUUID } from 'class-validator';

export class TriggerTaskDto {
  // Verilirse bu çalışanlara gönderilir; verilmezse görevin kayıtlı alıcılarına.
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  override_employee_ids?: string[];
}
