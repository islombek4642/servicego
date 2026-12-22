import React from 'react';
import { SlidingSegmented } from '@/components/SlidingSegmented';
import { useI18n } from '@/lib/i18n';
import type { LanguageCode } from '@/lib/types';

export function LanguageSwitcher() {
  const { lang, setLang } = useI18n();

  return (
    <SlidingSegmented<LanguageCode>
      compact
      variant="muted"
      value={lang}
      onChange={setLang}
      options={[
        { key: 'uz', label: 'UZ' },
        { key: 'ru', label: 'RU' },
        { key: 'en', label: 'EN' },
      ]}
    />
  );
}
