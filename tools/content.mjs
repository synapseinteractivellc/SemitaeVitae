import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle, compile, readSources } from './compiler.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'js/generated/content.bundle.js');
const mode = process.argv[2];
try {
  if (!['validate', 'build', 'check'].includes(mode) || process.argv.length !== 3) {
    throw new Error('Expected exactly one command: validate, build or check');
  }
  const sources = readSources(join(root, 'content'));
  const records = compile(sources);
  const bytes = Buffer.from(bundle(records));
  if (mode === 'build') {
    mkdirSync(dirname(output), { recursive: true });
    const temp = output + '.' + process.pid + '.tmp';
    writeFileSync(temp, bytes, { flag: 'wx' });
    renameSync(temp, output);
  }
  if (mode === 'check' && !readFileSync(output).equals(bytes)) {
    throw new Error('Generated content differs from source. Run npm run content:build and review the diff.');
  }
  console.log('Content ' + mode + ' passed. Modules: ' + (sources.size - 1) + ', active definitions: ' + records.length);
} catch (error) {
  console.error('Content ' + mode + ' failed: ' + error.message);
  process.exitCode = 1;
}
