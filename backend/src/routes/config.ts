import { Router } from 'express';

/** Publishes the settings the frontend needs to adapt to this backend. */
export function createConfigRouter(maxUploadSizeBytes: number): Router {
  const router = Router();

  router.get('/config', (_req, res) => {
    res.json({ maxUploadSizeBytes });
  });

  return router;
}
