import { IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  current_password: string;

  // En az 8 karakter, en az bir harf ve bir rakam.
  @IsString()
  @MinLength(8, { message: 'Yeni şifre en az 8 karakter olmalı.' })
  @Matches(/(?=.*[A-Za-z])(?=.*\d)/, {
    message: 'Yeni şifre en az bir harf ve bir rakam içermeli.',
  })
  new_password: string;
}
