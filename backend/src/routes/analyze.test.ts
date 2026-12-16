import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../app';

describe('POST /api/analyze', () => {
  it('responds with 400 when no image is sent', async () => {
    const response = await request(app).post('/api/analyze');

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error');
  });

  it('responds with the tags schema when an image is sent', async () => {
    const response = await request(app)
      .post('/api/analyze')
      .attach('image', Buffer.from('fake-image-bytes'), {
        filename: 'photo.png',
        contentType: 'image/png',
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ tags: [] });
  });
});
