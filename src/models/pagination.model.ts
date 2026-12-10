export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  take: number;
  pages: number;
}

export interface MeetingsPage<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}