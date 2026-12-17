import express from 'express';
import { createAnalyzeRouter } from './routes/analyze';
import type { ImageAnalyzer } from './types/analysis';

export function createApp(analyzer: ImageAnalyzer) {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', createAnalyzeRouter(analyzer));

  return app;
}
