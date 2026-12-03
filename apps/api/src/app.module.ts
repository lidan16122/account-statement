import { Logger, Module, type DynamicModule, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { Categorizer, type CategorySuggester } from '@statement/core';
import { ReportsController } from './api/controllers/reports.controller.js';
import { ApiExceptionFilter } from './api/filters/api-exception.filter.js';
import { RequestLogMiddleware } from './api/middlewares/request-log.middleware.js';
import { createCategorySuggester } from './bll/services/category-suggester.factory.js';
import { ReportService } from './bll/services/report.service.js';
import { APP_CONFIG, type AppConfig } from './config/app.config.js';
import { CATEGORIZER, CATEGORY_SUGGESTER } from './models/constants.js';

const CATEGORIZER_LOG_CONTEXT = 'Categorizer';

/** The configured LLM as the categorizer's suggester. Logs the provider and model, never the key. */
function createSuggester({ llm }: AppConfig): CategorySuggester {
  new Logger(CATEGORIZER_LOG_CONTEXT).log(`LLM categorization: ${llm.provider}, ${llm.model}`);
  return createCategorySuggester(llm);
}

/** The composition root: wires the controller, service, categorizer and its suggester, rate limit and error filter. */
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
        { provide: CATEGORY_SUGGESTER, useFactory: () => createSuggester(config) },
        {
          provide: CATEGORIZER,
          useFactory: (suggester: CategorySuggester) => new Categorizer(suggester),
          inject: [CATEGORY_SUGGESTER],
        },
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
