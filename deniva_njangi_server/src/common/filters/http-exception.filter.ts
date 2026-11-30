import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.url} failed with status ${status}`,
        exception instanceof Error
          ? exception.stack
          : String(exception),
      );
    }

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

        console.log("Message: "+message)

    const errorResponse = {
      statusCode: status,
      success: false,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: (message as any).message || message || 'Error',
      error: (message as any).error || null,
    };

    response.status(status).json(errorResponse);
  }
}
