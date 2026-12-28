import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'يرجى إدخال بريد إلكتروني صحيح.' })
  email: string;

  @IsString({ message: 'يرجى إدخال كلمة المرور.' })
  @MinLength(6, { message: 'كلمة المرور يجب أن لا تقل عن 6 أحرف.' })
  password: string;
}
