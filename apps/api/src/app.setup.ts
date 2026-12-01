import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import type { AppConfig } from './config/app.config.js';
import { API_PREFIX } from './models/constants.js';

/**
 * The API only ever returns JSON and the self-contained report, so its CSP allows nothing
 * except the report's inline styles and data: fonts, should a browser render the HTML directly.
 */
const CONTENT_SECURITY_POLICY = {
  directives: {
    defaultSrc: ["'none'"],
    styleSrc: ["'unsafe-inline'"],
    fontSrc: ['data:'],
    imgSrc: ['data:'],
    baseUri: ["'none'"],
    formAction: ["'none'"],
    frameAncestors: ["'none'"],
  },
};

/** HTTP-level setup shared by main.ts and the end-to-end tests. */
export function configureApp(app: NestExpressApplication, config: AppConfig): void {
  app.setGlobalPrefix(API_PREFIX);
  app.set('trust proxy', config.trustProxyHops);
  app.use(helmet({ contentSecurityPolicy: CONTENT_SECURITY_POLICY }));
  if (config.corsOrigins.length > 0) {
    app.enableCors({ origin: [...config.corsOrigins], methods: ['POST'], exposedHeaders: ['Content-Disposition'] });
  }
}
