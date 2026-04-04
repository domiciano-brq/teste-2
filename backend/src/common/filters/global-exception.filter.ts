import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

interface ErrorResponse {
  error: string;
  statusCode: number;
  timestamp: string;
  field?: string;
}

interface ValidationError {
  field?: string;
  message?: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal server error';
    let field: string | undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        error = exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const responseObj = exceptionResponse as Record<string, unknown>;

        if (typeof responseObj['message'] === 'string') {
          error = responseObj['message'];
        } else if (Array.isArray(responseObj['message'])) {
          const messages = responseObj['message'] as ValidationError[];
          const firstMessage = messages[0];
          if (typeof firstMessage === 'string') {
            error = firstMessage;
          } else if (firstMessage && typeof firstMessage === 'object') {
            error = firstMessage.message ?? 'Validation error';
            field = firstMessage.field;
          }
        } else if (typeof responseObj['error'] === 'string') {
          error = responseObj['error'];
        }

        if (typeof responseObj['field'] === 'string') {
          field = responseObj['field'];
        }
      }
    } else if (exception instanceof Error) {
      this.logger.error(`Unhandled exception: ${exception.message}`, exception.stack);
    } else {
      this.logger.error('Unhandled non-Error exception', String(exception));
    }

    const errorResponse: ErrorResponse = {
      error,
      statusCode,
      timestamp: new Date().toISOString(),
    };

    if (field !== undefined) {
      errorResponse.field = field;
    }

    response.status(statusCode).json(errorResponse);
  }
}
