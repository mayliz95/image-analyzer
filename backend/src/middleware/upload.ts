import type { RequestHandler } from 'express';
import multer, { MulterError } from 'multer';
import { AppError } from '../errors/AppError';

function toAppError(error: MulterError, maxFileSizeBytes: number): AppError {
  switch (error.code) {
    case 'LIMIT_FILE_SIZE':
      return new AppError(
        413,
        `Image is too large. The maximum size is ${maxFileSizeBytes / (1024 * 1024)} MB.`,
      );
    case 'LIMIT_UNEXPECTED_FILE':
      return new AppError(400, 'Unexpected file field. Send the image in the "image" field.');
    default:
      return new AppError(400, 'The upload could not be processed.', { cause: error });
  }
}

/**
 * Receives a single image from the "image" field of a multipart request. The file is kept in
 * memory: it is forwarded to the AI provider and never stored on disk.
 */
export function createUploadMiddleware(maxFileSizeBytes: number): RequestHandler {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxFileSizeBytes },
  }).single('image');

  return (req, res, next) => {
    upload(req, res, (error) => {
      next(error instanceof MulterError ? toAppError(error, maxFileSizeBytes) : error);
    });
  };
}
