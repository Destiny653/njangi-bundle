export interface Symptom {
  id: string;
  article_id: string | null;
  skill_id: string | null;
  name: string;
  code?: string;
  category?: string;
  created_at?: string;
  updated_at?: string;
}

export interface SymptomsResponse {
  data: Symptom[];
  meta?: {
    total: number;
    page: number;
    limit: number;
  };
}

export interface SymptomsQueryParams {
  q?: string;
  article_id?: string;
  skill_id?: string;
  limit?: number;
  page?: number;
}
