import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import type { DeviceTokenRequest, LoginRequest, OAuthRequest, RefreshRequest, RegisterRequest } from '@eticaret/shared-types';

export class RegisterDto implements RegisterRequest {
  @IsEmail() email: string;
  @IsString() @MinLength(8) @MaxLength(72) password: string;
  @IsString() @MinLength(1) @MaxLength(100) firstName: string;
  @IsString() @MinLength(1) @MaxLength(100) lastName: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
}

export class LoginDto implements LoginRequest {
  @IsEmail() email: string;
  @IsString() @MinLength(1) password: string;
}

export class RefreshDto implements RefreshRequest {
  @IsString() refreshToken: string;
}

export class OAuthDto implements OAuthRequest {
  @IsString() @MinLength(1) idToken: string;
  @IsOptional() @IsString() @MaxLength(100) firstName?: string;
  @IsOptional() @IsString() @MaxLength(100) lastName?: string;
}

export class DeviceTokenDto implements DeviceTokenRequest {
  @IsString() @MinLength(1) token: string;
  @IsIn(['ios', 'android', 'web']) platform: 'ios' | 'android' | 'web';
}
