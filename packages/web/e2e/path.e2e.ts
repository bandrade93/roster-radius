import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { districtWithError, expect, goTo, keep, loadFolder, SYNTHETIC_DISTRICT, test } from './fixtures';

test('a district loads its folder and goes through every result', async ({ page }) => {
  await loadFolder(page, SYNTHETIC_DISTRICT);
  await expect(page.getByText('4 schools, 1,660 students, 85 staff')).toBeVisible();
  await page.getByRole('button', { name: 'See results' }).click();

  const main = page.locator('main');
  await expect(main.getByText('Students whose data reaches a vendor')).toBeVisible();
  await expect(main.getByText('of 1,660 enrolled')).toBeVisible();
  await expect(main.getByText('of 85 staff, through 2 vendors')).toBeVisible();

  await goTo(page, 'Vendors');
  await main.getByRole('link', { name: 'Acme Learning' }).first().click();
  await expect(page).toHaveURL(/#\/vendors\/Acme%20Learning$/);
  await expect(main.getByText('25,050')).toBeVisible();

  await main.getByLabel('Student home address').check();
  await main.getByLabel('Free or reduced-price lunch status').check();
  await main.getByLabel('Stop sending them').selectOption({ label: 'to MathPath only' });
  await main.getByRole('button', { name: 'Simulate' }).click();
  await expect(main.getByText('−4,500')).toBeVisible();

  await goTo(page, 'Alerts');
  await expect(main.getByText('Showing 11 alerts of 11.')).toBeVisible();
  await page.getByRole('group', { name: 'Filter by severity' }).getByRole('button', { name: /^Critical/ }).click();
  await expect(main.getByText('Showing 1 alert of 11.')).toBeVisible();

  await goTo(page, 'Published list');
  await expect(main.getByText('of 7 vendors')).toBeVisible();

  await goTo(page, 'Incident');
  await main.getByLabel('Which one').selectOption({ label: 'Acme Learning' });
  await main.getByLabel('Date you were notified').fill('2026-12-15');
  await main.getByLabel('Your state').selectOption({ label: 'Illinois' });
  await main.getByRole('button', { name: 'See who was affected' }).click();
  await expect(main.getByText('1,140').first()).toBeVisible();
  await expect(main.getByText('68.7%').first()).toBeVisible();
  await expect(main.getByText('January 14, 2027').first()).toBeVisible();

  const notification = page.waitForEvent('download');
  await main.getByRole('button', { name: 'Download the notification list (CSV)' }).click();
  const csv = await readFile(await (await notification).path(), 'utf8');
  const rows = csv.trim().split('\n');
  expect(rows).toHaveLength(1 + 1217);
  expect(rows[0]).toBe('population,oneroster_sourced_id,district_id,data,apps');
  expect(rows.filter((r) => /(^|,)[=+\-@]/.test(r))).toEqual([]);
});

test('the offline HTML report opens from disk, and on the page as a saved report', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try with a sample district' }).click();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save report' }).click();
  const saved = await download;
  expect(saved.suggestedFilename()).toBe('rosterradius-report-2026-11-17.html');
  const file = await keep(saved);

  const report = await page.context().newPage();
  await report.goto(pathToFileURL(file).href);
  await expect(report).toHaveTitle('RosterRadius report, 2026-11-17');
  await expect(report.getByRole('heading', { name: 'Overview', level: 1 })).toBeVisible();
  await expect(report.getByText(/Read only: to list the people affected/)).toBeVisible();
  await expect(report.getByRole('button', { name: 'Save report' })).toHaveCount(0);

  await report.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Incident' }).click();
  await expect(report.getByText('Load the files to work on an incident')).toBeVisible();

  await report.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Files' }).click();
  await expect(report.getByText(/read on the computer that made this report/)).toBeVisible();
  await expect(report.getByRole('button', { name: 'Load other files' })).toHaveCount(0);
  await report.close();

  await page.goto('/');
  await page.getByText('Choose a saved report').locator('input').setInputFiles({ name: 'report.html', mimeType: 'text/html', buffer: await readFile(file) });
  await expect(page).toHaveURL(/#\/overview$/);
  await expect(page.getByText('Saved report', { exact: true })).toBeVisible();
});

test('a file with errors holds the results back until the district chooses to see them', async ({ page }) => {
  await loadFolder(page, await districtWithError());

  await expect(page.getByRole('button', { name: 'See results' })).toBeDisabled();
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveCount(1);
  await page.goto('/#/overview');
  await expect(page).not.toHaveURL(/overview/);

  await loadFolder(page, await districtWithError());
  await page.getByRole('button', { name: 'Show results anyway' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('1 row was left out because of errors.');
  await dialog.getByRole('button', { name: 'Show incomplete results' }).click();

  await expect(page).toHaveURL(/#\/overview$/);
  await expect(page.getByText('Incomplete:')).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save JSON' }).click();
  const saved = await download;
  expect(saved.suggestedFilename()).toBe('rosterradius-report-2026-11-17-incomplete.json');
  expect(JSON.parse(await readFile(await saved.path(), 'utf8')).data.completeness).toEqual({ complete: false, rowsLeftOut: 1 });
});

test('an address with nothing at it says so, and leads back to the results', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try with a sample district' }).click();
  await expect(page).toHaveURL(/#\/overview$/);

  await page.evaluate(() => (location.hash = '#/vendors/Nobody%20Inc'));
  await expect(page.getByRole('heading', { name: 'Page not found', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'Go to the overview' }).click();
  await expect(page.getByRole('heading', { name: 'Overview', level: 1 })).toBeVisible();
});
