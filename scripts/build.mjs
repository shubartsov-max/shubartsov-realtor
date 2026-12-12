import { mkdir, cp, copyFile } from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
await mkdir(dist, { recursive: true });
for (const file of ['index.html', 'privacy.html', 'styles.css', 'config.js', 'app.js', '.nojekyll']) await copyFile(path.join(root, file), path.join(dist, file));
await cp(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });
console.log('Static site prepared in dist/. Server code and private files are excluded.');
