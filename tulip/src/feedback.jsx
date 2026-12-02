import { useEffect, useState } from 'react';
import { tr } from './i18n.js';
import { scanLogs } from './scanLogs.js';

// The service has no progress endpoint: the sweep and bar are indeterminate.
export function ScanFeedback({ job }) {
  const [preview, setPreview] = useState('');
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const url = URL.createObjectURL(job.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [job.file]);
  useEffect(() => {
    const tick = () => setClock(Date.now());
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [job.started]);
  const now = Math.max(clock, job.imageAt ?? 0, job.requestAt ?? 0);
  const elapsed = Math.max(0, Math.floor((now - job.started) / 1000));
  const time = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  const requested = job.stage === 'request';
  const logs = scanLogs(job, now);
  return <div className="scan-feedback" aria-label={tr('scanImg')}>
    <div className="scan-body">
      <div className="scan-preview" aria-hidden="true">
        {preview && <img src={preview} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />}
        <div className="scan-crosshair"/><div className="scan-beam"/>
        <span className="scan-preview-label">[ INPUT ]</span>
      </div>
      <div className="scan-console">
        <div className="scan-command"><span>root@wardiusz:~$</span> ./scan-timetable.sh --file {JSON.stringify(job.file.name)} --use-ai</div>
        <div className="scan-history" role="log" aria-live="polite" aria-relevant="additions">
          {logs.map(({ id, tone, key }) => <div key={id} className={`scan-entry scan-${tone}`}><span>{tone === 'ok' ? '[ OK ]' : '[ INFO ]'}</span> {tr(key)}</div>)}
        </div>
        <div className="scan-log scan-pending" role="status"><span>[ ... ]</span> {job.note || tr(requested ? 'scanWaitingAI' : 'scanPreparing')}<i className="scan-caret" aria-hidden="true"/></div>
        <div className="scan-track" role="progressbar" aria-label={tr('scanImg')}><div/></div>
        <div className="scan-estimate">{elapsed >= 60 ? tr('scanLong') : tr('scanEstimate')} · {time}</div>
      </div>
    </div>
  </div>;
}

export function CliNotice({ notice, onDismiss, floating = false }) {
  if (!notice) return null;
  const { tone, text, command = './scan-timetable.sh' } = notice;
  const status = tone === 'success' ? '[ OK ]' : tone === 'error' ? '[ ERROR ]' : '[ INFO ]';
  return <aside className={`cli-notice cli-${tone}${floating ? ' cli-toast' : ''}`} role={tone === 'error' ? 'alert' : 'status'}>
    <div className="cli-notice-head"><span className="cli-code">{status}</span><span className="cli-command">{command}</span>{onDismiss && <button className="cli-close" type="button" aria-label={tr('dismissNotice')} onClick={onDismiss}>×</button>}</div>
    <div className="cli-message">{text}</div>
  </aside>;
}
