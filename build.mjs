import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'dist');

export async function build() {
  await fs.rm(output, { recursive: true, force: true });
  await fs.cp(path.join(root, 'site'), output, { recursive: true });
  await fs.mkdir(path.join(output, 'data'), { recursive: true });
  await fs.cp(path.join(root, 'data'), path.join(output, 'data'), { recursive: true });
  await fs.writeFile(path.join(output, '.nojekyll'), '');
  console.log('Static site built in dist/.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
