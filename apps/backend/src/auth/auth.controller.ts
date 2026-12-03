import { BadRequestException, Body, Controller, Delete, Headers, HttpCode, Post } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { CartService } from '../cart/cart.service';
import type { AuthResult } from '@eticaret/shared-types';
import { CurrentUser, JwtUser, Public } from '../common/decorators';
import { AuthService } from './auth.service';
import { DeviceTokenDto, LoginDto, OAuthDto, RefreshDto, RegisterDto } from './dto/auth.dto';

/** Brute-force koruması: bu controller'da yalnızca sıkı "auth" limiti geçerli. */
@SkipThrottle({ default: true })
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly cart: CartService) {}

  /** Login/register/oauth sırasında X-Guest-Session-Id geldiyse misafir sepeti üyeye birleştirilir. */
  private async withMerge(result: AuthResult, guest?: string): Promise<AuthResult> {
    if (guest && /^[0-9a-f-]{36}$/i.test(guest)) await this.cart.merge(guest, result.user.id);
    return result;
  }

  @Public() @Post('register')
  async register(@Body() dto: RegisterDto, @Headers('x-guest-session-id') guest?: string): Promise<AuthResult> {
    return this.withMerge(await this.auth.register(dto), guest);
  }

  @Public() @Post('login') @HttpCode(200)
  async login(@Body() dto: LoginDto, @Headers('x-guest-session-id') guest?: string): Promise<AuthResult> {
    return this.withMerge(await this.auth.login(dto), guest);
  }

  @Public() @Post('refresh') @HttpCode(200)
  refresh(@Body() dto: RefreshDto): Promise<AuthResult> {
    return this.auth.refresh(dto.refreshToken);
  }

  @Public() @Post('oauth/apple') @HttpCode(200)
  async apple(@Body() dto: OAuthDto, @Headers('x-guest-session-id') guest?: string): Promise<AuthResult> {
    return this.withMerge(await this.auth.loginWithApple(dto), guest);
  }

  @Public() @Post('oauth/google') @HttpCode(200)
  async google(@Body() dto: OAuthDto, @Headers('x-guest-session-id') guest?: string): Promise<AuthResult> {
    return this.withMerge(await this.auth.loginWithGoogle(dto), guest);
  }

  @Post('device-token') @HttpCode(200)
  async deviceToken(@CurrentUser() user: JwtUser, @Body() dto: DeviceTokenDto): Promise<void> {
    await this.auth.saveDeviceToken(user.id, dto);
  }

  /** App Store 5.1.1(v): hesap oluşturan uygulamalar uygulama içinden hesap silmeyi sunmalıdır. */
  @Delete('account') @HttpCode(200)
  async deleteAccount(@CurrentUser() user: JwtUser): Promise<void> {
    await this.auth.deleteAccount(user.id);
  }

  @Post('merge-cart') @HttpCode(200)
  async mergeCart(@CurrentUser() user: JwtUser, @Headers('x-guest-session-id') guest?: string): Promise<void> {
    if (!guest || !/^[0-9a-f-]{36}$/i.test(guest)) throw new BadRequestException('Geçerli bir X-Guest-Session-Id gerekli.');
    await this.cart.merge(guest, user.id);
  }
}
