import { Router } from 'express';
import { AppError } from '../errors/AppError';
import { createUploadMiddleware } from '../middleware/upload';
import type { AnalyzeResponse, ImageAnalyzer } from '../types/analysis';
import { detectImageType } from '../utils/imageSignature';

export const DEFAULT_MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;

export interface AnalyzeRouterOptions {
  maxUploadSizeBytes?: number;
}

export function createAnalyzeRouter(
  analyzer: ImageAnalyzer,
  { maxUploadSizeBytes = DEFAULT_MAX_UPLOAD_SIZE_BYTES }: AnalyzeRouterOptions = {},
): Router {
  const router = Router();

  router.post('/analyze', createUploadMiddleware(maxUploadSizeBytes), async (req, res) => {
    if (!req.file) {
      throw new AppError(400, 'No image file provided. Send it in the "image" field.');
    }

    // The declared type can be faked, so the real one is read from the file content.
    const mimeType = detectImageType(req.file.buffer);
    if (!mimeType) {
      throw new AppError(415, 'Unsupported file. Only JPEG and PNG images are accepted.');
    }

    const tags = await analyzer.analyze({ buffer: req.file.buffer, mimeType });

    const response: AnalyzeResponse = { tags };
    res.json(response);
  });

  return router;
}
