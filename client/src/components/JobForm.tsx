import { useState, type FormEvent } from 'react';
import { useJobsStore } from '../store/useJobsStore';

function parseUrls(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function JobForm() {
  const [raw, setRaw] = useState('');
  const submitJob = useJobsStore((s) => s.submitJob);
  const createJobLoading = useJobsStore((s) => s.createJobLoading);
  const createJobError = useJobsStore((s) => s.createJobError);

  const urls = parseUrls(raw);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (urls.length === 0) return;
    await submitJob(urls);
    setRaw('');
  };

  return (
    <form className="job-form" onSubmit={handleSubmit}>
      <label htmlFor="urls">Список URL (каждый с новой строки)</label>
      <textarea
        id="urls"
        rows={8}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        placeholder={'https://example.com\nhttps://another-site.com'}
      />
      <button type="submit" disabled={createJobLoading || urls.length === 0}>
        {createJobLoading ? 'Запуск…' : `Запустить проверку${urls.length ? ` (${urls.length})` : ''}`}
      </button>
      {createJobError && <p className="error-text">{createJobError}</p>}
    </form>
  );
}
