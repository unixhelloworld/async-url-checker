export type UrlStatus = 'pending' | 'in_progress' | 'success' | 'error' | 'cancelled';

export type JobStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'failed';

export interface UrlCheckResult {
  url: string;
  status: UrlStatus;
  httpStatus?: number;
  error?: string;
  startedAt?: string;
  finishedAt?: string;
  durationMs?: number;
}

export interface Job {
  id: string;
  createdAt: string;
  status: JobStatus;
  urls: UrlCheckResult[];
}

export interface JobSummary {
  id: string;
  createdAt: string;
  status: JobStatus;
  total: number;
  successCount: number;
  errorCount: number;
}

export interface JobDetail extends Job {
  progress: {
    processed: number;
    total: number;
  };
}
