import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { AppError } from '../errors/AppError';
import type { ImageAnalyzer, Tag } from '../types/analysis';

const tags: Tag[] = [
  { label: 'Dog', confidence: 0.98 },
  { label: 'Park', confidence: 0.91 },
];

const pngBytes = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('rest-of-the-image'),
]);
const jpegBytes = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('rest')]);
const gifBytes = Buffer.from('GIF89a-rest-of-the-animation');
const webpBytes = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP'),
]);

function buildApp(
  analyze: ImageAnalyzer['analyze'] = vi.fn().mockResolvedValue(tags),
  options?: { maxUploadSizeBytes?: number },
) {
  return { app: createApp({ analyze }, options), analyze };
}

function uploadImage(
  app: ReturnType<typeof createApp>,
  {
    bytes = pngBytes,
    filename = 'photo.png',
    contentType = 'image/png',
    field = 'image',
  }: { bytes?: Buffer; filename?: string; contentType?: string; field?: string } = {},
) {
  return request(app).post('/api/analyze').attach(field, bytes, { filename, contentType });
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
    expect(analyze).toHaveBeenCalledWith({ buffer: pngBytes, mimeType: 'image/png' });
  });

  it('accepts JPEG images', async () => {
    const { app, analyze } = buildApp();

    const response = await uploadImage(app, {
      bytes: jpegBytes,
      filename: 'photo.jpg',
      contentType: 'image/jpeg',
    });

    expect(response.status).toBe(200);
    expect(analyze).toHaveBeenCalledWith({ buffer: jpegBytes, mimeType: 'image/jpeg' });
  });

  it('trusts the content of the file over the type declared by the client', async () => {
    const { app, analyze } = buildApp();

    await uploadImage(app, { bytes: pngBytes, filename: 'photo.jpg', contentType: 'image/jpeg' });

    expect(analyze).toHaveBeenCalledWith({ buffer: pngBytes, mimeType: 'image/png' });
  });

  it('rejects a WebP image that pretends to be a JPG with a 415', async () => {
    const { app, analyze } = buildApp();

    const response = await uploadImage(app, {
      bytes: webpBytes,
      filename: 'photo.jpg',
      contentType: 'image/jpeg',
    });

    expect(response.status).toBe(415);
    expect(response.body).toEqual({
      error: 'Unsupported file. Only JPEG and PNG images are accepted.',
    });
    expect(analyze).not.toHaveBeenCalled();
  });

  it('rejects GIF images with a 415', async () => {
    const { app, analyze } = buildApp();

    const response = await uploadImage(app, {
      bytes: gifBytes,
      filename: 'animation.gif',
      contentType: 'image/gif',
    });

    expect(response.status).toBe(415);
    expect(analyze).not.toHaveBeenCalled();
  });

  it('rejects a file that is not an image with a 415', async () => {
    const { app, analyze } = buildApp();

    const response = await uploadImage(app, {
      bytes: Buffer.from('just some text'),
      filename: 'notes.png',
      contentType: 'image/png',
    });

    expect(response.status).toBe(415);
    expect(analyze).not.toHaveBeenCalled();
  });

  it('rejects an image larger than the limit with a 413', async () => {
    const { app, analyze } = buildApp(undefined, { maxUploadSizeBytes: 10 });

    const response = await uploadImage(app);

    expect(response.status).toBe(413);
    expect(response.body).toHaveProperty('error');
    expect(analyze).not.toHaveBeenCalled();
  });

  it('responds with 400 when the file is sent in a field with another name', async () => {
    const { app, analyze } = buildApp();

    const response = await uploadImage(app, { field: 'photo' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Unexpected file field. Send the image in the "image" field.',
    });
    expect(analyze).not.toHaveBeenCalled();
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
