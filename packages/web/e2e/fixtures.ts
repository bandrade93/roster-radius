import { cp, readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Download, type Page } from '@playwright/test';

export { expect };

export const SYNTHETIC_DISTRICT = fileURLToPath(new URL('../../../examples/synthetic-district', import.meta.url));

/**
 * Every test fails if the page asks for anything that is not its own files
 * (nothing may leave the computer), or if the console shows an error, which is
 * also where the browser reports a blocked Content Security Policy.
 */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ context, baseURL }, use) => {
      const outside: string[] = [];
      const errors: string[] = [];

      context.on('request', (request) => {
        const url = request.url();
        if (!url.startsWith(`${baseURL}/`) && !/^(data|blob|file):/.test(url)) outside.push(url);
      });
      context.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      context.on('weberror', (error) => errors.push(error.error().message));

      await use();

      expect(outside, 'requests that left the computer').toEqual([]);
      expect(errors, 'errors in the console').toEqual([]);
    },
    { auto: true },
  ],
});

/** WCAG 2.1 Level A and AA, the target in ADR 0002. */
export async function expectAccessible(page: Page, where: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const found = violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join('; ')})`);

  expect(found, `accessibility problems on ${where}`).toEqual([]);
}

/** Keeps a download under its own name, so a browser opens an .html file as a page. */
export async function keep(download: Download): Promise<string> {
  const path = base.info().outputPath(download.suggestedFilename());
  await download.saveAs(path);

  return path;
}

export async function openSample(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try with a sample district' }).click();
  await expect(page).toHaveURL(/#\/overview$/);
}

export async function goTo(page: Page, section: string): Promise<void> {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: section, exact: true }).click();
}

/** A copy of the synthetic district whose inventory has one row with an error. */
export async function districtWithError(): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), 'rosterradius-e2e-'));
  await cp(SYNTHETIC_DISTRICT, folder, { recursive: true });

  const inventory = join(folder, 'inventory.csv');
  await writeFile(inventory, `${await readFile(inventory, 'utf8')}BadApp,Nobody Inc,sftp,student.unknown_field,,,all,,,,,,,Row with an error on purpose\n`);

  return folder;
}

export async function loadFolder(page: Page, folder: string): Promise<void> {
  await page.goto('/');
  await page.locator('input[webkitdirectory]').setInputFiles(folder);
  await page.getByLabel('Results for').fill('2026-11-17');
  await page.getByRole('button', { name: 'Check files' }).click();
  await expect(page).toHaveURL(/#\/check$/);
}
