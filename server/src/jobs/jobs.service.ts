import { v4 as uuidv4 } from 'uuid';
import { Job, JobDetail, UrlCheckResult } from '../types';
import { jobStore } from './jobs.store';
import { processJob } from './url-checker';

export class ValidationError extends Error {}

export function validateUrls(input: unknown): string[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new ValidationError('"urls" must be a non-empty array of strings');
  }

  return input.map((item, i) => {
    if (typeof item !== 'string' || item.trim().length === 0) {
      throw new ValidationError(`urls[${i}] must be a non-empty string`);
    }
    try {
      const parsed = new URL(item);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('unsupported protocol');
      }
    } catch {
      throw new ValidationError(`urls[${i}] is not a valid http(s) URL: "${item}"`);
    }
    return item;
  });
}

export function createJob(urls: string[]): Job {
  const job: Job = {
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    status: 'pending',
    urls: urls.map((url): UrlCheckResult => ({ url, status: 'pending' })),
  };
  jobStore.create(job);

  // fire-and-forget, doesn't block the response
  void processJob(job.id);

  return job;
}

export function listJobs() {
  return jobStore.list();
}

export function getJobDetail(id: string): JobDetail | undefined {
  const job = jobStore.get(id);
  if (!job) return undefined;

  const processed = job.urls.filter(
    (u) => u.status === 'success' || u.status === 'error' || u.status === 'cancelled',
  ).length;

  return { ...job, progress: { processed, total: job.urls.length } };
}

export type CancelResult = 'not_found' | 'already_final' | 'cancelled';

const FINAL_STATUSES = new Set(['completed', 'cancelled', 'failed']);

export function cancelJob(id: string): CancelResult {
  const job = jobStore.get(id);
  if (!job) return 'not_found';
  if (FINAL_STATUSES.has(job.status)) return 'already_final';

  jobStore.setStatus(id, 'cancelled');
  job.urls.forEach((u, i) => {
    if (u.status === 'pending') {
      jobStore.updateUrl(id, i, { status: 'cancelled' });
    }
  });

  return 'cancelled';
}
