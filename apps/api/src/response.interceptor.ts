import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map, Observable } from 'rxjs';
import { type SuccessResponse } from '@whol/contracts';

@Injectable()
export class SuccessEnvelopeInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<SuccessResponse<unknown>> {
    return next.handle().pipe(map((data: unknown) => ({ success: true as const, data })));
  }
}
