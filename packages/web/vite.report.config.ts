import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { singleFile } from './build/single-file.ts';
import { coreAlias } from './vite.shared.ts';

/**
 * The offline HTML report (task 1.5.2): the result screens of the local page,
 * read only, built into one HTML file with an empty data block. The local page
 * fills the block with a report when the district saves it.
 */
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  plugins: [react(), singleFile()],
  resolve: { alias: coreAlias },
  build: {
    target: 'es2022',
    outDir: 'dist-report',
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: false,
    modulePreload: false,
    assetsInlineLimit: () => true,
    rolldownOptions: { input: fileURLToPath(new URL('report.html', import.meta.url)), output: { codeSplitting: false } },
  },
});
