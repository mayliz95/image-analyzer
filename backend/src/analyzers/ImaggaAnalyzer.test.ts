import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../errors/AppError';
import { ImaggaAnalyzer } from './ImaggaAnalyzer';

const image = { buffer: Buffer.from('fake-image-bytes'), mimeType: 'image/png' };

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function buildAnalyzer(
  response: Response,
  options: { language?: string; limit?: number; timeoutMs?: number } = {},
) {
  const fetchFn = vi.fn().mockResolvedValue(response);
  const analyzer = new ImaggaAnalyzer({
    apiKey: 'my-key',
    apiSecret: 'my-secret',
    ...options,
    fetchFn: fetchFn as unknown as typeof fetch,
  });
  return { analyzer, fetchFn };
}

describe('ImaggaAnalyzer', () => {
  it('posts the image to the tags endpoint with basic authentication', async () => {
    const { analyzer, fetchFn } = buildAnalyzer(jsonResponse({ result: { tags: [] } }));

    await analyzer.analyze(image);

    const [url, init] = fetchFn.mock.calls[0];
    expect(String(url)).toBe('https://api.imagga.com/v2/tags?limit=10');
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe(
      `Basic ${Buffer.from('my-key:my-secret').toString('base64')}`,
    );

    const file = (init.body as FormData).get('image') as File;
    expect(file.type).toBe('image/png');
    expect(file.size).toBe(image.buffer.length);
  });

  it('converts Imagga tags to labels with a confidence between 0 and 1', async () => {
    const { analyzer } = buildAnalyzer(
      jsonResponse({
        result: {
          tags: [
            { confidence: 98.2, tag: { en: 'dog' } },
            { confidence: 91.37, tag: { en: 'park' } },
          ],
        },
      }),
    );

    const tags = await analyzer.analyze(image);

    expect(tags).toEqual([
      { label: 'dog', confidence: 0.98 },
      { label: 'park', confidence: 0.91 },
    ]);
  });

  it('requests the configured language and falls back to English labels', async () => {
    const { analyzer, fetchFn } = buildAnalyzer(
      jsonResponse({
        result: {
          tags: [
            { confidence: 90, tag: { en: 'dog', es: 'perro' } },
            { confidence: 80, tag: { en: 'park' } },
          ],
        },
      }),
      { language: 'es' },
    );

    const tags = await analyzer.analyze(image);

    expect(String(fetchFn.mock.calls[0][0])).toBe(
      'https://api.imagga.com/v2/tags?language=es&limit=10',
    );
    expect(tags.map((tag) => tag.label)).toEqual(['perro', 'park']);
  });

  it('limits the number of tags to the configured value', async () => {
    const { analyzer, fetchFn } = buildAnalyzer(jsonResponse({ result: { tags: [] } }), {
      limit: 5,
    });

    await analyzer.analyze(image);

    expect(String(fetchFn.mock.calls[0][0])).toBe('https://api.imagga.com/v2/tags?limit=5');
  });

  it('fails with a 502 and keeps the reason given by Imagga as the cause', async () => {
    const { analyzer } = buildAnalyzer(
      jsonResponse({ status: { type: 'error', text: 'Invalid credentials' } }, 401),
    );

    const error = await analyzer.analyze(image).catch((e) => e);

    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(502);
    expect(error.message).toBe('Image analysis service failed');
    expect(error.cause.message).toBe('Imagga request failed with status 401: Invalid credentials');
  });

  it('fails with a 502 when the error response has no reason', async () => {
    const { analyzer } = buildAnalyzer(new Response('Bad gateway', { status: 502 }));

    const error = await analyzer.analyze(image).catch((e) => e);

    expect(error.statusCode).toBe(502);
    expect(error.cause.message).toBe('Imagga request failed with status 502');
  });

  it('fails with a 502 when Imagga cannot be reached', async () => {
    const { analyzer, fetchFn } = buildAnalyzer(jsonResponse({}));
    fetchFn.mockRejectedValue(new TypeError('fetch failed'));

    const error = await analyzer.analyze(image).catch((e) => e);

    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(502);
    expect(error.message).toBe('Image analysis service is unavailable');
  });

  it('fails with a 504 when Imagga takes too long to answer', async () => {
    const { analyzer, fetchFn } = buildAnalyzer(jsonResponse({}));
    fetchFn.mockRejectedValue(new DOMException('The operation timed out.', 'TimeoutError'));

    const error = await analyzer.analyze(image).catch((e) => e);

    expect(error).toBeInstanceOf(AppError);
    expect(error.statusCode).toBe(504);
    expect(error.message).toBe('Image analysis service timed out');
  });

  it('gives the request a time limit of 30 seconds by default', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const { analyzer, fetchFn } = buildAnalyzer(jsonResponse({ result: { tags: [] } }));

    await analyzer.analyze(image);

    expect(timeout).toHaveBeenCalledWith(30_000);
    expect(fetchFn.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    timeout.mockRestore();
  });

  it('uses the configured time limit', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const { analyzer } = buildAnalyzer(jsonResponse({ result: { tags: [] } }), {
      timeoutMs: 45_000,
    });

    await analyzer.analyze(image);

    expect(timeout).toHaveBeenCalledWith(45_000);
    timeout.mockRestore();
  });

  it('fails with a 502 when Imagga answers with something that is not the expected JSON', async () => {
    const { analyzer } = buildAnalyzer(new Response('<html>oops</html>', { status: 200 }));

    const error = await analyzer.analyze(image).catch((e) => e);

    expect(error.statusCode).toBe(502);
    expect(error.message).toBe('Image analysis service returned an invalid response');
    expect(error.cause).toBeInstanceOf(Error);
  });

  it('fails with a 502 when the JSON answer does not contain the list of tags', async () => {
    const { analyzer } = buildAnalyzer(jsonResponse({ result: {} }));

    const error = await analyzer.analyze(image).catch((e) => e);

    expect(error.statusCode).toBe(502);
    expect(error.message).toBe('Image analysis service returned an invalid response');
  });
});
