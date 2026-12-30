import { join } from 'path';

/**
 * Folder of an installed package whose fonts, decoders or language data are opened by path.
 * `require.resolve` cannot do this: in a production build the bundler swaps its answer for a module number.
 */
export function packageDir(name: string): string {
  return join(/* turbopackIgnore: true */ process.cwd(), 'node_modules', name).replaceAll('\\', '/');
}
