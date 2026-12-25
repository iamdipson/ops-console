import { expect, test } from '@playwright/test';

test('virtualized history handles 10,000 rows without rendering them all', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Stream live', { exact: true })).toBeVisible();
  const table = page.getByRole('table', { name: 'Posting history' });
  const rows = page.getByTestId('posting-row');
  await expect(table).toHaveAttribute('aria-rowcount', '10001');
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeLessThan(50);
  const viewport = page.getByTestId('posting-viewport');
  await viewport.scrollIntoViewIfNeeded();
  await viewport.evaluate(element => { element.scrollTop = element.scrollHeight; });
  const last = table.locator('[aria-rowindex="10001"]');
  await expect(last).toBeVisible();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  expect(await rows.count()).toBeLessThan(50);
  await page.getByRole('searchbox').fill('acct-1011');
  await expect(rows.first()).toContainText('acct-1011');
  for (const row of await rows.all()) await expect(row).toContainText('acct-1011');
  expect(Number(await table.getAttribute('aria-rowcount'))).toBeLessThan(10001);
});

test('dead-letter resubmit removes the message and survives reload', async ({ page }) => {
  await page.goto('/#/dead-letters');
  const row = page.getByTestId('dead-letter-row').filter({ hasText: 'dlq-100' });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Resubmit' }).click();
  await expect(page.getByText('Message resubmitted to the ledger queue.')).toBeVisible();
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('dead-letter-row')).toHaveCount(2);
  await expect(row).toHaveCount(0);
  const replay = await page.request.post('/api/dead-letters/dlq-100/resubmit');
  expect(replay.ok()).toBeTruthy();
  await page.reload();
  await expect(page.getByTestId('dead-letter-row')).toHaveCount(2);
});

test('dead-letter panel can recover independently after a render failure', async ({ page }) => {
  await page.goto('/#/dead-letters');
  await expect(page.getByTestId('dead-letter-row').first()).toBeVisible();
  await page.route('**/api/dead-letters', route => route.fulfill({ json: [null] }));
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect(page.getByText('Dead-letter queue unavailable')).toBeVisible();
  await page.unroute('**/api/dead-letters');
  await page.getByRole('button', { name: 'Retry panel' }).click();
  await expect(page.getByTestId('dead-letter-row').first()).toBeVisible();
});
