'use client';

import { AlertTriangle, ImagePlus, Loader2, Square } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ADMIN_LOGIN_PATH } from '@/lib/admin/constants';
import { cardClass, primaryButton, quietButton } from './ui';

const STUDIO = '/api/admin/ai/studio';

class StopError extends Error {}

const send = async <T,>(path: string, method = 'POST', body?: unknown): Promise<{ ok: boolean; status: number; data?: T; message: string }> => {
  const response = await fetch(`${STUDIO}${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (response.status === 401) {
    window.location.href = ADMIN_LOGIN_PATH;
    throw new StopError('Signed out');
  }
  const json: { data?: T; message?: string } = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data: json.data, message: json.message ?? 'Something went wrong. Please try again.' };
};

export interface RemakeResult {
  made: number;
  total: number;
  // Why it stopped early, such as the day's picture limit
  error?: string;
}

// New pictures for a post already written: the API plans them in today's art direction (backend replanPictures), then
// each is made in its own request, so none runs into the five-minute limit. A single picture that fails is skipped; a
// limit or a setup problem stops the rest.
export const remakePictures = async (postId: string, onStep: (picture: number, total: number) => void, stopped: () => boolean = () => false): Promise<RemakeResult> => {
  const plan = await send<{ pictures: number }>(`/posts/${postId}/pictures/plan`);
  if (!plan.ok || !plan.data) return { made: 0, total: 0, error: plan.message };
  const total = plan.data.pictures;
  let made = 0;
  for (let index = 0; index < total; index += 1) {
    if (stopped()) return { made, total, error: 'Stopped.' };
    onStep(index + 1, total);
    const result = await send(`/posts/${postId}/picture`, 'POST', { index });
    if (result.ok) made += 1;
    else if ([400, 403, 429].includes(result.status)) return { made, total, error: result.message };
  }
  return { made, total };
};

// In the post editor, under the cover: makes every picture of this post again
export const RemakePicturesButton = ({ postId, blocked }: { postId: string; blocked?: string }) => {
  const [step, setStep] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async () => {
    if (!window.confirm('Make new pictures for this post with AI? The cover and the pictures in the article are replaced.')) return;
    setMessage(null);
    setStep('Planning the pictures…');
    try {
      const result = await remakePictures(postId, (picture, total) => setStep(`Making picture ${picture} of ${total}…`));
      if (result.made > 0 && !result.error) {
        setStep('Done. Loading the new pictures…');
        window.location.reload();
        return;
      }
      setMessage({ ok: false, text: result.error ?? 'No picture could be made. Please try again.' });
      if (result.made > 0) window.location.reload();
    } catch (error) {
      if (!(error instanceof StopError)) setMessage({ ok: false, text: (error as Error).message });
    }
    setStep(null);
  };

  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
      <button type="button" onClick={run} disabled={Boolean(step) || Boolean(blocked)} title={blocked} className={`${quietButton} disabled:opacity-50`}>
        {step ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <ImagePlus aria-hidden className="size-4" />}
        Make new pictures with AI
      </button>
      <p role="status" className={`min-w-0 flex-1 text-xs ${message && !message.ok ? 'text-red-300' : 'text-muted'}`}>
        {step ?? message?.text ?? blocked ?? 'A new cover with its headline and new pictures in the article, about a minute each.'}
      </p>
    </div>
  );
};

interface MissingPost {
  id: string;
  title: string;
  status: string;
  missing: number;
}

// On the Insights list: posts whose pictures are missing (their files are gone), with one button to make them all again
export const MissingPictures = () => {
  const router = useRouter();
  const [posts, setPosts] = useState<MissingPost[] | null>(null);
  const [step, setStep] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const stop = useRef(false);

  const load = useCallback(async () => {
    const result = await send<MissingPost[]>('/pictures/missing', 'GET').catch(() => null);
    setPosts(result?.ok ? (result.data ?? []) : []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!posts?.length && !message) return null;

  const run = async () => {
    if (!posts?.length || !window.confirm(`Make new pictures with AI for ${posts.length} post${posts.length > 1 ? 's' : ''}? Each takes a few minutes. Keep this page open.`)) return;
    stop.current = false;
    setMessage(null);
    let done = 0;
    let made = 0;
    try {
      for (const [number, post] of posts.entries()) {
        if (stop.current) break;
        const name = post.title || 'Untitled post';
        setStep(`Post ${number + 1} of ${posts.length}: planning “${name}”`);
        const result = await remakePictures(
          post.id,
          (picture, total) => setStep(`Post ${number + 1} of ${posts.length}: picture ${picture} of ${total} for “${name}”`),
          () => stop.current,
        );
        made += result.made;
        if (result.error) {
          setMessage({ ok: false, text: `${done} post${done === 1 ? '' : 's'} finished, ${made} picture${made === 1 ? '' : 's'} made. Stopped at “${name}”: ${result.error}` });
          break;
        }
        done += 1;
      }
      if (done === posts.length) setMessage({ ok: true, text: `New pictures made for ${done} post${done === 1 ? '' : 's'} (${made} pictures).` });
    } catch (error) {
      if (!(error instanceof StopError)) setMessage({ ok: false, text: (error as Error).message });
    }
    setStep(null);
    router.refresh();
    await load();
  };

  return (
    <section aria-labelledby="missing-pictures" className={`mb-5 border-amber-400/40 px-5 py-4 sm:px-7 ${cardClass}`}>
      <div className="flex flex-wrap items-center gap-3">
        <AlertTriangle aria-hidden className="size-4 shrink-0 text-amber-300" />
        <div className="min-w-0 flex-1">
          <h2 id="missing-pictures" className="text-sm font-semibold">
            {posts?.length ? `${posts.length} post${posts.length > 1 ? 's have' : ' has'} missing pictures` : 'Pictures'}
          </h2>
          {posts?.length ? (
            <p className="mt-0.5 text-xs text-muted">
              Their picture files are no longer on the server. AI can make a new cover with its headline and new pictures for
              each, about {posts.reduce((sum, post) => sum + Math.max(post.missing, 1), 0)} in all, counted in AI Settings&apos;
              daily picture limit.
            </p>
          ) : null}
        </div>
        {step ? (
          <button type="button" onClick={() => (stop.current = true)} className={quietButton}>
            <Square aria-hidden className="size-3.5" />
            Stop after this picture
          </button>
        ) : posts?.length ? (
          <button type="button" onClick={run} className={primaryButton}>
            <ImagePlus aria-hidden className="size-4" />
            Make new pictures with AI
          </button>
        ) : null}
      </div>
      {(step || message) && (
        <p role="status" className={`mt-3 flex items-center gap-2 text-xs ${message && !message.ok ? 'text-red-300' : message?.ok ? 'text-emerald-300' : 'text-muted'}`}>
          {step && <Loader2 aria-hidden className="size-3.5 shrink-0 animate-spin" />}
          {step ?? message?.text}
        </p>
      )}
    </section>
  );
};
