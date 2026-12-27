export interface JobLogEntry {
  id: string;
  jobName: string;
  idempotencyKey?: string;
  status: "queued" | "running" | "succeeded" | "failed" | "deduplicated";
  attempts: number;
  error?: string;
  startedAt: string;
  finishedAt?: string;
}

const completedKeys = new Set<string>();
const jobLogs: JobLogEntry[] = [];

export function getRecentJobLogs(): JobLogEntry[] {
  return jobLogs.slice(0, 50);
}

/**
 * Runs background work asynchronously with idempotency protection and retry logic
 * so inbound webhook handlers can acknowledge in < 500ms.
 */
export function enqueueBackgroundJob(
  jobName: string,
  fn: () => Promise<void>,
  options?: { idempotencyKey?: string; maxRetries?: number }
): { accepted: boolean; deduplicated: boolean; jobId: string } {
  const idempotencyKey = options?.idempotencyKey;
  const jobId = `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  if (idempotencyKey && completedKeys.has(idempotencyKey)) {
    jobLogs.unshift({
      id: jobId,
      jobName,
      idempotencyKey,
      status: "deduplicated",
      attempts: 0,
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
    });
    return { accepted: true, deduplicated: true, jobId };
  }

  if (idempotencyKey) {
    completedKeys.add(idempotencyKey);
  }

  const maxRetries = options?.maxRetries ?? 2;
  const entry: JobLogEntry = {
    id: jobId,
    jobName,
    idempotencyKey,
    status: "queued",
    attempts: 0,
    startedAt: new Date().toISOString(),
  };
  jobLogs.unshift(entry);
  if (jobLogs.length > 100) jobLogs.pop();

  // Schedule execution on next microtask so HTTP response flushes immediately
  queueMicrotask(async () => {
    entry.status = "running";
    for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
      entry.attempts = attempt;
      try {
        await fn();
        entry.status = "succeeded";
        entry.finishedAt = new Date().toISOString();
        return;
      } catch (err) {
        entry.error = err instanceof Error ? err.message : String(err);
        if (attempt > maxRetries) {
          entry.status = "failed";
          entry.finishedAt = new Date().toISOString();
          if (idempotencyKey) completedKeys.delete(idempotencyKey);
          console.error(`[CallSync Job Failed] ${jobName} (${jobId}):`, entry.error);
        }
      }
    }
  });

  return { accepted: true, deduplicated: false, jobId };
}
