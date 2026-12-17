import { Router } from 'express';
import multer from 'multer';
import { AppError } from '../errors/AppError';
import type { AnalyzeResponse, ImageAnalyzer } from '../types/analysis';

// The image is kept in memory: it is forwarded to the AI provider, never stored on disk.
const upload = multer({ storage: multer.memoryStorage() });

export function createAnalyzeRouter(analyzer: ImageAnalyzer): Router {
  const router = Router();

  router.post('/analyze', upload.single('image'), async (req, res) => {
    if (!req.file) {
      throw new AppError(400, 'No image file provided. Send it in the "image" field.');
    }

    const tags = await analyzer.analyze({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
    });

    const response: AnalyzeResponse = { tags };
    res.json(response);
  });

  return router;
}
