import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { type AnalyzeRouterOptions, createAnalyzeRouter } from './routes/analyze';
import type { ImageAnalyzer } from './types/analysis';

export function createApp(analyzer: ImageAnalyzer, options: AnalyzeRouterOptions = {}) {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', createAnalyzeRouter(analyzer, options));

  // These must be registered last so they catch whatever the routes above did not handle.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
