import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { AppError } from '../errors/AppError';
import type { ImageAnalyzer, Tag } from '../types/analysis';

const tags: Tag[] = [
  { label: 'Dog', confidence: 0.98 },
  { label: 'Park', confidence: 0.91 },
];

function buildApp(analyze: ImageAnalyzer['analyze'] = vi.fn().mockResolvedValue(tags)) {
  return { app: createApp({ analyze }), analyze };
}

function uploadImage(app: ReturnType<typeof createApp>) {
  return request(app)
    .post('/api/analyze')
    .attach('image', Buffer.from('fake-image-bytes'), {
      filename: 'photo.png',
      contentType: 'image/png',
    });
}

describe('POST /api/analyze', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('responds with 400 when no image is sent', async () => {
    const { app, analyze } = buildApp();

    const response = await request(app).post('/api/analyze');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'No image file provided. Send it in the "image" field.',
    });
    expect(analyze).not.toHaveBeenCalled();
  });

  it('responds with the tags returned by the analyzer', async () => {
    const { app } = buildApp();

    const response = await uploadImage(app);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ tags });
  });

  it('gives the analyzer the bytes and the mime type of the uploaded image', async () => {
    const { app, analyze } = buildApp();

    await uploadImage(app);

    expect(analyze).toHaveBeenCalledTimes(1);
    expect(analyze).toHaveBeenCalledWith({
      buffer: Buffer.from('fake-image-bytes'),
      mimeType: 'image/png',
    });
  });

  it('responds with the status of the AppError thrown by the analyzer', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { app } = buildApp(
      vi.fn().mockRejectedValue(new AppError(504, 'Image analysis service timed out')),
    );

    const response = await uploadImage(app);

    expect(response.status).toBe(504);
    expect(response.body).toEqual({ error: 'Image analysis service timed out' });
  });

  it('hides unexpected analyzer errors behind a 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { app } = buildApp(vi.fn().mockRejectedValue(new Error('something broke inside')));

    const response = await uploadImage(app);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});
