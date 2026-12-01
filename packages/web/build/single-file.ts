import { createHash } from 'node:crypto';
import type { Plugin, Rolldown } from 'vite';
import { reportContentSecurityPolicy } from './csp.ts';

const SCRIPT_TAG = /<script type="module" crossorigin src="\.\/([^"]+)"><\/script>/g;
const STYLE_TAG = /<link rel="stylesheet" crossorigin href="\.\/([^"]+)">/g;

const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('base64');

/**
 * Puts the report page's script and styles inside its HTML, so each report is
 * one file that opens from disk without internet (task 1.5.2), and adds a
 * Content Security Policy that allows only that script and those styles.
 * The build fails if anything would be left outside the file.
 */
export function singleFile(): Plugin {
  return {
    name: 'rosterradius-single-file',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const page = Object.values(bundle).find((file): file is Rolldown.OutputAsset => file.type === 'asset' && file.fileName.endsWith('.html'));
      if (!page) this.error('The report build has no HTML page.');

      const scripts: string[] = [];
      const styles: string[] = [];
      const take = (fileName: string): string => {
        const file = bundle[fileName];
        if (!file) this.error(`The report page refers to ${fileName}, which the build did not make.`);
        delete bundle[fileName];

        return file.type === 'chunk' ? file.code : String(file.source);
      };

      let html = String(page.source)
        .replace(SCRIPT_TAG, (_, fileName: string) => {
          // A "</script" inside the code would end the element early; "<\/script" means the same in JavaScript.
          const code = take(fileName).replace(/<\/script/gi, '<\\/script');
          scripts.push(code);
          return `<script type="module">${code}</script>`;
        })
        .replace(STYLE_TAG, (_, fileName: string) => {
          const css = take(fileName);
          styles.push(css);
          return `<style>${css}</style>`;
        });

      const policy = reportContentSecurityPolicy({ scripts: scripts.map(sha256), styles: styles.map(sha256) });
      html = html.replace(/<meta charset="UTF-8" \/>/, (charset) => `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
      page.source = html;

      const left = leftOver(bundle, page);
      if (left.length > 0) this.error(`The report would not be a single file: ${left.join(', ')}.`);
    },
  };
}

function leftOver(bundle: Rolldown.OutputBundle, page: Rolldown.OutputAsset): string[] {
  return Object.keys(bundle).filter((name) => name !== page.fileName && !name.endsWith('.map'));
}
