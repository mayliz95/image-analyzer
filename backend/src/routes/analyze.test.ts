import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import type { Tag } from '../types/analysis';

const tags: Tag[] = [
  { label: 'Dog', confidence: 0.98 },
  { label: 'Park', confidence: 0.91 },
];

function buildApp() {
  const analyze = vi.fn().mockResolvedValue(tags);
  return { app: createApp({ analyze }), analyze };
}

describe('POST /api/analyze', () => {
  it('responds with 400 when no image is sent', async () => {
    const { app, analyze } = buildApp();

    const response = await request(app).post('/api/analyze');

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error');
    expect(analyze).not.toHaveBeenCalled();
  });

  it('responds with the tags returned by the analyzer', async () => {
    const { app } = buildApp();

    const response = await request(app)
      .post('/api/analyze')
      .attach('image', Buffer.from('fake-image-bytes'), {
        filename: 'photo.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ tags });
  });

  it('gives the analyzer the bytes and the mime type of the uploaded image', async () => {
    const { app, analyze } = buildApp();

    await request(app)
      .post('/api/analyze')
      .attach('image', Buffer.from('fake-image-bytes'), {
        filename: 'photo.png',
        contentType: 'image/png',
      });

    expect(analyze).toHaveBeenCalledTimes(1);
    expect(analyze).toHaveBeenCalledWith({
      buffer: Buffer.from('fake-image-bytes'),
      mimeType: 'image/png',
    });
  });
});
