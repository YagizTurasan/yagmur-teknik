import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { NotificationChannel } from '../enums/notification-channel.enum';

export class QuickSendDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @IsString()
  @IsNotEmpty()
  message_body: string;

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
}
