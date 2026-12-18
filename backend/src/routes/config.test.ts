import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';

const analyzer = { analyze: async () => [] };

describe('GET /api/config', () => {
  it('publishes the default upload size limit', async () => {
    const response = await request(createApp(analyzer)).get('/api/config');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ maxUploadSizeBytes: 5 * 1024 * 1024 });
  });

  it('publishes the configured upload size limit', async () => {
    const app = createApp(analyzer, { maxUploadSizeBytes: 2 * 1024 * 1024 });

    const response = await request(app).get('/api/config');

    expect(response.body).toEqual({ maxUploadSizeBytes: 2 * 1024 * 1024 });
  });
});
