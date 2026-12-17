export interface Tag {
  label: string;
  confidence: number;
}

export interface AnalyzeResponse {
  tags: Tag[];
}

export interface AnalyzerImage {
  buffer: Buffer;
  mimeType: string;
}

/**
 * Contract every image analysis provider must fulfil. The API only depends on this
 * interface, so a provider can be swapped without touching the routes.
 */
export interface ImageAnalyzer {
  analyze(image: AnalyzerImage): Promise<Tag[]>;
}
