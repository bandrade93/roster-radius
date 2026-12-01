import { fileURLToPath } from 'node:url';

/** The engine is used from its source until it has its own build (ADR 0002). */
export const coreAlias = { '@roster-radius/core': fileURLToPath(new URL('../core/src/index.ts', import.meta.url)) };
