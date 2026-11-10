import { HttpException, ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Response, Request } from 'express';
export class AppError extends HttpException {
  constructor(
    public code: string,
    status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message, status);
  }
}
export const bad = (field: string, reason: string) =>
  new AppError('VALIDATION_ERROR', 400, `${field}: ${reason}`, [{ field, reason }]);
function bodyParserError(error: unknown): error is { status: number; type: string } {
  const e = error as { status?: unknown; type?: unknown } | null;
  return (
    !!e &&
    typeof e.type === 'string' &&
    e.type.startsWith('entity.') &&
    typeof e.status === 'number' &&
    e.status >= 400 &&
    e.status < 500
  );
}
@Catch()
export class ErrorFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const req = host.switchToHttp().getRequest<Request>();
    const res = host.switchToHttp().getResponse<Response>();
    let status = 500,
      code = 'INTERNAL_ERROR',
      message = 'Internal server error',
      details: unknown;
    if (error instanceof AppError) {
      status = error.getStatus();
      code = error.code;
      message = error.message;
      details = error.details;
    } else if (error instanceof HttpException) {
      status = error.getStatus();
      code =
        (
          { 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN', 404: 'NOT_FOUND', 409: 'CONFLICT' } as Record<
            number,
            string
          >
        )[status] || 'VALIDATION_ERROR';
      message = error.message;
    } else if (bodyParserError(error)) {
      // express.json()의 본문 크기 초과·JSON 형식 오류는 클라이언트 오류로 돌려준다.
      status = error.status;
      code = error.status === 413 ? 'PAYLOAD_TOO_LARGE' : 'VALIDATION_ERROR';
      message = error.status === 413 ? 'Request body too large' : 'Invalid request body';
    } else {
      console.error(error);
    }
    res.status(status).json({
      success: false,
      error: { code, message, ...(details ? { details } : {}) },
      requestId: String(req.headers['x-request-id'] || randomUUID()),
    });
  }
}
