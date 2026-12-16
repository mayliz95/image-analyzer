import express from 'express';
import { analyzeRouter } from './routes/analyze';

export const app = express();

app.use('/api', analyzeRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});
