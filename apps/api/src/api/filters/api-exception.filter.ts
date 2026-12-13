import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { ErrorCode, StatementError } from '@statement/core';
import type { Response } from 'express';

/** The JSON body of every error response. */
export interface ErrorResponseBody {
  readonly status: number;
  readonly code: ErrorCode;
  readonly message: string;
}

const STATUS_BY_CODE: Readonly<Record<ErrorCode, number>> = {
  [ErrorCode.FileTooLarge]: HttpStatus.PAYLOAD_TOO_LARGE,
  [ErrorCode.UnsupportedFile]: HttpStatus.UNSUPPORTED_MEDIA_TYPE,
  [ErrorCode.UnknownFormat]: HttpStatus.UNPROCESSABLE_ENTITY,
  [ErrorCode.TotalsMismatch]: HttpStatus.UNPROCESSABLE_ENTITY,
  [ErrorCode.CategorizationUnavailable]: HttpStatus.SERVICE_UNAVAILABLE,
  [ErrorCode.RateLimited]: HttpStatus.TOO_MANY_REQUESTS,
  [ErrorCode.NotFound]: HttpStatus.NOT_FOUND,
  [ErrorCode.InternalError]: HttpStatus.INTERNAL_SERVER_ERROR,
};

/** Statuses from here up are server failures; below it, the client sent something wrong. */
const FIRST_SERVER_ERROR_STATUS: number = HttpStatus.INTERNAL_SERVER_ERROR;

/** Fixed client-facing messages; the web app shows its own Hebrew text per code. */
const MESSAGE_BY_CODE: Readonly<Record<ErrorCode, string>> = {
  [ErrorCode.FileTooLarge]: 'The file is larger than 5 MB.',
  [ErrorCode.UnsupportedFile]: 'Only .xlsx and .pdf files are accepted.',
  [ErrorCode.UnknownFormat]: 'The file is not a recognized credit card statement.',
  [ErrorCode.TotalsMismatch]: 'The transactions in the file do not add up to its total.',
  [ErrorCode.CategorizationUnavailable]: 'The transactions could not be categorized right now. Try again in a minute.',
  [ErrorCode.RateLimited]: 'Too many uploads. Try again in a minute.',
  [ErrorCode.NotFound]: 'Not found.',
  [ErrorCode.InternalError]: 'Something went wrong.',
};

/**
 * Turns every exception into `{status, code, message}`. Internal details never reach the
 * client, and logs carry codes and structural messages only, never statement contents.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const code = this.toErrorCode(exception);
    const body: ErrorResponseBody = { status: STATUS_BY_CODE[code], code, message: MESSAGE_BY_CODE[code] };
    host.switchToHttp().getResponse<Response>().status(body.status).json(body);
  }

  private toErrorCode(exception: unknown): ErrorCode {
    if (exception instanceof StatementError) {
      this.logger.warn(`${exception.code}: ${exception.message}`);
      return exception.code;
    }
    if (exception instanceof HttpException) {
      return this.toHttpErrorCode(exception);
    }
    this.logger.error(`unexpected ${describeUnexpected(exception)}`);
    return ErrorCode.InternalError;
  }

  private toHttpErrorCode(exception: HttpException): ErrorCode {
    if (exception instanceof PayloadTooLargeException) {
      return ErrorCode.FileTooLarge;
    }
    if (exception instanceof ThrottlerException) {
      return ErrorCode.RateLimited;
    }
    if (exception instanceof NotFoundException) {
      return ErrorCode.NotFound;
    }
    // Multer's other limit errors (extra files or fields, wrong field name) are bad uploads.
    if (exception.getStatus() < FIRST_SERVER_ERROR_STATUS) {
      return ErrorCode.UnsupportedFile;
    }
    this.logger.error(`http ${exception.getStatus()} ${exception.name}`);
    return ErrorCode.InternalError;
  }
}

/**
 * Name and stack frames of an unexpected error, without its message: a third-party message
 * could quote cell contents, and the logs must never hold statement data.
 */
function describeUnexpected(exception: unknown): string {
  if (!(exception instanceof Error)) {
    return typeof exception;
  }
  const frames = (exception.stack ?? '').split('\n').filter((line) => line.trimStart().startsWith('at '));
  return [exception.name, ...frames].join('\n');
}
