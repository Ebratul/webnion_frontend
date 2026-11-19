'use client';

import { ChevronDown, RotateCcw, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ADMIN_LOGIN_PATH } from '@/lib/admin/constants';
import { PLAIN_TEXT, RICH_TEXT, TEXT_GROUPS, textLabel } from '@/lib/admin/textGroups';
import { RichText } from '../ui/RichText';
import type { FlatText, TextOverrides } from '@/lib/siteText';
import { inputClass } from './fields';
import { cardClass, SaveBar } from './ui';

type Language = 'en' | 'bn';
const FORMAT_HELP_ID = 'text-format-help';
const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'bn', label: 'বাংলা' },
];

interface TextEditorProps {
  defaults: Record<Language, FlatText>;
  saved: Record<Language, TextOverrides>;
  initialGroup?: string;
  // Opened from the admin search: start with these words already searched
  initialQuery?: string;
}

const startingValues = (defaults: FlatText, saved: TextOverrides) => Object.fromEntries(Object.entries(defaults).map(([path, value]) => [path, saved[path] ?? String(value)]));

// Rows only render when their group is open or matches a search: the whole site is several hundred fields
export const TextEditor = ({ defaults, saved, initialGroup, initialQuery }: TextEditorProps) => {
  const router = useRouter();
  const [values, setValues] = useState<Record<Language, Record<string, string>>>(() => ({ en: startingValues(defaults.en, saved.en), bn: startingValues(defaults.bn, saved.bn) }));
  const [open, setOpen] = useState<string | null>(initialGroup && TEXT_GROUPS.some((group) => group.key === initialGroup) ? initialGroup : 'hero');
  const [query, setQuery] = useState(initialQuery?.slice(0, 200) ?? '');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const paths = useMemo(() => Object.keys(defaults.en), [defaults.en]);

  // Opened from the Homepage screen: bring that section into view
  useEffect(() => {
    if (initialGroup) document.getElementById(`text-group-${initialGroup}`)?.scrollIntoView({ block: 'start' });
  }, [initialGroup]);
  const isChanged = (code: Language, path: string) => values[code][path] !== String(defaults[code][path]);
  const groupPaths = (key: string) => paths.filter((path) => path.split('.')[0] === key);

  const needle = query.trim().toLowerCase();
  const matches = (path: string) =>
    !needle || textLabel(path).toLowerCase().includes(needle) || values.en[path]?.toLowerCase().includes(needle) || values.bn[path]?.toLowerCase().includes(needle);

  const setValue = (code: Language, path: string, value: string) => {
    setDone(false);
    setError(null);
    setValues((current) => ({ ...current, [code]: { ...current[code], [path]: value } }));
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setDone(false);

    // Only what differs from the built-in text is stored. An emptied box goes back to it.
    // Saved text this screen does not show (it is edited on another screen) is kept as it is
    const collect = (code: Language) => ({
      ...Object.fromEntries(Object.entries(saved[code]).filter(([path]) => !(path in defaults[code]))),
      ...Object.fromEntries(paths.flatMap((path) => {
        const value = values[code][path]?.trim();
        return value && value !== String(defaults[code][path]) ? [[path, value]] : [];
      })),
    });

    try {
      const response = await fetch('/api/admin/site-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: { en: collect('en'), bn: collect('bn') } }),
      });
      if (response.status === 401) {
        router.push(ADMIN_LOGIN_PATH);
        return;
      }
      if (!response.ok) {
        const body: { message?: string } = await response.json().catch(() => ({}));
        setError(body.message ?? 'Could not save. Please try again.');
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const renderRow = (path: string) => (
    <div key={path} className="py-5 first:pt-0 last:pb-0">
      <p className="mb-2.5 text-sm font-medium">{textLabel(path)}</p>
      <div className="grid gap-4 md:grid-cols-2">
        {LANGUAGES.map(({ code, label }) => {
          const id = `${code}-${path}`;
          const value = values[code][path] ?? '';
          const rich = !PLAIN_TEXT.test(path);
          const roomy = RICH_TEXT.test(path);
          const long = roomy || String(defaults[code][path]).length > 70;
          const formatted = rich && /[<\n]/.test(value);
          return (
            <div key={code}>
              <div className="mb-1.5 flex min-h-6 items-center justify-between gap-2">
                <label htmlFor={id} className="text-xs text-muted">{label}</label>
                {isChanged(code, path) && (
                  <button type="button" onClick={() => setValue(code, path, String(defaults[code][path]))} className="inline-flex min-h-6 items-center gap-1 text-xs text-accent transition-colors duration-200 hover:text-white">
                    <RotateCcw aria-hidden className="size-3" />
                    Original
                  </button>
                )}
              </div>
              {long ? (
                <textarea id={id} lang={code} rows={Math.min(Math.ceil(value.length / 55) + 1, 7)} value={value} onChange={(event) => setValue(code, path, event.target.value)} aria-describedby={rich ? FORMAT_HELP_ID : undefined} className={inputClass} />
              ) : (
                <input id={id} lang={code} value={value} onChange={(event) => setValue(code, path, event.target.value)} aria-describedby={rich ? FORMAT_HELP_ID : undefined} className={inputClass} />
              )}
              {!rich && <p className="mt-1.5 text-[0.7rem] text-muted">Plain text: formatting is removed here.</p>}
              {formatted && (
                <div lang={code} className="mt-2 rounded-lg border border-dashed border-line bg-white/[0.03] px-3 py-2 text-sm leading-relaxed text-fg/80">
                  <span className="mb-1 block text-[0.65rem] font-semibold uppercase tracking-wider text-muted">Preview</span>
                  <RichText text={value} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="pb-24">
      <div className="relative mb-5 sm:max-w-sm">
        <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search any text on the website" aria-label="Search website text" className={`${inputClass} pl-10`} />
      </div>

      <div id={FORMAT_HELP_ID} className={`mb-5 px-5 py-4 text-xs leading-relaxed text-muted sm:px-7 ${cardClass}`}>
        <p className="mb-2 text-sm font-semibold text-fg">Formatting</p>
        Any text can use <code className="text-accent">&lt;br&gt;</code> (or Enter in a large box) for a new line,{' '}
        <code className="text-accent">&lt;b&gt;bold&lt;/b&gt;</code>, <code className="text-accent">&lt;i&gt;italic&lt;/i&gt;</code>,{' '}
        <code className="text-accent">&lt;u&gt;underline&lt;/u&gt;</code>, <code className="text-accent">&lt;small&gt;smaller&lt;/small&gt;</code> and{' '}
        <code className="text-accent">&lt;span style=&quot;color:#8224E3&quot;&gt;a colour&lt;/span&gt;</code>. A preview shows under the box. Other tags
        are shown exactly as typed.
      </div>

      <div className="space-y-3">
        {TEXT_GROUPS.map((group) => {
          const rows = groupPaths(group.key).filter(matches);
          if (rows.length === 0) return null;
          const changed = groupPaths(group.key).filter((path) => isChanged('en', path) || isChanged('bn', path)).length;
          const expanded = needle ? true : open === group.key;

          return (
            <section key={group.key} id={`text-group-${group.key}`} className={`scroll-mt-6 overflow-hidden transition-colors duration-200 hover:border-accent/40 ${cardClass}`}>
              <h2>
                <button type="button" aria-expanded={expanded} disabled={Boolean(needle)} onClick={() => setOpen(expanded ? null : group.key)} className="flex min-h-[4.5rem] w-full items-center gap-4 px-5 py-4 text-left sm:px-7">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{group.label}</span>
                    <span className="mt-0.5 block text-xs text-muted">{group.hint}</span>
                  </span>
                  {changed > 0 && <span className="shrink-0 rounded-full bg-tint px-2.5 py-0.5 text-[0.6875rem] font-semibold text-accent">{changed} edited</span>}
                  <ChevronDown aria-hidden className={`size-4 shrink-0 text-muted transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
                </button>
              </h2>
              {expanded && <div className="divide-y divide-line border-t border-line px-5 py-5 sm:px-7 sm:py-6">{rows.map(renderRow)}</div>}
            </section>
          );
        })}
      </div>

      <SaveBar saving={saving} saved={done} error={error} label="Save Text" />
    </form>
  );
};
