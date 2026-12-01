import { Logger, Module, type DynamicModule, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { createSeedCategorizer, type Categorizer } from '@statement/core';
import { ReportsController } from './api/controllers/reports.controller.js';
import { ApiExceptionFilter } from './api/filters/api-exception.filter.js';
import { RequestLogMiddleware } from './api/middlewares/request-log.middleware.js';
import { ReportService } from './bll/services/report.service.js';
import { APP_CONFIG, type AppConfig } from './config/app.config.js';
import { loadCategoryOverrides } from './config/category-overrides.loader.js';
import { CATEGORIZER } from './models/constants.js';

/** The seed rules plus the private overrides file, if one is configured. Logs a count, never names. */
function createCategorizer(config: AppConfig): Categorizer {
  const overrides = loadCategoryOverrides(config.categoryOverridesFile);
  new Logger('Categorizer').log(`${overrides.size} category overrides loaded`);
  return createSeedCategorizer(overrides);
}

/** The composition root: wires the controller, service, categorizer, rate limit and error filter. */
@Module({})
export class AppModule implements NestModule {
  /** Build the module for a given config, so tests can run with their own limits. */
  static register(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [ThrottlerModule.forRoot([{ ttl: config.rateLimitWindowMs, limit: config.rateLimitPerWindow }])],
      controllers: [ReportsController],
      providers: [
        { provide: APP_CONFIG, useValue: config },
        { provide: CATEGORIZER, useFactory: () => createCategorizer(config) },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_FILTER, useClass: ApiExceptionFilter },
        ReportService,
      ],
    };
  }

  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestLogMiddleware).forRoutes(ReportsController);
  }
}
