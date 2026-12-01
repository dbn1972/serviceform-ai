/**
 * C6 — citizen portal launch languages (CMP-053 metadata hooks).
 * English + Hindi at launch; third language = tenant overlay. Do not machine-translate statute.
 * English remains authoritative for disputes until legal says otherwise.
 */

export type LaunchLocaleTag = 'en' | 'hi';

export interface LaunchLocale {
  tag: LaunchLocaleTag;
  label_en: string;
  label_native: string;
  bcp47: string;
  authoritative_for_disputes: boolean;
}

export interface SampleLabLocalizationLaunch {
  environment_label: 'SAMPLE_LAB';
  statute: false;
  component: 'CMP-053';
  locales: LaunchLocale[];
  /** Third+ languages arrive only via tenant overlay, never hard-coded here. */
  tenant_overlay_third_language: true;
  maker_checker_for_eligibility_translations: true;
  owner_decision_ref: string;
}

export const SAMPLE_LAB_LOCALIZATION_LAUNCH: SampleLabLocalizationLaunch = {
  environment_label: 'SAMPLE_LAB',
  statute: false,
  component: 'CMP-053',
  locales: [
    {
      tag: 'en',
      label_en: 'English',
      label_native: 'English',
      bcp47: 'en',
      authoritative_for_disputes: true,
    },
    {
      tag: 'hi',
      label_en: 'Hindi',
      label_native: 'हिन्दी',
      bcp47: 'hi',
      authoritative_for_disputes: false,
    },
  ],
  tenant_overlay_third_language: true,
  maker_checker_for_eligibility_translations: true,
  owner_decision_ref: 'docs/decisions/C6-citizen-portal-languages.md',
};

export function isLaunchLocale(value: unknown): value is LaunchLocaleTag {
  return value === 'en' || value === 'hi';
}

export function launchLocaleList(): readonly LaunchLocale[] {
  return SAMPLE_LAB_LOCALIZATION_LAUNCH.locales;
}
