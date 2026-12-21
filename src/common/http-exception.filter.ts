import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

// Every error leaves the API as { msg }, the shape the frontend expects.
// Unexpected errors are logged and their details are never sent to the client.
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, msg } = this.toHttpError(exception);

    if (status >= 500) {
      this.logger.error(
        exception instanceof Error ? exception.stack : exception,
      );
    }

    if (response.headersSent) {
      response.end();
      return;
    }

    response.status(status).json({ msg });
  }

  private toHttpError(exception: unknown): { status: number; msg: string } {
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const msg =
        typeof body === 'object' && 'msg' in body
          ? String(body.msg)
          : exception.message;

      return { status: exception.getStatus(), msg };
    }

    // Client errors raised by Express middleware, e.g. a body that is too large
    if (
      exception instanceof Error &&
      'expose' in exception &&
      exception.expose === true &&
      'status' in exception &&
      typeof exception.status === 'number'
    ) {
      return { status: exception.status, msg: exception.message };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      msg: 'Internal server error',
    };
  }
}
