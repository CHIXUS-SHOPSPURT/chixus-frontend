import { readFile, writeFile } from 'node:fs/promises';

const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const release = { version: String(pkg.version), product: 'CHIXUS', generatedAt: new Date().toISOString() };
await writeFile(new URL('../public/version.json', import.meta.url), JSON.stringify(release, null, 2) + '\n');
console.log(`Generated CHIXUS release manifest for v${release.version}`);
