import { expect, type Page } from '@playwright/test';

/**
 * SAMPLE_LAB multi-desk: wait for Forward or Approve (HUMAN_TASK when present; otherwise
 * A13 session-role desk actions for CASE_OFFICER / combined SIM desks). Prefer Forward when
 * visible, then Approve — golden DigiLocker SIM stays on the combined Approve path.
 */
export async function officerCompleteMultiDeskApproval(page: Page): Promise<void> {
  const forward = page.getByRole('button', { name: 'Forward for approval' });
  const approve = page.getByRole('button', { name: 'Approve' });
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    if (await forward.isVisible().catch(() => false)) break;
    if (await approve.isVisible().catch(() => false)) break;
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(1_500);
  }
  await expect(forward.or(approve)).toBeVisible({ timeout: 5_000 });
  if (await forward.isVisible()) {
    await forward.click();
    await expect(page.getByText(/Forwarded to the approving desk/i)).toBeVisible();
    const approveDeadline = Date.now() + 90_000;
    while (Date.now() < approveDeadline) {
      if (await approve.isVisible().catch(() => false)) break;
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(1_500);
    }
    await expect(approve).toBeVisible({ timeout: 5_000 });
  }
  await approve.click();
}
