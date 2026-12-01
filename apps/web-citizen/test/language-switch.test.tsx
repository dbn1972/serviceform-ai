import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { SAMPLE_LAB_LOCALIZATION_LAUNCH } from '@serviceform/m10-sample-lab/localization-launch';

describe('C6 language switch scaffolding', () => {
  it('ships English and Hindi from CMP-053 launch metadata', () => {
    expect(SAMPLE_LAB_LOCALIZATION_LAUNCH.locales.map((l) => l.tag)).toEqual(['en', 'hi']);
    expect(SAMPLE_LAB_LOCALIZATION_LAUNCH.locales[0]?.authoritative_for_disputes).toBe(true);
    const html = renderToStaticMarkup(<LanguageSwitch />);
    expect(html).toContain('data-testid="language-switch"');
    expect(html).toContain('sf-language-switch');
    expect(html).toContain('ux4g-label-s-default');
    expect(html).toContain('ux4g-input-input');
    expect(html).toContain('English');
    expect(html).toContain('हिन्दी');
    expect(html).toMatch(/no machine-translated statute/);
    expect(html).not.toContain('ux4g-helper-text');
  });
});
