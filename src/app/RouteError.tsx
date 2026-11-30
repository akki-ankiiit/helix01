import { useEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

/** Errors thrown when a lazy chunk or module can't be fetched, usually after a rebuild or dependency re-bundle while the tab was open. */
const CHUNK_ERROR = /Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Unable to preload CSS|ChunkLoadError/i;
const RELOAD_FLAG = 'helix:chunk-reload';

export function isChunkLoadError(error: unknown) {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  return CHUNK_ERROR.test(message);
}

/** Reload once for a stale chunk. The flag stops a reload loop if the new build is also broken. */
export function reloadForStaleChunk() {
  if (sessionStorage.getItem(RELOAD_FLAG)) return false;
  sessionStorage.setItem(RELOAD_FLAG, '1');
  window.location.reload();
  return true;
}

export function RouteError() {
  const error = useRouteError();
  const chunk = isChunkLoadError(error);
  const reloading = chunk && !sessionStorage.getItem(RELOAD_FLAG);

  useEffect(() => {
    if (chunk) reloadForStaleChunk();
  }, [chunk]);

  if (reloading) return <p className="p-6 text-sm text-ink2">Updating Helix to the latest version…</p>;

  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Unknown error';

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-start gap-3 px-6 py-16">
      <p className="eyebrow text-fail">{chunk ? 'Helix needs a refresh' : 'Something went wrong on this page'}</p>
      <h1 className="font-display text-xl font-medium text-ink">
        {chunk ? 'A part of the app did not load.' : 'This page could not be displayed.'}
      </h1>
      <p className="text-sm text-ink2">
        {chunk
          ? 'The app was updated or reconnected while this tab was open. Reloading usually fixes it.'
          : 'Your work is saved. Try again, or go back to Projects.'}
      </p>
      <div className="flex gap-2">
        <Button variant="primary" onClick={() => { sessionStorage.removeItem(RELOAD_FLAG); window.location.reload(); }}>
          Reload
        </Button>
        <Button variant="secondary" onClick={() => { window.location.assign('/projects'); }}>
          Go to Projects
        </Button>
      </div>
      <details className="mt-2 text-xs text-ink3">
        <summary className="cursor-pointer">Technical details</summary>
        <code className="mono mt-1 block break-all">{detail}</code>
      </details>
    </div>
  );
}
