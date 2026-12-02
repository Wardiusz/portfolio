// A rolling log of actual preparation milestones and clearly decorative INFO messages.
export const HUMOR_INTERVAL = 10000;
export const HUMOR_COUNT = 8;
export const LOG_LIMIT = 5;
export function scanLogs(job, now) {
  const logs = [];
  if (job.imageAt != null) logs.push({ id: 'image', tone: 'ok', key: 'scanImageLoaded' });
  // Even when React batches both milestones, reveal them as separate log entries.
  if (job.requestAt != null && now >= Math.max(job.requestAt, (job.imageAt ?? job.requestAt) + 500)) {
    logs.push({ id: 'request', tone: 'ok', key: 'scanPromptReady' });
  }
  if (job.requestAt != null) {
    const count = Math.max(0, Math.floor((now - job.requestAt) / HUMOR_INTERVAL));
    // Bound the visible history even if a request takes an unusually long time.
    for (let i = Math.max(0, count - LOG_LIMIT); i < count; i++) {
      logs.push({ id: `info-${i}`, tone: 'info', key: `scanHumor${(job.humorOffset + i) % HUMOR_COUNT + 1}` });
    }
  }
  return logs.slice(-LOG_LIMIT);
}
