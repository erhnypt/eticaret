import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import type { AuthResult } from '@eticaret/shared-types';
import { CurrentUser, JwtUser, Public } from '../common/decorators';
import { AuthService } from './auth.service';
import { DeviceTokenDto, LoginDto, OAuthDto, RefreshDto, RegisterDto } from './dto/auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public() @Post('register')
  register(@Body() dto: RegisterDto): Promise<AuthResult> {
    return this.auth.register(dto);
  }

  @Public() @Post('login') @HttpCode(200)
  login(@Body() dto: LoginDto): Promise<AuthResult> {
    return this.auth.login(dto);
  }

  @Public() @Post('refresh') @HttpCode(200)
  refresh(@Body() dto: RefreshDto): Promise<AuthResult> {
    return this.auth.refresh(dto.refreshToken);
  }

  @Public() @Post('oauth/apple') @HttpCode(200)
  apple(@Body() dto: OAuthDto): Promise<AuthResult> {
    return this.auth.loginWithApple(dto);
  }

  @Public() @Post('oauth/google') @HttpCode(200)
  google(@Body() dto: OAuthDto): Promise<AuthResult> {
    return this.auth.loginWithGoogle(dto);
  }

  @Post('device-token') @HttpCode(200)
  async deviceToken(@CurrentUser() user: JwtUser, @Body() dto: DeviceTokenDto): Promise<void> {
    await this.auth.saveDeviceToken(user.id, dto);
  }
}
