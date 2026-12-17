'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { cardClass, cardPadding, primaryButton, quietButton } from './ui';

type MissingFile = { path: string; references: { resource: string; id: string; field: string }[] };
const referenceLink = (ref: MissingFile['references'][number]) => {
  if (ref.resource === 'site_settings') return '/admin/' + (ref.id === 'brand' ? 'brand' : ref.id === 'pricingPage' ? 'pricing-page' : 'settings');
  const resource = ({ team_members: 'team', client_logos: 'clients' } as Record<string, string>)[ref.resource] ?? ref.resource.replaceAll('_', '-');
  return '/admin/' + resource + '/' + encodeURIComponent(ref.id);
};
// `production` is missing from older APIs, which reported insideApp only in production
type Storage = { directory: string; insideApp: boolean; writable: boolean; production?: boolean };
type Report = { checked: number; missing: MissingFile[]; canRestore: boolean; storage?: Storage | null };

export const MediaHealth = () => {
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const selected = useRef<string | null>(null);

  const scan = async () => {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/admin/uploads/health', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Could not check media');
      setReport(result.data as Report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check media');
    } finally {
      setBusy(false);
    }
  };

  const restore = async (file?: File) => {
    const path = selected.current;
    if (!file || !path) return;
    setError('');
    setMessage('');
    setRestoring(path);
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch('/api/admin/uploads/restore?' + new URLSearchParams({ path }), { method: 'POST', body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Restore failed');
      setMessage('Original restored: ' + path.split('/').at(-1));
      await scan();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setRestoring(null);
    }
  };

  return (
    <section className={`${cardClass} ${cardPadding}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Media Health</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">Check original locally uploaded pictures and videos across the website, including content in both languages. External cloud URLs are not checked here.</p>
        </div>
        <button type="button" className={primaryButton} onClick={() => void scan()} disabled={busy || !!restoring}>{busy ? 'Checking…' : 'Check media'}</button>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-red-500">{error}</p>}
      {message && <p role="status" className="mt-4 text-sm text-emerald-600 dark:text-emerald-300">{message}</p>}
      {report && (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[['Checked', report.checked], ['Available', report.checked - report.missing.length], ['Missing', report.missing.length]].map(([label, count]) => (
              <div key={label} className="rounded-xl border border-line bg-surface-2 p-3">
                <p className="text-xs text-muted">{label}</p><p className="mt-1 text-xl font-semibold tabular-nums">{count}</p>
              </div>
            ))}
          </div>
          {report.storage && (
            <p className={`break-all text-sm ${report.storage.insideApp || !report.storage.writable ? 'text-red-500' : 'text-muted'}`}>
              New uploads are saved in <code>{report.storage.directory}</code>.{' '}
              {!report.storage.writable
                ? 'The API cannot write to this folder, so uploads will fail.'
                : report.storage.insideApp && report.storage.production === false
                  ? 'This folder is inside the application because the API is not running with NODE_ENV=production. That is fine on a developer\'s computer, but on the live server set NODE_ENV=production (or UPLOAD_DIR to a folder outside the application), or the next deploy deletes these files.'
                  : report.storage.insideApp
                    ? 'This folder is inside the application, so the next deploy deletes these files. Set UPLOAD_DIR to a folder outside it.'
                    : 'It is outside the application folder, so deploys keep these files.'}
            </p>
          )}
          {report.missing.length === 0 ? <p className="text-sm text-muted">All referenced local uploads are available.</p> : (
            <>
              <p className="text-sm text-muted">{report.canRestore ? 'Choose the original file from your backup. Restoring it keeps its existing address and fixes every record that uses it, without replacing other photos.' : 'This hosting environment cannot retain local files. Replace these files in their original records with durable cloud uploads.'}</p>
              <input ref={fileInput} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm" onChange={(event) => { void restore(event.target.files?.[0]); event.target.value = ''; }} />
              <ul className="divide-y divide-line rounded-xl border border-line">
                {report.missing.map((item) => (
                  <li key={item.path} className="flex flex-wrap items-start justify-between gap-3 p-3 sm:p-4">
                    <div className="min-w-0 flex-1">
                      <p className="break-all text-sm font-medium">{item.path}</p>
                      <details className="mt-1 text-xs text-muted">
                        <summary className="cursor-pointer">{item.references.length} reference(s)</summary>
                        <ul className="mt-2 space-y-1">
                          {item.references.map((ref) => <li key={`${ref.resource}:${ref.id}:${ref.field}`} className="break-all"><Link href={referenceLink(ref)} className="underline hover:text-fg">{ref.resource.replaceAll('_', ' ')} · {ref.field}</Link><span className="ml-2">{ref.id}</span></li>)}
                        </ul>
                      </details>
                    </div>
                    {report.canRestore && <button type="button" className={quietButton} disabled={busy || !!restoring} onClick={() => {selected.current = item.path; fileInput.current?.click();}}>{restoring === item.path ? 'Restoring…' : 'Restore original'}</button>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
};
