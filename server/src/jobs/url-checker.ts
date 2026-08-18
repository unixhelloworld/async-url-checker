import { jobStore } from './jobs.store';

const CONCURRENCY = 5;
const MAX_ARTIFICIAL_DELAY_MS = 10_000;
const REQUEST_TIMEOUT_MS = 10_000;

function randomDelay(): Promise<void> {
  const ms = Math.random() * MAX_ARTIFICIAL_DELAY_MS;
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function checkUrl(url: string): Promise<{ httpStatus?: number; error?: string }> {
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    return { httpStatus: res.status };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown network error';
    return { error: message };
  }
}

// Cancellation is cooperative: a worker checks job status before picking
// up its next URL, so already in-flight requests are left to finish.
export async function processJob(jobId: string): Promise<void> {
  const job = jobStore.get(jobId);
  if (!job) return;

  jobStore.setStatus(jobId, 'in_progress');

  const urls = job.urls;
  const total = urls.length;
  let nextIndex = 0;

  async function worker(): Promise<void> {
    for (;;) {
      const index = nextIndex++;
      if (index >= total) return;

      const currentJob = jobStore.get(jobId);
      if (!currentJob || currentJob.status === 'cancelled') {
        jobStore.updateUrl(jobId, index, { status: 'cancelled' });
        continue;
      }

      const startedAt = new Date();
      jobStore.updateUrl(jobId, index, { status: 'in_progress', startedAt: startedAt.toISOString() });

      const { httpStatus, error } = await checkUrl(urls[index].url);
      await randomDelay();

      const finishedAt = new Date();
      const status = error || (httpStatus !== undefined && httpStatus >= 400) ? 'error' : 'success';

      jobStore.updateUrl(jobId, index, {
        status,
        httpStatus,
        error,
        finishedAt: finishedAt.toISOString(),
        durationMs: finishedAt.getTime() - startedAt.getTime(),
      });
    }
  }

  try {
    const workerCount = Math.min(CONCURRENCY, total);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    const finalJob = jobStore.get(jobId);
    if (finalJob && finalJob.status !== 'cancelled') {
      jobStore.setStatus(jobId, 'completed');
    }
  } catch {
    jobStore.setStatus(jobId, 'failed');
  }
}
