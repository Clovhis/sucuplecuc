import { execFileSync } from 'node:child_process';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const directories = ['public/people', 'public/assets/posters'];
const files = new Set();
const profiles = new Set();
const [base = 'HEAD'] = process.argv.slice(2);
if (base.startsWith('-') || process.argv.length > 3) throw new Error('Uso: npm run images:budget -- [base]');

// Include staged, unstaged and untracked assets. A batch can supply its pre-load commit.
for (const args of [
	['diff', '--name-only', '--diff-filter=ACMRT', '-z', base],
	['ls-files', '--others', '--exclude-standard', '-z'],
]) {
	const names = execFileSync('git', [...args, '--', ...directories], { encoding: 'utf8' });
	for (const name of names.split('\0')) {
		if (/\.(?:jpe?g|png|webp|gif|avif)$/i.test(name)) files.add(name);
	}
}

let bytes = 0;
for (const entry of await readdir('dist', { recursive: true, withFileTypes: true })) {
	if (!entry.isFile()) continue;
	const file = path.join(entry.parentPath, entry.name);
	bytes += (await stat(file)).size;
	if (entry.name !== 'index.html' || !file.startsWith(path.join('dist', 'personas') + path.sep)) continue;
	const html = await readFile(file, 'utf8');
	for (const match of html.matchAll(/\/people\/([^/"'?#\s]+\.(?:jpe?g|png|webp|gif))/gi)) {
		profiles.add(decodeURIComponent(match[1]));
	}
}

console.log(`dist: ${(bytes / 1e6).toFixed(1)} MB. Imágenes nuevas o reemplazadas: ${files.size}`);
if (bytes > 900_000_000) console.warn('Alerta: dist supera el margen preventivo de 900 MB para Pages.');

for (const file of files) {
	const relative = file.slice('public/'.length);
	const source = (await stat(file)).size;
	const published = (await stat(path.join('dist', relative))).size;
	const profile = relative.startsWith('people/') && profiles.has(path.basename(relative));
	const limit = profile ? 250 : 100;
	console.log(`${file}: ${source} B original, ${published} B publicado, máximo publicado ${limit} KiB`);
	if (relative.startsWith('people/') && !profile && source > 200 * 1024) {
		console.warn(`Aviso: ${file} supera 200 KiB en origen. Para reparto se evalúa la copia publicada.`);
	}
	if (published > limit * 1024 || (profile && source > 250 * 1024)) {
		console.error(`Exceso de peso en ${file}. Revisá la fuente y repetí la optimización y el build.`);
		process.exitCode = 1;
	}
}
