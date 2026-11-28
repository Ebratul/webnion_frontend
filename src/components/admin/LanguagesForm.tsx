'use client';

import { ExternalLink } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/config';
import { ADMIN_LOGIN_PATH } from '@/lib/admin/constants';
import { customPageKey, LANGUAGE_PAGES, readSetting, writeSetting, type PageLanguageSetting, type PageLanguages } from '@/lib/pageLanguages';
import { cardClass, SaveBar } from './ui';

interface LanguagesFormProps {
  saved: PageLanguages;
  // Custom pages from Website → Pages
  // language: a page written in one language is fixed to it on the page itself (Website → Pages → Language)
  customPages: { slug: string; title: string; language: 'both' | 'en' | 'bn' }[];
}

interface Row {
  key: string;
  // Set on the custom page itself, so not changed here
  fixed?: Locale;
  label: string;
  detail?: string;
  path: string;
}

type Choice = Locale | 'auto';
const CHOICES: { value: Choice; label: string; all: string }[] = [
  { value: 'bn', label: 'বাংলা', all: 'All Bangla' },
  { value: 'en', label: 'English', all: 'All English' },
  { value: 'auto', label: 'Auto', all: 'All Auto' },
];
const NAMES: Record<Locale, string> = { bn: 'Bangla', en: 'English' };

const describe = ({ button, locale }: PageLanguageSetting) => {
  if (!button) return `${NAMES[locale!]} only. The language button is hidden, and the ${NAMES[locale === 'bn' ? 'en' : 'bn']} address opens this page in ${NAMES[locale!]}.`;
  if (!locale) return 'Stays in the language the visitor is browsing in. The language button switches it.';
  return `Opens in ${NAMES[locale]}. The language button switches this page to ${NAMES[locale === 'bn' ? 'en' : 'bn']}.`;
};

const pill = (active: boolean) =>
  `inline-flex min-h-9 items-center rounded-full border px-4 text-xs font-medium transition-colors duration-200 ${
    active ? 'border-primary bg-primary text-white' : 'border-line hover:border-accent hover:text-accent'
  }`;

// For each page: whether the header shows the Bangla / English button, and its language. With the button, the language
// it opens in (or Auto); without it, the only language it is shown in. Detail pages follow their list page.
export const LanguagesForm = ({ saved, customPages }: LanguagesFormProps) => {
  const router = useRouter();
  const rows: Row[] = [
    ...LANGUAGE_PAGES.map((page) => ({ key: page.key, label: page.label, detail: 'detail' in page ? page.detail : undefined, path: page.path })),
    ...customPages.map((page) => ({
      key: customPageKey(page.slug),
      label: page.title,
      detail: 'custom page',
      path: `/${page.slug}`,
      fixed: page.language === 'en' || page.language === 'bn' ? page.language : undefined,
    })),
  ];
  // The pages this screen sets: custom pages written in one language are set on the page
  const editable = rows.filter((row) => !row.fixed);
  const [settings, setSettings] = useState<Record<string, PageLanguageSetting>>(() => Object.fromEntries(rows.map((row) => [row.key, readSetting(saved[row.key])])));
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const get = (key: string) => settings[key] ?? { button: true, locale: null };
  const update = (change: (key: string, current: PageLanguageSetting) => PageLanguageSetting, keys = editable.map((row) => row.key)) => {
    setSettings((current) => ({ ...current, ...Object.fromEntries(keys.map((key) => [key, change(key, current[key] ?? { button: true, locale: null })])) }));
    setDone(false);
    setError(null);
  };

  // Hiding the button needs a language: the page's own, or English when it was Auto
  const setButton = (button: boolean, keys?: string[]) => update((_, current) => ({ button, locale: button ? current.locale : (current.locale ?? 'en') }), keys);
  // Auto only exists with the button, so pages without it keep their language
  const setChoice = (choice: Choice, keys?: string[]) => update((_, current) => (choice === 'auto' ? (current.button ? { button: true, locale: null } : current) : { ...current, locale: choice }), keys);

  const allButtons = editable.every((row) => get(row.key).button);
  const noButtons = editable.every((row) => !get(row.key).button);
  const allChoice = (choice: Choice) => editable.every((row) => (get(row.key).locale ?? 'auto') === choice);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    // Auto with the button is the default, so only pages that differ from it are stored
    const languages = Object.fromEntries(editable.map((row) => [row.key, writeSetting(get(row.key))]).filter(([, value]) => value !== 'both'));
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
      <div className={`mb-5 divide-y divide-line ${cardClass}`}>
        <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-7">
          <p className="mr-auto text-sm text-muted">Language button on every page:</p>
          <button type="button" aria-pressed={allButtons} onClick={() => setButton(true)} className={pill(allButtons)}>Show on all</button>
          <button type="button" aria-pressed={noButtons} onClick={() => setButton(false)} className={pill(noButtons)}>Hide on all</button>
        </div>
        <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-7">
          <p className="mr-auto text-sm text-muted">Language of every page:</p>
          {CHOICES.map((choice) => (
            <button key={choice.value} type="button" aria-pressed={allChoice(choice.value)} disabled={choice.value === 'auto' && noButtons} onClick={() => setChoice(choice.value)} className={`${pill(allChoice(choice.value))} disabled:cursor-not-allowed disabled:opacity-40`}>
              {choice.all}
            </button>
          ))}
        </div>
      </div>

      <ul className={`divide-y divide-line ${cardClass}`}>
        {rows.map((row) => {
          const setting = get(row.key);
          const current: Choice = setting.locale ?? 'auto';
          const switchId = `button-${row.key}`;
          if (row.fixed) {
            return (
              <li key={row.key} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 sm:px-7">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="text-sm font-medium">
                    {row.label}
                    <span className="font-normal text-muted"> {row.detail}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{NAMES[row.fixed]} only, as it is written in {NAMES[row.fixed]}. The language button is hidden. Change it under Website → Pages.</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex min-h-8 items-center rounded-full border border-line px-3.5 text-xs font-medium text-muted">
                    {row.fixed === 'bn' ? 'বাংলা' : 'English'} · set on the page
                  </span>
                  <a href={`/${row.fixed}${row.path}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${row.label}`} className="grid size-8 place-items-center rounded-full text-muted transition-colors duration-200 hover:text-accent">
                    <ExternalLink aria-hidden className="size-4" />
                  </a>
                </div>
              </li>
            );
          }
          return (
            <li key={row.key} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 sm:px-7">
              <div className="min-w-0 flex-1 basis-64">
                <p className="text-sm font-medium">
                  {row.label}
                  {row.detail && <span className="font-normal text-muted"> {row.detail}</span>}
                </p>
                <p className="mt-0.5 text-xs text-muted">{describe(setting)}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor={switchId} className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-muted">
                  <button
                    id={switchId}
                    type="button"
                    role="switch"
                    aria-checked={setting.button}
                    onClick={() => setButton(!setting.button, [row.key])}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${setting.button ? 'bg-primary' : 'bg-white/15'}`}
                  >
                    <span aria-hidden className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform duration-200 ${setting.button ? 'translate-x-5' : ''}`} />
                  </button>
                  <span className="w-[5.5rem]">{setting.button ? 'Button shown' : 'Button hidden'}</span>
                </label>

                <div role="radiogroup" aria-label={`${row.label}: ${setting.button ? 'opens in' : 'shown in'}`} className="inline-flex rounded-full border border-line bg-white/[0.03] p-1">
                  {CHOICES.map((choice) => {
                    const selected = current === choice.value;
                    // Auto needs the button: with it hidden the page has one fixed language. It stays in place, greyed out,
                    // so the rows line up.
                    const unavailable = choice.value === 'auto' && !setting.button;
                    return (
                      <button
                        key={choice.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={unavailable}
                        title={unavailable ? 'Auto needs the language button' : undefined}
                        onClick={() => setChoice(choice.value, [row.key])}
                        className={`min-h-8 rounded-full px-3.5 text-xs font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-35 ${selected ? 'bg-primary text-white' : 'text-muted enabled:hover:text-fg'}`}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>

                <a href={`/${setting.locale ?? 'en'}${row.path}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${row.label}`} className="grid size-8 place-items-center rounded-full text-muted transition-colors duration-200 hover:text-accent">
                  <ExternalLink aria-hidden className="size-4" />
                </a>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 px-1 text-xs leading-relaxed text-muted">
        Every page opens in its own language. The language button switches only the page the visitor is on; going to another
        page opens that page in its language, and Auto pages stay in the language the visitor is browsing in. Search engines
        index both languages of pages with the button. Without the button, the page is only in its language, for everyone.
      </p>

      <SaveBar saving={saving} saved={done} error={error} label="Save Languages" note={<p className="text-xs text-muted">Changes reach the website within half a minute.</p>} />
    </form>
  );
};
