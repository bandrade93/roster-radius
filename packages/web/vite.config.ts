import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { contentSecurityPolicy } from './build/csp.ts';
import { reportTemplate } from './build/report-template.ts';
import { coreAlias } from './vite.shared.ts';

export default defineConfig({
  // Relative paths, so the build works from any folder or subpath (such as GitHub Pages).
  base: './',
  plugins: [react(), contentSecurityPolicy(), reportTemplate()],
  resolve: { alias: coreAlias },
  // The templates in docs/formats are offered as downloads from the page.
  server: { fs: { allow: ['../..'] } },
  worker: { format: 'es' },
  build: { target: 'es2022', sourcemap: true },
});
