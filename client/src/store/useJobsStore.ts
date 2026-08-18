import { create } from 'zustand';
import { cancelJob as cancelJobApi, createJob as createJobApi, fetchJobDetail, fetchJobs } from '../api/jobsApi';
import type { JobDetail, JobStatus, JobSummary } from '../types';

const POLL_INTERVAL_MS = 1500;
const TERMINAL_STATUSES = new Set<JobStatus>(['completed', 'cancelled', 'failed']);

// Job status flips to terminal as soon as it's cancelled, but URLs already
// in flight keep running. Wait for those too before stopping the poll.
function isFullySettled(detail: JobDetail): boolean {
  if (!TERMINAL_STATUSES.has(detail.status)) return false;
  return detail.urls.every((u) => u.status !== 'pending' && u.status !== 'in_progress');
}

interface JobsState {
  jobs: JobSummary[];
  jobsLoading: boolean;
  jobsError: string | null;

  activeJobId: string | null;
  activeJob: JobDetail | null;
  activeJobLoading: boolean;
  activeJobError: string | null;
  cancelling: boolean;

  createJobLoading: boolean;
  createJobError: string | null;

  loadJobs: () => Promise<void>;
  submitJob: (urls: string[]) => Promise<void>;
  selectJob: (id: string) => void;
  cancelActiveJob: () => Promise<void>;
}

// Kept outside the store state: imperative bookkeeping, not render data.
let pollTimer: ReturnType<typeof setTimeout> | undefined;
let pollAbortController: AbortController | undefined;

function stopPolling(): void {
  if (pollTimer !== undefined) {
    clearTimeout(pollTimer);
    pollTimer = undefined;
  }
  pollAbortController?.abort();
  pollAbortController = undefined;
}

export const useJobsStore = create<JobsState>((set, get) => {
  function pollActiveJob(jobId: string): void {
    stopPolling();
    const controller = new AbortController();
    pollAbortController = controller;

    const tick = async () => {
      try {
        const detail = await fetchJobDetail(jobId, controller.signal);

        // Active job may have changed while this was in flight, drop stale responses.
        if (get().activeJobId !== jobId) return;

        set({ activeJob: detail, activeJobLoading: false, activeJobError: null });
        void get().loadJobs();

        if (!isFullySettled(detail)) {
          pollTimer = setTimeout(tick, POLL_INTERVAL_MS);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        if (get().activeJobId !== jobId) return;
        set({
          activeJobLoading: false,
          activeJobError: err instanceof Error ? err.message : 'Не удалось загрузить задание',
        });
      }
    };

    void tick();
  }

  return {
    jobs: [],
    jobsLoading: false,
    jobsError: null,

    activeJobId: null,
    activeJob: null,
    activeJobLoading: false,
    activeJobError: null,
    cancelling: false,

    createJobLoading: false,
    createJobError: null,

    loadJobs: async () => {
      set({ jobsLoading: true, jobsError: null });
      try {
        const jobs = await fetchJobs();
        set({ jobs, jobsLoading: false });
      } catch (err) {
        set({ jobsLoading: false, jobsError: err instanceof Error ? err.message : 'Не удалось загрузить список заданий' });
      }
    },

    submitJob: async (urls: string[]) => {
      set({ createJobLoading: true, createJobError: null });
      try {
        const { jobId } = await createJobApi(urls);
        set({ createJobLoading: false });
        get().selectJob(jobId);
        void get().loadJobs();
      } catch (err) {
        set({ createJobLoading: false, createJobError: err instanceof Error ? err.message : 'Не удалось создать задание' });
      }
    },

    selectJob: (id: string) => {
      stopPolling();
      set({ activeJobId: id, activeJob: null, activeJobLoading: true, activeJobError: null });
      pollActiveJob(id);
    },

    cancelActiveJob: async () => {
      const { activeJobId } = get();
      if (!activeJobId) return;
      set({ cancelling: true });
      try {
        const detail = await cancelJobApi(activeJobId);
        if (get().activeJobId === activeJobId) {
          set({ activeJob: detail, cancelling: false });
        } else {
          set({ cancelling: false });
        }
        void get().loadJobs();
      } catch (err) {
        set({ cancelling: false, activeJobError: err instanceof Error ? err.message : 'Не удалось отменить задание' });
      }
    },
  };
});
