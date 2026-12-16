export interface Tag {
  label: string;
  confidence: number;
}

export interface AnalyzeResponse {
  tags: Tag[];
}
