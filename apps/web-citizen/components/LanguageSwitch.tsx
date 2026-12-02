'use client';

import { useEffect, useState } from 'react';
import {
  isLaunchLocale,
  launchLocaleList,
  type LaunchLocaleTag,
} from '@serviceform/m10-sample-lab/localization-launch';

const STORAGE_KEY = 'sf.citizen.locale';

/**
 * C6 — compact language switch scaffolding (CMP-053 metadata hooks).
 * Single-line chrome only so the sticky citizen header / apply action bar stay clear.
 * English + Hindi at launch; does not machine-translate statute or eligibility text.
 */
export function LanguageSwitch() {
  const locales = launchLocaleList();
  const [locale, setLocale] = useState<LaunchLocaleTag>('en');

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isLaunchLocale(stored)) {
        setLocale(stored);
        document.documentElement.lang = stored;
        return;
      }
    } catch {
      /* ignore storage failures */
    }
    document.documentElement.lang = 'en';
  }, []);

  function choose(next: LaunchLocaleTag) {
    setLocale(next);
    document.documentElement.lang = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="sf-language-switch" data-testid="language-switch">
      <label htmlFor="sf-locale" className="ux4g-label-s-default">
        Language
      </label>
      <select
        id="sf-locale"
        className="ux4g-input-input"
        value={locale}
        aria-label="Portal language"
        title="English is authoritative for disputes. Hindi chrome only — no machine-translated statute."
        onChange={(e) => {
          const v = e.target.value;
          if (isLaunchLocale(v)) choose(v);
        }}
      >
        {locales.map((l) => (
          <option key={l.tag} value={l.tag}>
            {l.label_native}
          </option>
        ))}
      </select>
    </div>
  );
}
