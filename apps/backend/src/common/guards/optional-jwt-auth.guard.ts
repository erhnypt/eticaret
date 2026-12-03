import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { JwtUser } from '../decorators';

/** Authorization header yoksa misafir (null); varsa geçerli olmak zorunda. */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<T = JwtUser>(err: unknown, user: T | false, _info: unknown, ctx: ExecutionContext): T | null {
    const hasHeader = Boolean(ctx.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>().headers.authorization);
    if (!hasHeader) return null;
    if (err || !user) throw new UnauthorizedException('Geçersiz veya süresi dolmuş token.');
    return user;
  }
}
