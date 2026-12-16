import { Router } from 'express';
import multer from 'multer';
import type { AnalyzeResponse } from '../types/analysis';

// The image is kept in memory: it is forwarded to the AI provider, never stored on disk.
const upload = multer({ storage: multer.memoryStorage() });

export const analyzeRouter = Router();

analyzeRouter.post('/analyze', upload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No image file provided. Send it in the "image" field.' });
    return;
  }

  const response: AnalyzeResponse = { tags: [] };
  res.json(response);
});
