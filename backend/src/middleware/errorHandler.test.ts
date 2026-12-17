import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { AppError } from '../errors/AppError';
import { errorHandler } from './errorHandler';

function buildFailingApp(error: Error) {
  const app = express();
  app.get('/fail', () => {
    throw error;
  });
  app.use(errorHandler);
  return app;
}

describe('error handling', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('responds with 404 in JSON for unknown routes', async () => {
    const app = createApp({ analyze: async () => [] });

    const response = await request(app).get('/api/unknown');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Route not found' });
  });

  it('uses the status code and message of an AppError', async () => {
    const app = buildFailingApp(new AppError(422, 'Something is wrong with the request'));

    const response = await request(app).get('/fail');

    expect(response.status).toBe(422);
    expect(response.body).toEqual({ error: 'Something is wrong with the request' });
  });

  it('logs the cause of server errors without sending it to the client', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const cause = new Error('provider said: secret internal detail');
    const app = buildFailingApp(new AppError(502, 'Service failed', { cause }));

    const response = await request(app).get('/fail');

    expect(response.status).toBe(502);
    expect(response.body).toEqual({ error: 'Service failed' });
    expect(log).toHaveBeenCalledWith('Service failed', cause);
  });

  it('does not log client errors', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = buildFailingApp(new AppError(400, 'Bad request'));

    await request(app).get('/fail');

    expect(log).not.toHaveBeenCalled();
  });

  it('hides the details of unexpected errors behind a 500', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = buildFailingApp(new Error('database password is hunter2'));

    const response = await request(app).get('/fail');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
    expect(log).toHaveBeenCalled();
  });
});
