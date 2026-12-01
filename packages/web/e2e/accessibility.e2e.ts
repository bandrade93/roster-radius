import { pathToFileURL } from 'node:url';
import { districtWithError, expect, expectAccessible, goTo, keep, loadFolder, openSample, test } from './fixtures';

test('every screen of the local page meets WCAG 2.1 AA', async ({ page }) => {
  await page.goto('/');
  await expectAccessible(page, 'the load screen');

  await openSample(page);
  await expectAccessible(page, 'Overview');

  for (const section of ['Files', 'Vendors', 'Alerts', 'Published list', 'Incident']) {
    await goTo(page, section);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectAccessible(page, section);
  }

  await page.getByLabel('Which one').selectOption({ label: 'Acme Learning' });
  await page.getByRole('button', { name: 'See who was affected' }).click();
  await expect(page.getByRole('button', { name: 'Download the notification list (CSV)' })).toBeVisible();
  await expectAccessible(page, 'an incident');

  await goTo(page, 'Vendors');
  await page.locator('main').getByRole('link', { name: 'Acme Learning' }).first().click();
  await page.getByLabel('Student home address').check();
  await page.getByRole('button', { name: 'Simulate' }).click();
  await expect(page.getByText(/points \(−/).first()).toBeVisible();
  await expectAccessible(page, 'a vendor, with a reduction');
});

test('the file check with errors, and its dialog, meet WCAG 2.1 AA', async ({ page }) => {
  await loadFolder(page, await districtWithError());
  await expectAccessible(page, 'Files with an error');

  await page.getByRole('button', { name: 'Show results anyway' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await expectAccessible(page, 'the incomplete results dialog');
});

test('the offline HTML report meets WCAG 2.1 AA', async ({ page }) => {
  await openSample(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save report' }).click();

  await page.goto(pathToFileURL(await keep(await download)).href);
  await expect(page.getByRole('heading', { name: 'Overview', level: 1 })).toBeVisible();
  await expectAccessible(page, 'the HTML report');
  await goTo(page, 'Incident');
  await expectAccessible(page, 'the HTML report, Incident');
});
