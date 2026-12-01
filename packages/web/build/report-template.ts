import { fileURLToPath } from 'node:url';
import { build, type Plugin, type Rolldown } from 'vite';

const MODULE = 'virtual:rosterradius/report-template';
const RESOLVED = `\0${MODULE}`;

/**
 * The report page as a string, for the local page to fill with a report and
 * save as an HTML file (task 1.5.2). It is built from report.html when first
 * imported, with vite.report.config.ts, and kept in memory.
 */
export function reportTemplate(): Plugin {
  let template: Promise<string> | undefined;

  return {
    name: 'rosterradius-report-template',
    resolveId: (id) => (id === MODULE ? RESOLVED : undefined),
    async load(id) {
      if (id !== RESOLVED) return undefined;
      template ??= buildTemplate();

      return `export default ${JSON.stringify(await template)};`;
    },
  };
}

async function buildTemplate(): Promise<string> {
  const result = (await build({
    configFile: fileURLToPath(new URL('../vite.report.config.ts', import.meta.url)),
    build: { write: false },
    logLevel: 'warn',
  })) as Rolldown.RolldownOutput | Rolldown.RolldownOutput[];

  const page = [result].flat().flatMap((r) => r.output).find((file) => file.fileName === 'report.html');
  if (!page || page.type !== 'asset') throw new Error('The report build made no report.html.');

  return String(page.source);
}
