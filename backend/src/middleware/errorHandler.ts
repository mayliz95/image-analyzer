import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../errors/AppError';

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Route not found' });
};

// Express recognizes error handlers by their four parameters, so `_next` must stay.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    // Client errors are expected; server errors are logged with their internal cause.
    if (err.statusCode >= 500) {
      console.error(err.message, err.cause ?? err);
    }
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  // Unexpected errors are logged but never exposed to the client.
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};
