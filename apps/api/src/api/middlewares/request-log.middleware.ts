import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const QUERY_SEPARATOR = '?';

/** Logs method, path, status and duration of each request; never headers, bodies, queries or file names. */
@Injectable()
export class RequestLogMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: Request, response: Response, next: NextFunction): void {
    const startedAt = performance.now();
    const path = request.originalUrl.split(QUERY_SEPARATOR)[0] ?? '';
    response.on('finish', () => {
      const elapsedMs = Math.round(performance.now() - startedAt);
      this.logger.log(`${request.method} ${path} ${response.statusCode} ${elapsedMs}ms`);
    });
    next();
  }
}
