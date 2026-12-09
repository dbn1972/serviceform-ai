/**
 * Studio template library + citizen catalogue (SAMPLE_LAB): browse/select/Use template wizard,
 * version history/preview, and citizen offered vs template labels. Residence is the sole
 * PUBLISHED golden; Certificate / Birth / Licence / Permit packs are SAMPLE_LAB_DUMMY lab-offers
 * under placement (DUMMY ≠ statute). Not CERTIFIED. G6 not issued.
 * REQ: SF-123 template library; M10 catalogue; DESIGN-SYSTEM.md rule 6 (axe, reflow).
 */
import AxeBuilder from '@axe-core/playwright';
import { randomInt } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

const CITIZEN = 'http://127.0.0.1:3000';
const STUDIO = 'http://127.0.0.1:3002';
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function open(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
}

async function expectAccessible(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 800 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  await page.setViewportSize({ width: 1280, height: 800 });
}

async function citizenSignIn(page: Page, path: string): Promise<void> {
  await open(page, `${CITIZEN}/login?next=${encodeURIComponent(path)}`);
  await page.getByLabel('Mobile number', { exact: true }).fill(`9${randomInt(1e8, 1e9)}`);
  await page.getByRole('button', { name: 'Get OTP' }).click();
  const code = page.getByTestId('simulated-sms').locator('.sf-auth-sms-code');
  await expect(code).toHaveText(/^\d{6}$/);
  await page.getByLabel('Digit 1 of 6').fill((await code.textContent()) ?? '');
  await page.getByRole('button', { name: 'Verify and sign in' }).click();
  await expect(page).toHaveURL(`${CITIZEN}${path}`);
  await page.waitForLoadState('networkidle');
}

test.describe('Studio template library', () => {
  test('browse and filter versioned templates with library vs offer labels', async ({ page }) => {
    await open(page, `${STUDIO}/templates`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Template library');
    const cards = page.getByRole('list', { name: 'Certificate templates' }).getByRole('article');
    const totalText = await page.locator('.sf-result-count').textContent();
    const totalMatch = totalText?.match(/^(\d+) of (\d+) templates$/);
    expect(totalMatch?.[1]).toBe(totalMatch?.[2]);
    const total = Number(totalMatch?.[1]);
    expect(total).toBe(214);
    await expect(cards).toHaveCount(total);
    await page.getByLabel('Library role').selectOption('TEMPLATE_LIBRARY');
    await expect(cards).toHaveCount(total - 1);
    await page.getByLabel('Library role').selectOption('ALL');
    await page.getByLabel('Search templates').fill('ind-soc-031');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText('IND-SOC-031');
    await expect(cards.first()).toContainText('Lab offer · SAMPLE_LAB_DUMMY');
    await page.getByLabel('Search templates').fill('');
    // Use id — getByLabel('Category') also matches cards named “… Category”.
    const category = page.locator('#template-category');
    await category.selectOption('Civil Registration & Personal Identity');
    await expect(cards.first()).toContainText('IND-CIV-');
    const civilCount = await cards.count();
    expect(civilCount).toBeGreaterThanOrEqual(1);
    await category.selectOption('ALL');
    await expectAccessible(page);
  });

  test('Use template wizard opens for a Licence pack in forms→workflow→rules order', async ({
    page,
  }) => {
    await open(page, `${STUDIO}/templates`);
    await page.getByLabel('Search templates').fill('ind-btp-001');
    await page.getByRole('link', { name: 'Use template Trade Licence' }).click();
    await expect(page).toHaveURL(/\/templates\/use\/ind-btp-001/);
    await expect(page.getByTestId('template-use-wizard')).toBeVisible();
    await expect(page.getByTestId('wizard-step-forms')).toBeVisible();
    await expect(page.getByTestId('wizard-step-workflow')).toBeVisible();
    await expect(page.getByTestId('wizard-step-rules')).toBeVisible();
    await expect(page.getByText(/never auto-PUBLISH/i).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open Forms for Trade Licence' })).toBeVisible();
    await expectAccessible(page);
  });

  test('select a template: version history, diff, fields and live preview', async ({ page }) => {
    await open(page, `${STUDIO}/templates`);
    await page.getByRole('link', { name: 'Open Residence Certificate template' }).click();
    await expect(page).toHaveURL(`${STUDIO}/templates/ind-soc-002.residence-certificate`);
    await expect(page.getByText('Published to the SAMPLE_LAB citizen portal')).toBeVisible();
    const history = page.getByRole('table').filter({ hasText: 'Content hash' });
    await expect(history.getByRole('row')).toHaveCount(3);
    await expect(history.getByRole('row', { name: /1\.0\.0.*PUBLISHED/ })).toBeVisible();
    await expect(history.getByRole('row', { name: /1\.1\.0.*DRAFT/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await expect(page.getByRole('heading', { name: 'Changes from v1.0.0' })).toBeVisible();
    await expect(page.getByTestId('version-diff-list')).toHaveText(
      /^Added\s*Father's \/ mother's \/ guardian's name\s*\/guardian_name/,
    );

    const name = page.getByLabel('Full name (as per official record)');
    await expect(name).toHaveValue('');
    await page.getByRole('button', { name: 'Check this step' }).click();
    await expect(page.getByText('Enter the full name').first()).toBeVisible();
    await page.getByRole('button', { name: /^2\. Residence$/ }).click();
    await expect(page.getByLabel('PIN code')).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('link', { name: 'Inspect version 1.0.0' }).click();
    await expect(page).toHaveURL(/\?v=1\.0\.0$/);
    await expect(page.getByRole('heading', { name: 'First version' })).toBeVisible();
    await expect(page.getByLabel('Full name (as per official record)')).toHaveValue(
      'SAMPLE Lab Citizen',
    );
  });

  test('a stub shows SAMPLE_LAB sample parameter labels (configurable)', async ({ page }) => {
    await open(page, `${STUDIO}/templates/ind-soc-031.income-certificate`);
    await expect(
      page.getByText(/Template library · DRAFT \(lab-offer only when placement binds it\)/),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Use template Income Certificate' })).toBeVisible();
    await expect(page.getByText(/SAMPLE_LAB (DUMMY|sample)/).first()).toBeVisible();
    await expect(page.getByText('Policy input required')).toHaveCount(0);
    await expect(page.getByLabel('Annual income (₹)')).toHaveCount(0);
    await page.getByRole('button', { name: /^2\. Income$/ }).click();
    await expect(page.getByLabel('Annual income (₹)')).toBeVisible();
    await expectAccessible(page);
    const missing = await page.goto(`${STUDIO}/templates/not-a-template`);
    expect(missing?.status()).toBe(404);
  });
});

test.describe('citizen service catalogue', () => {
  test('full SAMPLE_LAB pack depth is offered; unbound registry ids stay closed', async ({
    page,
  }) => {
    await citizenSignIn(page, '/services');
    const online = page.getByRole('list', { name: 'Services you can apply for' });
    // 214 = 158 Certificate + Birth + 55 Licence/Permit (SAMPLE_LAB_DUMMY; Residence sole PUBLISHED).
    await expect(online.getByRole('article')).toHaveCount(214);
    await expect(
      online.getByRole('link', { name: 'Apply now for Residence Certificate' }),
    ).toBeVisible();
    await expect(
      online.getByRole('link', { name: 'Apply now for Income Certificate (individual)' }),
    ).toBeVisible();
    // Exact labels — Municipal / Renewal variants also match a broad Trade Licence regex.
    await expect(
      online.getByRole('link', { name: 'Apply now for Trade Licence', exact: true }),
    ).toBeVisible();
    await expect(
      online.getByRole('link', { name: 'Apply now for Building Construction Permit', exact: true }),
    ).toBeVisible();
    // Template catalogue is the pack-depth set; every template is placement-bound in SAMPLE_LAB.
    await expect(page.getByRole('list', { name: 'Services not yet available' })).toHaveCount(0);
    await expect(page.getByText('No upcoming service matches your search')).toBeVisible();
    await page.getByLabel('Search services').fill('caste certificate - scheduled caste');
    await expect(online.getByRole('article')).toHaveCount(1);
    await expect(online.getByText('IND-SOC-014')).toBeVisible();
    await expect(
      online.getByRole('link', { name: /Apply now for Caste Certificate/i }),
    ).toBeVisible();
    await page.getByLabel('Search services').fill('');
    await expectAccessible(page);

    await page.getByLabel('Search services').fill('income certificate (individual)');
    await online
      .getByRole('link', { name: 'View details of Income Certificate (individual)' })
      .click();
    await expect(page).toHaveURL(`${CITIZEN}/services/IND-SOC-031`);
    await expect(page.getByText(/Sample lab parameters/i).first()).toBeVisible();
    await expect(page.getByText('₹9.99').first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Start application/ })).toBeVisible();
    await expect(page.getByText('Annual income (₹)')).toBeVisible();
    await expectAccessible(page);

    const apply = await page.goto(`${CITIZEN}/services/IND-SOC-031/apply`);
    expect(apply?.status()).toBe(200);
    const casteApply = await page.goto(`${CITIZEN}/services/IND-SOC-014/apply`);
    expect(casteApply?.status()).toBe(200);
    const unknown = await page.goto(`${CITIZEN}/services/IND-NOPE-000`);
    expect(unknown?.status()).toBe(404);
    // National registry id without a SAMPLE_LAB pack / placement binding.
    const unbound = await page.goto(`${CITIZEN}/services/IND-CIV-002/apply`);
    expect(unbound?.status()).toBe(404);
  });
});
