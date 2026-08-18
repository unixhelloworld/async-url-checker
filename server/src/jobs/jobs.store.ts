import { Job, JobStatus, JobSummary, UrlCheckResult } from '../types';

// Plain in-memory map, no persistence, good enough for this scope.
class JobStore {
  private jobs = new Map<string, Job>();

  create(job: Job): void {
    this.jobs.set(job.id, job);
  }

  get(id: string): Job | undefined {
    return this.jobs.get(id);
  }

  list(): JobSummary[] {
    return Array.from(this.jobs.values())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toSummary);
  }

  setStatus(id: string, status: JobStatus): void {
    const job = this.jobs.get(id);
    if (job) job.status = status;
  }

  updateUrl(id: string, index: number, patch: Partial<UrlCheckResult>): void {
    const job = this.jobs.get(id);
    if (!job) return;
    const current = job.urls[index];
    if (!current) return;
    job.urls[index] = { ...current, ...patch };
  }
}

function toSummary(job: Job): JobSummary {
  let successCount = 0;
  let errorCount = 0;
  for (const u of job.urls) {
    if (u.status === 'success') successCount++;
    else if (u.status === 'error') errorCount++;
  }
  return {
    id: job.id,
    createdAt: job.createdAt,
    status: job.status,
    total: job.urls.length,
    successCount,
    errorCount,
  };
}

export const jobStore = new JobStore();
