import { IsNotEmpty, IsString } from 'class-validator';

export class CompleteAssignmentDto {
  @IsString()
  @IsNotEmpty()
  confirmation_text: string;
}
