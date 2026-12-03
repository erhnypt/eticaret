import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '@eticaret/database';
import type { ApiErrorResponse } from '@eticaret/shared-types';

const STATUS_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'TOO_MANY_REQUESTS',
};

/** Domain hataları için: throw new AppException('OUT_OF_STOCK', '...', 409) */
export class AppException extends HttpException {
  constructor(public readonly code: string, message: string, status: HttpStatus = HttpStatus.BAD_REQUEST, public readonly details: unknown[] = []) {
    super(message, status);
  }
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.toResponse(exception);
    if (status >= 500) this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    res.status(status).json(body);
  }

  private toResponse(e: unknown): { status: number; body: ApiErrorResponse } {
    const make = (status: number, code: string, message: string, details: unknown[] = []) => ({
      status,
      body: { success: false as const, error: { code, message, details } },
    });

    if (e instanceof AppException) return make(e.getStatus(), e.code, e.message, e.details);

    if (e instanceof HttpException) {
      const status = e.getStatus();
      const r = e.getResponse();
      let message = e.message;
      let details: unknown[] = [];
      if (typeof r === 'object' && r !== null) {
        const m = (r as { message?: string | string[] }).message;
        if (Array.isArray(m)) {
          message = 'Doğrulama hatası';
          details = m;
        } else if (typeof m === 'string') message = m;
      }
      if (status === 429) message = 'Çok fazla istek. Lütfen biraz sonra tekrar deneyin.';
      const code = details.length ? 'VALIDATION_ERROR' : (STATUS_CODES[status] ?? 'ERROR');
      return make(status, code, message, details);
    }

    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2002') return make(409, 'CONFLICT', 'Bu kayıt zaten mevcut.', [e.meta?.target ?? []]);
      if (e.code === 'P2025') return make(404, 'NOT_FOUND', 'Kayıt bulunamadı.');
      if (e.code === 'P2003') return make(400, 'BAD_REQUEST', 'İlişkili kayıt bulunamadı veya silinemez.');
    }

    return make(500, 'INTERNAL_ERROR', 'Beklenmeyen bir hata oluştu.');
  }
}
