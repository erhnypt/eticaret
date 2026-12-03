import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, map } from 'rxjs';
import type { ApiSuccessResponse, PaginationMeta } from '@eticaret/shared-types';

/** Servislerin döndürebileceği sayfalı sonuç: zarfta data + meta olarak ayrılır. */
export class Paginated<T> {
  constructor(public readonly items: T[], public readonly meta: PaginationMeta) {}
}

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_ctx: ExecutionContext, next: CallHandler): Observable<ApiSuccessResponse<unknown>> {
    return next.handle().pipe(
      map((value: unknown): ApiSuccessResponse<unknown> =>
        value instanceof Paginated ? { success: true, data: value.items, meta: value.meta } : { success: true, data: value ?? null },
      ),
    );
  }
}
