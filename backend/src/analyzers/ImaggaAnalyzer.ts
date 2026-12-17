import type { AnalyzerImage, ImageAnalyzer, Tag } from '../types/analysis';

const TAGS_URL = 'https://api.imagga.com/v2/tags';

// Imagga returns about a hundred tags per image, most of them with a very low confidence.
const DEFAULT_TAG_LIMIT = 10;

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

export interface ImaggaAnalyzerOptions {
  apiKey: string;
  apiSecret: string;
  /** Language code for the labels (Imagga defaults to English). */
  language?: string;
  /** Maximum number of tags to request (defaults to 10). */
  limit?: number;
  /** Injectable for tests; defaults to the global fetch. */
  fetchFn?: typeof fetch;
}

export class ImaggaAnalyzer implements ImageAnalyzer {
  private readonly fetchFn: typeof fetch;

  constructor(private readonly options: ImaggaAnalyzerOptions) {
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async analyze(image: AnalyzerImage): Promise<Tag[]> {
    const { apiKey, apiSecret, language, limit = DEFAULT_TAG_LIMIT } = this.options;

    const url = new URL(TAGS_URL);
    if (language) {
      url.searchParams.set('language', language);
    }
    url.searchParams.set('limit', String(limit));

    const body = new FormData();
    body.append('image', new Blob([new Uint8Array(image.buffer)], { type: image.mimeType }), 'upload');

    const credentials = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
    const response = await this.fetchFn(url, {
      method: 'POST',
      headers: { Authorization: `Basic ${credentials}` },
      body,
    });

    if (!response.ok) {
      const reason = await readErrorReason(response);
      const suffix = reason ? `: ${reason}` : '';
      throw new Error(`Imagga request failed with status ${response.status}${suffix}`);
    }

    const data = (await response.json()) as ImaggaTagsResponse;

    return data.result.tags.map(({ confidence, tag }) => ({
      label: (language && tag[language]) || tag.en,
      confidence: Math.round(confidence) / 100,
    }));
  }
}
