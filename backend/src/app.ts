import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import {
  type AnalyzeRouterOptions,
  createAnalyzeRouter,
  DEFAULT_MAX_UPLOAD_SIZE_BYTES,
} from './routes/analyze';
import { createConfigRouter } from './routes/config';
import type { ImageAnalyzer } from './types/analysis';

export function createApp(analyzer: ImageAnalyzer, options: AnalyzeRouterOptions = {}) {
  const app = express();
  const maxUploadSizeBytes = options.maxUploadSizeBytes ?? DEFAULT_MAX_UPLOAD_SIZE_BYTES;

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', createConfigRouter(maxUploadSizeBytes));
  app.use('/api', createAnalyzeRouter(analyzer, { maxUploadSizeBytes }));

  // These must be registered last so they catch whatever the routes above did not handle.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
