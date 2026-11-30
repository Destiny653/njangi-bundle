export interface PaginatedData<T> {
  data: T[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface ApiResponse<T> {
  statusCode: number;
  success: boolean;
  message: string;
  data: T;
}

export type PaginatedResponse<T> = ApiResponse<PaginatedData<T>>;
