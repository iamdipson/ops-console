import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, account: string) {
  await page.goto('/');
  await expect(page.getByText('Stream live', { exact: true })).toBeVisible();
  await page.getByRole('searchbox').fill(account);
  await page.getByLabel('Source account').fill(account);
}

async function submit(page: Page, key: string, amount: string) {
  await page.getByLabel('Amount (USD)').fill(amount);
  await page.getByLabel('Idempotency key').fill(key);
  await page.getByRole('button', { name: 'Submit posting' }).click();
}

async function checkPending(page: Page, key: string, amount: string) {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/postings', async route => {
    await gate;
    await route.continue();
  });
  try {
    await submit(page, key, amount);
    const row = page.getByTestId('posting-row').filter({ hasText: 'Pending' });
    await expect(row).toBeVisible();
    await expect(row).toHaveCSS('opacity', '0.4');
    await expect(page.getByRole('button', { name: 'Submitting…' })).toBeDisabled();
  } finally {
    release();
  }
}

test('optimistic posting commits once, even on replay', async ({ page }) => {
  await open(page, 'e2e-success');
  await checkPending(page, 'e2e-success', '123.45');
  const rows = page.getByTestId('posting-row');
  await expect(page.getByText('Posting committed.', { exact: true })).toBeVisible();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Committed');
  await expect(rows.first()).toContainText('$123.45');
  await submit(page, 'e2e-success', '123.45');
  await expect(page.getByRole('button', { name: 'Submit posting' })).toBeEnabled();
  await expect(rows).toHaveCount(1);
  await page.reload();
  await page.getByRole('searchbox').fill('e2e-success');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Committed');
});

test('changed payload with duplicate key preserves committed posting', async ({ page }) => {
  await open(page, 'e2e-conflict');
  await submit(page, 'e2e-conflict', '99.99');
  await expect(page.getByText('Posting committed.', { exact: true })).toBeVisible();
  await submit(page, 'e2e-conflict', '98.99');
  await expect(page.getByRole('alert')).toContainText('This idempotency key was already used for a different posting.');
  const rows = page.getByTestId('posting-row');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('$99.99');
  await expect(rows.first()).toContainText('Committed');
});

test('HTTP 500 rolls back optimistic posting and retains key', async ({ page }) => {
  await open(page, 'e2e-failure');
  await checkPending(page, 'test-500', '987.65');
  await expect(page.getByRole('alert')).toContainText('Posting rejected by server');
  await expect(page.getByTestId('posting-row')).toHaveCount(0);
  await expect(page.getByLabel('Idempotency key')).toHaveValue('test-500');
  await expect(page.getByRole('button', { name: 'Submit posting' })).toBeEnabled();
});
