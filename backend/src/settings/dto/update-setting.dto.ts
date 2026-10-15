import { IsDefined } from 'class-validator';

export class UpdateSettingDto {
  // jsonb kolonuna karşılık gelir: string, sayı, boolean, obje ya da null olabilir.
  @IsDefined()
  value: unknown;
}
