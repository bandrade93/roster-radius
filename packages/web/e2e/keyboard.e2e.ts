import type { Page } from '@playwright/test';
import { districtWithError, expect, loadFolder, test } from './fixtures';

/** Presses Tab until the element with this accessible name has the focus. */
async function tabTo(page: Page, name: string | RegExp, limit = 80): Promise<void> {
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? (el.getAttribute('aria-label') ?? el.innerText ?? '').trim() : '';
    });
    if (typeof name === 'string' ? focused === name : name.test(focused)) return;
  }
  throw new Error(`Tab never reached "${String(name)}".`);
}

/**
 * Waits for a screen, as a person would before pressing Tab again: the
 * address changes before the new screen is drawn, and tabbing through the old
 * one would start from a place that is about to disappear.
 */
async function expectScreen(page: Page, title: string): Promise<void> {
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
}

/** Starts the next Tab from the top of the page, where the skip link is. */
async function fromTheTop(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Skip to content' }).focus();
}

/** The focused element must show where the focus is. */
async function expectVisibleFocus(page: Page): Promise<void> {
  const outline = await page.evaluate(() => {
    const el = document.activeElement;
    return el ? getComputedStyle(el).outlineStyle : 'none';
  });
  expect(outline).not.toBe('none');
}

test('the skip link is first and moves the focus to the content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await expectVisibleFocus(page);

  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('the sample district and every result screen work with the keyboard only', async ({ page }) => {
  await page.goto('/');
  await tabTo(page, 'Try with a sample district');
  await expectVisibleFocus(page);
  await page.keyboard.press('Enter');
  await expectScreen(page, 'Overview');

  await fromTheTop(page);
  await tabTo(page, 'Alerts');
  await expectVisibleFocus(page);
  await page.keyboard.press('Enter');
  await expectScreen(page, 'Alerts');

  await tabTo(page, /^Critical/);
  await page.keyboard.press('Space');
  await expect(page.getByText('Showing 1 alert of 11.')).toBeVisible();

  await fromTheTop(page);
  await tabTo(page, 'Incident');
  await page.keyboard.press('Enter');
  await expectScreen(page, 'Incident');
  await tabTo(page, 'See this case');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Download the notification list (CSV)' })).toBeVisible();
});

test('the incomplete results dialog works with the keyboard and returns the focus', async ({ page }) => {
  await loadFolder(page, await districtWithError());

  await fromTheTop(page);
  await tabTo(page, 'Show results anyway');
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Show results anyway' })).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await tabTo(page, 'Show incomplete results', 5);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/overview$/);
});
