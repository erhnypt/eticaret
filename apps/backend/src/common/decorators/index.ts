import { BadRequestException, createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Role } from '@eticaret/shared-types';

export const IS_PUBLIC = 'isPublic';
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC, true);

export const ROLES = 'roles';
export const Roles = (...roles: Role[]): MethodDecorator & ClassDecorator => SetMetadata(ROLES, roles);

export interface JwtUser {
  id: string;
  role: Role;
}

export const CurrentUser = createParamDecorator((_d: unknown, ctx: ExecutionContext): JwtUser => {
  return ctx.switchToHttp().getRequest<{ user: JwtUser }>().user;
});

/** Sepet sahibi: girişli kullanıcı → cart:{userId}, aksi halde X-Guest-Session-Id (uuid) → cart:{guestId}. */
export const CartOwner = createParamDecorator((_d: unknown, ctx: ExecutionContext): string => {
  const req = ctx.switchToHttp().getRequest<{ user?: JwtUser | null; headers: Record<string, string | undefined> }>();
  if (req.user) return `cart:${req.user.id}`;
  const guest = req.headers['x-guest-session-id'];
  if (!guest || !/^[0-9a-f-]{36}$/i.test(guest)) {
    throw new BadRequestException('Giriş yapın veya geçerli bir X-Guest-Session-Id (uuid) gönderin.');
  }
  return `cart:${guest}`;
});
