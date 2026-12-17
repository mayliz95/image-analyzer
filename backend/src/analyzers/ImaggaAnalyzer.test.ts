import { describe, expect, it, vi } from 'vitest';
import { ImaggaAnalyzer } from './ImaggaAnalyzer';

const image = { buffer: Buffer.from('fake-image-bytes'), mimeType: 'image/png' };

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function buildAnalyzer(response: Response, options: { language?: string; limit?: number } = {}) {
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

  it('fails with the reason given by Imagga when it answers with an error status', async () => {
    const { analyzer } = buildAnalyzer(
      jsonResponse({ status: { type: 'error', text: 'Invalid credentials' } }, 401),
    );

    await expect(analyzer.analyze(image)).rejects.toThrow(
      'Imagga request failed with status 401: Invalid credentials',
    );
  });

  it('fails with only the status code when the error response has no reason', async () => {
    const { analyzer } = buildAnalyzer(new Response('Bad gateway', { status: 502 }));

    await expect(analyzer.analyze(image)).rejects.toThrow('Imagga request failed with status 502');
  });
});
