// Same contract as the backend's POST /api/analyze response.
export interface Tag {
  label: string
  confidence: number // from 0 to 1
}

export interface AnalyzeResponse {
  tags: Tag[]
}
