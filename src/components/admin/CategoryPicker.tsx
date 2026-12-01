'use client';

import { useEffect, useState } from 'react';
import type { LocalizedValue } from '@/lib/admin/resources';
import { inputClass } from './fields';

const NEW = '__new__';

interface CategoryPickerProps {
  id: string;
  value: LocalizedValue;
  onChange: (next: LocalizedValue) => void;
  // The categories already used by posts (useBlogCategories)
  known: LocalizedValue[];
  // What choosing nothing means here, such as "No category" or "Let the AI choose"
  emptyLabel: string;
  className?: string;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// A post's Insights category: one already in use, picked from a list so the name is spelled the same every time, or a new
// one with its English and Bangla names. Picking a known one fills both names.
export const CategoryPicker = ({ id, value, onChange, known, emptyLabel, className = '' }: CategoryPickerProps) => {
  const match = value.en.trim() ? known.find((category) => same(category.en, value.en)) : undefined;
  const [adding, setAdding] = useState(Boolean(value.en.trim()) && !match);
  // A category typed before the list loaded, or saved on a post, is shown as a new one until it matches the list
  useEffect(() => {
    if (match) setAdding(false);
  }, [match]);

  const selected = adding ? NEW : (match?.en ?? '');

  return (
    <div className={className}>
      <select
        id={id}
        value={selected}
        onChange={(event) => {
          const choice = event.target.value;
          if (choice === NEW) {
            setAdding(true);
            onChange({ en: '', bn: '' });
            return;
          }
          setAdding(false);
          const picked = known.find((category) => category.en === choice);
          onChange(picked ? { en: picked.en, bn: picked.bn } : { en: '', bn: '' });
        }}
        className={inputClass}
      >
        <option value="">{emptyLabel}</option>
        {known.map((category) => (
          <option key={category.en} value={category.en}>
            {category.bn ? `${category.en} · ${category.bn}` : category.en}
          </option>
        ))}
        <option value={NEW}>+ New category…</option>
      </select>
      {adding && (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <input id={`${id}-en`} value={value.en} maxLength={60} onChange={(event) => onChange({ ...value, en: event.target.value })} placeholder="English, such as E-commerce" aria-label="New category in English" autoComplete="off" className={inputClass} />
          <input id={`${id}-bn`} lang="bn" value={value.bn} maxLength={60} onChange={(event) => onChange({ ...value, bn: event.target.value })} placeholder="বাংলায়, যেমন ই-কমার্স" aria-label="New category in Bangla" autoComplete="off" className={inputClass} />
        </div>
      )}
    </div>
  );
};
