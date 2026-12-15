'use client';

import { AlertTriangle, ArrowDown, ArrowUp, CalendarClock, Check, ExternalLink, Loader2, Pencil, Plus, RotateCcw, Send, Sparkles, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { ADMIN_LOGIN_PATH } from '@/lib/admin/constants';
import type { LocalizedValue } from '@/lib/admin/resources';
import { useBlogCategories } from './BlogPostForm';
import { CategoryPicker } from './CategoryPicker';
import { inputClass, labelClass } from './fields';
import { cardClass, cardPadding, primaryButton, quietButton } from './ui';

export interface AutoPostSettings {
  enabled: boolean;
  intervalHours: number;
  length: 'short' | 'medium' | 'long';
  pictures: number;
  nextRunAt: string | null;
  lastRunAt: string | null;
  lastError: string | null;
}

export interface Topic {
  id: string;
  topic: string;
  category: LocalizedValue | null;
  selected: boolean;
  status: 'waiting' | 'running' | 'done' | 'failed';
  error: string | null;
  doneAt: string | null;
  post: { id: string; slug: string; title: string; status: string } | null;
}

export interface AutoPostOverview {
  settings: AutoPostSettings;
  topics: Topic[];
  ready: { writing: boolean; pictures: boolean; maxPictures: number; postsPerDay: number };
  timer: boolean;
}

const INTERVALS = [1, 2, 3, 4, 6, 8, 12, 24, 48, 72, 168];
const intervalLabel = (hours: number) => (hours === 168 ? 'Once a week' : hours >= 24 ? `Every ${hours / 24} day${hours > 24 ? 's' : ''}` : `Every ${hours} hour${hours > 1 ? 's' : ''}`);

const STATUS: Record<Topic['status'], { label: string; className: string }> = {
  waiting: { label: 'Waiting', className: 'bg-white/[0.06] text-muted' },
  running: { label: 'Writing now', className: 'bg-primary/20 text-accent' },
  done: { label: 'Published', className: 'bg-emerald-500/15 text-emerald-300' },
  failed: { label: 'Failed', className: 'bg-red-500/15 text-red-300' },
};

const when = (iso: string | null) => {
  if (!iso) return '';
  const date = new Date(iso);
  const minutes = Math.round((date.getTime() - Date.now()) / 60_000);
  const clock = date.toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  if (minutes <= 1) return 'within a minute';
  if (minutes < 60) return `in ${minutes} min (${clock})`;
  const hours = Math.floor(minutes / 60);
  return `in ${hours} h ${minutes % 60} min (${clock})`;
};

// When the last waiting topic will be posted, such as "Fri 14:00"
const lastPost = (next: string | null, count: number, hours: number) => {
  const start = next ? Math.max(new Date(next).getTime(), Date.now()) : Date.now();
  return new Date(start + (count - 1) * hours * 3_600_000).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

// Website → AI → Auto Posting: the topics list and the schedule. The API writes, illustrates, translates and publishes one
// ticked topic at a time, the chosen number of hours apart (module/ai/ai.autopost.ts in the backend).
export const AutoPosting = ({ initial }: { initial: AutoPostOverview }) => {
  const router = useRouter();
  const id = useId();
  const known = useBlogCategories();
  const [data, setData] = useState(initial);
  const [schedule, setSchedule] = useState(() => ({ ...initial.settings }));
  const [newTopics, setNewTopics] = useState('');
  const [newCategory, setNewCategory] = useState<LocalizedValue>({ en: '', bn: '' });
  const [editing, setEditing] = useState<{ id: string; topic: string; category: LocalizedValue } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const call = useCallback(
    async <T,>(path: string, method: string, body?: unknown): Promise<T | null> => {
      const response = await fetch(`/api/admin/ai/autopost${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
      if (response.status === 401) {
        router.push(ADMIN_LOGIN_PATH);
        return null;
      }
      const json: { data?: T; message?: string } = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.message ?? 'Could not save. Please try again.');
      return json.data ?? null;
    },
    [router],
  );

  const refresh = useCallback(async () => {
    const next = await call<AutoPostOverview>('', 'GET').catch(() => null);
    if (next) setData(next);
  }, [call]);

  // While a post is being written, or one is due soon, the list keeps itself up to date
  const running = data.topics.some((topic) => topic.status === 'running');
  useEffect(() => {
    if (!data.settings.enabled && !running) return;
    const timer = window.setInterval(refresh, running ? 15_000 : 60_000);
    return () => window.clearInterval(timer);
  }, [data.settings.enabled, running, refresh]);

  const act = async (key: string, work: () => Promise<void>, done?: string) => {
    setBusy(key);
    setMessage(null);
    try {
      await work();
      if (done) setMessage({ ok: true, text: done });
    } catch (error) {
      setMessage({ ok: false, text: (error as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const saveSchedule = (patch: Partial<AutoPostSettings>) =>
    act(
      'schedule',
      async () => {
        const settings = await call<AutoPostSettings>('/settings', 'PATCH', patch);
        if (settings) {
          setSchedule(settings);
          setData((current) => ({ ...current, settings }));
        }
      },
      patch.enabled === true ? 'Auto Posting is on. The first ticked topic is written within a minute.' : patch.enabled === false ? 'Auto Posting is off.' : 'Schedule saved.',
    );

  // Post now: the next ticked topic is written and published at once, whether the schedule is on or off
  const postNow = () => {
    const next = data.topics.find((topic) => topic.selected && topic.status === 'waiting');
    if (!next || !window.confirm(`Write and publish "${next.topic}" now? It takes a few minutes.`)) return;
    void act(
      'now',
      async () => {
        const overview = await call<AutoPostOverview>('/run', 'POST');
        if (overview) setData(overview);
      },
      data.settings.enabled ? 'Writing the post now. The next scheduled post moves to an interval after this one.' : 'Writing the post now. It is published in a few minutes.',
    );
  };

  const lines = useMemo(() => newTopics.split('\n').map((line) => line.trim()).filter((line) => line.length >= 3), [newTopics]);
  const addTopics = () =>
    act(
      'add',
      async () => {
        const category = newCategory.en.trim() ? { en: newCategory.en.trim(), bn: newCategory.bn.trim() } : null;
        const topics = await call<Topic[]>('/topics', 'POST', { topics: lines.slice(0, 200).map((topic) => ({ topic: topic.slice(0, 300), category })) });
        if (topics) setData((current) => ({ ...current, topics }));
        setNewTopics('');
      },
      `${lines.length} topic${lines.length > 1 ? 's' : ''} added and ticked.`,
    );

  const replace = (topic: Topic) => setData((current) => ({ ...current, topics: current.topics.map((item) => (item.id === topic.id ? { ...item, ...topic } : item)) }));
  const patchTopic = (topic: Topic, body: Record<string, unknown>) =>
    act(topic.id, async () => {
      const saved = await call<Topic>(`/topics/${topic.id}`, 'PATCH', body);
      if (saved) replace(saved);
      await refresh();
    });
  const removeTopic = (topic: Topic) => {
    if (!window.confirm(`Delete the topic "${topic.topic}"? A post already written for it stays.`)) return;
    void act(topic.id, async () => {
      await call(`/topics/${topic.id}`, 'DELETE');
      setData((current) => ({ ...current, topics: current.topics.filter((item) => item.id !== topic.id) }));
    });
  };
  const move = (index: number, by: number) => {
    const order = data.topics.map((topic) => topic.id);
    const [moved] = order.splice(index, 1);
    order.splice(index + by, 0, moved!);
    void act('order', async () => {
      const topics = await call<Topic[]>('/topics/order', 'POST', { ids: order });
      if (topics) setData((current) => ({ ...current, topics }));
    });
  };
  const selectAll = (selected: boolean) => {
    const ids = data.topics.filter((topic) => topic.status === 'waiting' || topic.status === 'failed').map((topic) => topic.id);
    if (ids.length === 0) return;
    void act('select', async () => {
      const topics = await call<Topic[]>('/topics/select', 'POST', { ids, selected });
      if (topics) setData((current) => ({ ...current, topics }));
    });
  };

  const queued = data.topics.filter((topic) => topic.selected && topic.status === 'waiting').length;
  const published = data.topics.filter((topic) => topic.status === 'done').length;
  const failed = data.topics.filter((topic) => topic.status === 'failed').length;
  const { settings, ready } = data;
  const changed = schedule.intervalHours !== settings.intervalHours || schedule.length !== settings.length || schedule.pictures !== settings.pictures;

  const status = running
    ? 'Writing a post now. It takes a few minutes: article, pictures, then Bangla, then it is published.'
    : !settings.enabled
      ? 'Off. Turn it on to start posting the ticked topics, or press Post now for one.'
      : queued === 0
        ? 'On, but no ticked topics are waiting. Add or tick topics below and the next one is posted within a minute.'
        : `On. Next post ${when(settings.nextRunAt) || 'within a minute'}, then ${intervalLabel(settings.intervalHours).toLowerCase()}. ${queued} topic${queued > 1 ? 's' : ''} waiting${queued > 1 ? `, enough until about ${lastPost(settings.nextRunAt, queued, settings.intervalHours)}` : ''}.`;

  return (
    <div className="space-y-5 pb-16">
      {!ready.writing && (
        <div className={`flex flex-wrap items-center gap-3 border-amber-400/40 px-5 py-4 text-sm sm:px-7 ${cardClass}`}>
          <AlertTriangle aria-hidden className="size-4 shrink-0 text-amber-300" />
          <p className="min-w-0 flex-1">The blog writer needs a writing model. Set it up first, then Auto Posting can write.</p>
          <Link href="/admin/ai-settings" className={quietButton}>AI Settings</Link>
        </div>
      )}

      {message && (
        <p role={message.ok ? 'status' : 'alert'} className={`rounded-xl border px-4 py-3 text-sm ${message.ok ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-red-500/30 bg-red-500/10 text-red-200'}`}>
          {message.text}
        </p>
      )}

      <section aria-labelledby={`${id}-schedule`} className={`${cardClass} ${cardPadding}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-xl">
            <h2 id={`${id}-schedule`} className="flex items-center gap-2 text-base font-semibold">
              <CalendarClock aria-hidden className="size-4 text-accent" />
              Schedule
            </h2>
            <p role="status" className="mt-1.5 text-sm text-muted">{status}</p>
            {settings.lastError && settings.enabled && <p className="mt-2 text-xs text-red-300">Last problem: {settings.lastError}</p>}
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.enabled}
            disabled={busy === 'schedule' || (!settings.enabled && !ready.writing)}
            onClick={() => saveSchedule({ enabled: !settings.enabled })}
            className={`inline-flex min-h-11 items-center gap-3 rounded-full border px-4 text-sm font-semibold transition-colors duration-200 disabled:opacity-50 ${settings.enabled ? 'border-primary bg-primary text-white' : 'border-line hover:border-accent'}`}
          >
            <span aria-hidden className={`relative h-5 w-9 rounded-full transition-colors duration-200 ${settings.enabled ? 'bg-white/30' : 'bg-white/15'}`}>
              <span className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-white transition-transform duration-200 ${settings.enabled ? 'translate-x-4' : ''}`} />
            </span>
            {settings.enabled ? 'Auto Posting on' : 'Auto Posting off'}
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor={`${id}-interval`} className={labelClass}>How often</label>
            <select id={`${id}-interval`} value={schedule.intervalHours} onChange={(event) => setSchedule({ ...schedule, intervalHours: Number(event.target.value) })} className={`${inputClass} mt-1.5`}>
              {INTERVALS.map((hours) => <option key={hours} value={hours}>{intervalLabel(hours)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${id}-length`} className={labelClass}>Article length</label>
            <select id={`${id}-length`} value={schedule.length} onChange={(event) => setSchedule({ ...schedule, length: event.target.value as AutoPostSettings['length'] })} className={`${inputClass} mt-1.5`}>
              <option value="short">Short (~700 words)</option>
              <option value="medium">Medium (~1200 words)</option>
              <option value="long">Long (~2000 words)</option>
            </select>
          </div>
          <div>
            <label htmlFor={`${id}-pictures`} className={labelClass}>Pictures per post</label>
            <select id={`${id}-pictures`} value={Math.min(schedule.pictures, ready.maxPictures)} disabled={!ready.pictures} onChange={(event) => setSchedule({ ...schedule, pictures: Number(event.target.value) })} className={`${inputClass} mt-1.5`}>
              {Array.from({ length: ready.maxPictures + 1 }, (_, count) => (
                <option key={count} value={count}>{count === 0 ? 'No pictures' : count === 1 ? 'Cover only' : `Cover and ${count - 1} more`}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setSchedule((current) => ({ ...current, length: "short", pictures: 0 }))} className={quietButton}>Economy preset (text only)</button>
          <button type="button" disabled={!changed || busy === 'schedule'} onClick={() => saveSchedule({ intervalHours: schedule.intervalHours, length: schedule.length, pictures: schedule.pictures })} className={primaryButton}>
            {busy === 'schedule' ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Check aria-hidden className="size-4" />}
            Save schedule
          </button>
          <button
            type="button"
            disabled={busy === 'now' || running || !ready.writing || !data.topics.some((topic) => topic.selected && topic.status === 'waiting')}
            onClick={postNow}
            title={running ? 'A post is being written right now' : undefined}
            className={quietButton}
          >
            {busy === 'now' ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Send aria-hidden className="size-4" />}
            Post now
          </button>
          <p className="text-xs text-muted">
            Each post is written in English, illustrated, translated into Bangla and published on its own. At most {ready.postsPerDay} a day (AI Settings).
            {!data.timer && ' This server needs GET /api/v1/ai/autopost/cron called every few minutes.'}
          </p>
        </div>
      </section>

      <section aria-labelledby={`${id}-add`} className={`${cardClass} ${cardPadding}`}>
        <h2 id={`${id}-add`} className="flex items-center gap-2 text-base font-semibold">
          <Plus aria-hidden className="size-4 text-accent" />
          Add topics
        </h2>
        <p className="mt-1.5 text-sm text-muted">One topic per line, as many as you like. They are added to the end of the list, ticked.</p>
        <label htmlFor={`${id}-topics`} className="sr-only">Topics, one per line</label>
        <textarea
          id={`${id}-topics`}
          rows={6}
          value={newTopics}
          onChange={(event) => setNewTopics(event.target.value)}
          placeholder={'How cash on delivery helps small shops sell online\nWhy a fast website brings more customers\nA simple SEO checklist for local businesses'}
          className={`${inputClass} mt-3`}
        />
        <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <label htmlFor={`${id}-category`} className={labelClass}>Category for these topics</label>
            <CategoryPicker id={`${id}-category`} value={newCategory} onChange={setNewCategory} known={known} emptyLabel="Let the AI choose for each post" className="mt-1.5" />
          </div>
          <button type="button" disabled={lines.length === 0 || busy === 'add'} onClick={addTopics} className={primaryButton}>
            {busy === 'add' ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Plus aria-hidden className="size-4" />}
            Add {lines.length > 0 ? lines.length : ''} topic{lines.length === 1 ? '' : 's'}
          </button>
        </div>
      </section>

      <section aria-labelledby={`${id}-list`} className={cardClass}>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4 sm:px-7">
          <div className="mr-auto min-w-0">
            <h2 id={`${id}-list`} className="flex items-center gap-2 text-base font-semibold">
              <Sparkles aria-hidden className="size-4 text-accent" />
              Topics
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {data.topics.length} in the list · {queued} ticked and waiting · {published} published{failed ? ` · ${failed} failed` : ''}. Posted from the top down.
            </p>
          </div>
          <button type="button" onClick={() => selectAll(true)} disabled={busy === 'select'} className={`${quietButton} min-h-9 px-4 text-xs`}>Tick all waiting</button>
          <button type="button" onClick={() => selectAll(false)} disabled={busy === 'select'} className={`${quietButton} min-h-9 px-4 text-xs`}>Untick all</button>
        </div>

        {data.topics.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted sm:px-7">No topics yet. Add a few above and tick the ones to post.</p>
        ) : (
          <ol className="divide-y divide-line">
            {data.topics.map((topic, index) => {
              const status = STATUS[topic.status];
              const locked = topic.status === 'running' || busy === topic.id;
              const isEditing = editing?.id === topic.id;
              return (
                <li key={topic.id} className={`flex flex-wrap items-start gap-x-4 gap-y-3 px-5 py-4 sm:px-7 ${topic.status === 'done' ? 'opacity-75' : ''}`}>
                  <input
                    type="checkbox"
                    checked={topic.selected}
                    disabled={locked || topic.status === 'done'}
                    onChange={(event) => patchTopic(topic, { selected: event.target.checked })}
                    aria-label={`Post "${topic.topic}"`}
                    className="mt-1 size-4 shrink-0 accent-primary"
                  />
                  <span aria-hidden className="mt-0.5 w-6 shrink-0 text-xs tabular-nums text-muted">{index + 1}.</span>
                  <div className="min-w-0 flex-1 basis-64">
                    {isEditing ? (
                      <div className="space-y-2">
                        <input value={editing.topic} maxLength={300} onChange={(event) => setEditing({ ...editing, topic: event.target.value })} aria-label="Topic" className={inputClass} />
                        <CategoryPicker id={`${id}-edit-${topic.id}`} value={editing.category} onChange={(category) => setEditing({ ...editing, category })} known={known} emptyLabel="Let the AI choose" />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={editing.topic.trim().length < 3}
                            onClick={() => {
                              const category = editing.category.en.trim() ? { en: editing.category.en.trim(), bn: editing.category.bn.trim() } : null;
                              void patchTopic(topic, { topic: editing.topic.trim(), category }).then(() => setEditing(null));
                            }}
                            className={`${primaryButton} min-h-9 px-4 text-xs`}
                          >
                            <Check aria-hidden className="size-3.5" />
                            Save
                          </button>
                          <button type="button" onClick={() => setEditing(null)} className={`${quietButton} min-h-9 px-4 text-xs`}>
                            <X aria-hidden className="size-3.5" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-medium">{topic.topic}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium ${status.className}`}>
                            {topic.status === 'running' && <Loader2 aria-hidden className="size-3 animate-spin" />}
                            {status.label}
                          </span>
                          <span>{topic.category?.en ? `${topic.category.en}${topic.category.bn ? ` · ${topic.category.bn}` : ''}` : 'Category: AI picks'}</span>
                          {topic.post && (
                            <Link href={topic.post.status === 'PUBLISHED' ? `/en/insights/${topic.post.slug}` : `/admin/blog-posts/${topic.post.id}`} target={topic.post.status === 'PUBLISHED' ? '_blank' : undefined} className="inline-flex items-center gap-1 text-accent hover:underline">
                              {topic.post.status === 'PUBLISHED' ? 'View post' : 'Open the draft'}
                              <ExternalLink aria-hidden className="size-3" />
                            </Link>
                          )}
                        </p>
                        {topic.status === 'failed' && topic.error && <p className="mt-1.5 text-xs text-red-300">{topic.error}</p>}
                      </>
                    )}
                  </div>
                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-1">
                      {topic.status === 'failed' && (
                        <button type="button" disabled={locked} onClick={() => patchTopic(topic, { status: 'waiting', selected: true })} className={`${quietButton} min-h-9 px-3 text-xs`}>
                          <RotateCcw aria-hidden className="size-3.5" />
                          Try again
                        </button>
                      )}
                      <button type="button" disabled={index === 0 || busy === 'order'} onClick={() => move(index, -1)} aria-label="Move up" className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.06] hover:text-fg disabled:opacity-30">
                        <ArrowUp aria-hidden className="size-4" />
                      </button>
                      <button type="button" disabled={index === data.topics.length - 1 || busy === 'order'} onClick={() => move(index, 1)} aria-label="Move down" className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.06] hover:text-fg disabled:opacity-30">
                        <ArrowDown aria-hidden className="size-4" />
                      </button>
                      <button type="button" disabled={locked || topic.status === 'done'} onClick={() => setEditing({ id: topic.id, topic: topic.topic, category: topic.category ?? { en: '', bn: '' } })} aria-label={`Edit "${topic.topic}"`} className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.06] hover:text-fg disabled:opacity-30">
                        <Pencil aria-hidden className="size-4" />
                      </button>
                      <button type="button" disabled={locked} onClick={() => removeTopic(topic)} aria-label={`Delete "${topic.topic}"`} className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-red-500/10 hover:text-red-300 disabled:opacity-30">
                        <Trash2 aria-hidden className="size-4" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
};
