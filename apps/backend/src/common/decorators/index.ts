import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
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
