import { AppError } from '../errors/AppError';
import type { AnalyzerImage, ImageAnalyzer, Tag } from '../types/analysis';

const TAGS_URL = 'https://api.imagga.com/v2/tags';

// Imagga returns about a hundred tags per image, most of them with a very low confidence.
const DEFAULT_TAG_LIMIT = 10;
// Large images take a while to upload from a slow connection: a 10 MB photo took about 30 s.
const DEFAULT_TIMEOUT_MS = 30_000;
const INVALID_RESPONSE_MESSAGE = 'Image analysis service returned an invalid response';

interface ImaggaTagsResponse {
  result: {
    // Confidence goes from 0 to 100; `tag` maps a language code to the label.
    tags: { confidence: number; tag: Record<string, string> }[];
  };
}

// Imagga explains failures in `status.text`; the body may not be JSON (e.g. a gateway error).
async function readErrorReason(response: Response): Promise<string | undefined> {
  try {
    const body = (await response.json()) as { status?: { text?: string } };
    return body.status?.text || undefined;
  } catch {
    return undefined;
  }
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
}

export interface ImaggaAnalyzerOptions {
  apiKey: string;
  apiSecret: string;
  /** Language code for the labels (Imagga defaults to English). */
  language?: string;
  /** Maximum number of tags to request (defaults to 10). */
  limit?: number;
  /** How long to wait for Imagga before giving up, in milliseconds (defaults to 30 s). */
  timeoutMs?: number;
  /** Injectable for tests; defaults to the global fetch. */
  fetchFn?: typeof fetch;
}

export class ImaggaAnalyzer implements ImageAnalyzer {
  private readonly fetchFn: typeof fetch;

  constructor(private readonly options: ImaggaAnalyzerOptions) {
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async analyze(image: AnalyzerImage): Promise<Tag[]> {
    const response = await this.sendRequest(image);

    if (!response.ok) {
      const reason = await readErrorReason(response);
      const suffix = reason ? `: ${reason}` : '';
      throw new AppError(502, 'Image analysis service failed', {
        cause: new Error(`Imagga request failed with status ${response.status}${suffix}`),
      });
    }

    return this.toTags(await this.readTags(response));
  }

  private async sendRequest(image: AnalyzerImage): Promise<Response> {
    const { apiKey, apiSecret, language, limit = DEFAULT_TAG_LIMIT } = this.options;

    const url = new URL(TAGS_URL);
    if (language) {
      url.searchParams.set('language', language);
    }
    url.searchParams.set('limit', String(limit));

    const body = new FormData();
    body.append('image', new Blob([new Uint8Array(image.buffer)], { type: image.mimeType }), 'upload');

    const credentials = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');

    try {
      return await this.fetchFn(url, {
        method: 'POST',
        headers: { Authorization: `Basic ${credentials}` },
        body,
        signal: AbortSignal.timeout(this.options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      });
    } catch (error) {
      if (isTimeout(error)) {
        throw new AppError(504, 'Image analysis service timed out', { cause: error });
      }
      throw new AppError(502, 'Image analysis service is unavailable', { cause: error });
    }
  }

  private async readTags(response: Response): Promise<ImaggaTagsResponse['result']['tags']> {
    let data: ImaggaTagsResponse | null;
    try {
      data = (await response.json()) as ImaggaTagsResponse | null;
    } catch (error) {
      throw new AppError(502, INVALID_RESPONSE_MESSAGE, { cause: error });
    }

    if (!Array.isArray(data?.result?.tags)) {
      throw new AppError(502, INVALID_RESPONSE_MESSAGE);
    }
    return data.result.tags;
  }

  private toTags(imaggaTags: ImaggaTagsResponse['result']['tags']): Tag[] {
    const { language } = this.options;

    return imaggaTags.map(({ confidence, tag }) => ({
      label: (language && tag[language]) || tag.en,
      confidence: Math.round(confidence) / 100,
    }));
  }
}
