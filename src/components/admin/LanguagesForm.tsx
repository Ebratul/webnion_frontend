'use client';

import { ExternalLink } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ADMIN_LOGIN_PATH } from '@/lib/admin/constants';
import { customPageKey, LANGUAGE_PAGES, PAGE_LANGUAGE_CHOICES, type PageLanguage, type PageLanguages } from '@/lib/pageLanguages';
import { cardClass, SaveBar } from './ui';

interface LanguagesFormProps {
  saved: PageLanguages;
  // Custom pages from Website → Pages
  customPages: { slug: string; title: string }[];
}

interface Row {
  key: string;
  label: string;
  detail?: string;
  path: string;
}

const describe = (language: PageLanguage) =>
  language === 'en'
    ? 'Opens in English. Visitors can switch to Bangla with the language button.'
    : language === 'bn'
      ? 'Opens in Bangla. Visitors can switch to English with the language button.'
      : 'Opens in the language of the address or the visitor’s browser.';

// The language each page opens in: Bangla, English or Auto. Every page keeps the language button. Detail pages follow
// their list page.
export const LanguagesForm = ({ saved, customPages }: LanguagesFormProps) => {
  const router = useRouter();
  const rows: Row[] = [
    ...LANGUAGE_PAGES.map((page) => ({ key: page.key, label: page.label, detail: 'detail' in page ? page.detail : undefined, path: page.path })),
    ...customPages.map((page) => ({ key: customPageKey(page.slug), label: page.title, detail: 'custom page', path: `/${page.slug}` })),
  ];
  const [values, setValues] = useState<PageLanguages>(() => Object.fromEntries(rows.map((row) => [row.key, saved[row.key] ?? 'both'])));
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = (next: PageLanguages) => {
    setValues(next);
    setDone(false);
    setError(null);
  };
  const setAll = (language: PageLanguage) => change(Object.fromEntries(rows.map((row) => [row.key, language])));

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    // Auto is the default, so only pages set to Bangla or English are stored
    const languages = Object.fromEntries(Object.entries(values).filter(([, language]) => language !== 'both'));
    try {
      const response = await fetch('/api/admin/site-settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ languages }) });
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

  return (
    <form onSubmit={onSubmit} className="pb-24">
      <div className={`mb-5 flex flex-wrap items-center gap-3 px-5 py-4 sm:px-7 ${cardClass}`}>
        <p className="mr-auto text-sm text-muted">Every page at once:</p>
        {PAGE_LANGUAGE_CHOICES.map((choice) => {
          const active = rows.every((row) => (values[row.key] ?? 'both') === choice.value);
          return (
            <button key={choice.value} type="button" aria-pressed={active} onClick={() => setAll(choice.value)} className={`inline-flex min-h-9 items-center rounded-full border px-4 text-xs font-medium transition-colors duration-200 ${active ? 'border-primary bg-primary text-white' : 'border-line hover:border-accent hover:text-accent'}`}>
              {choice.all}
            </button>
          );
        })}
      </div>

      <ul className={`divide-y divide-line ${cardClass}`}>
        {rows.map((row) => {
          const value = values[row.key] ?? 'both';
          const locale = value === 'both' ? 'en' : value;
          return (
            <li key={row.key} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 sm:px-7">
              <div className="min-w-0 flex-1 basis-60">
                <p className="text-sm font-medium">
                  {row.label}
                  {row.detail && <span className="font-normal text-muted"> {row.detail}</span>}
                </p>
                <p className="mt-0.5 text-xs text-muted">{describe(value)}</p>
              </div>
              <div role="radiogroup" aria-label={`${row.label} language`} className="inline-flex rounded-full border border-line bg-white/[0.03] p-1">
                {PAGE_LANGUAGE_CHOICES.map((choice) => {
                  const selected = value === choice.value;
                  return (
                    <button
                      key={choice.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => change({ ...values, [row.key]: choice.value })}
                      className={`min-h-8 rounded-full px-3.5 text-xs font-medium transition-colors duration-200 ${selected ? 'bg-primary text-white' : 'text-muted hover:text-fg'}`}
                    >
                      {choice.label}
                    </button>
                  );
                })}
              </div>
              <a href={`/${locale}${row.path}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${row.label}`} className="grid size-8 place-items-center rounded-full text-muted transition-colors duration-200 hover:text-accent">
                <ExternalLink aria-hidden className="size-4" />
              </a>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 px-1 text-xs leading-relaxed text-muted">
        Every page keeps the language button. A visitor who presses it keeps the language they chose on every page; the
        setting above is what everyone else sees first. Search engines index both languages.
      </p>

      <SaveBar saving={saving} saved={done} error={error} label="Save Languages" note={<p className="text-xs text-muted">Changes reach the website within half a minute.</p>} />
    </form>
  );
};
