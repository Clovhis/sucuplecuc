import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const portraits = 'dist/people';
const profiles = 'dist/personas';
const fullSize = new Set();

// Keep the larger portraits on biography pages, including their social previews.
for (const entry of await readdir(profiles, { withFileTypes: true })) {
	if (!entry.isDirectory()) continue;
	const html = await readFile(path.join(profiles, entry.name, 'index.html'), 'utf8');
	for (const match of html.matchAll(/\/people\/([^/"'?#\s]+\.jpe?g)/gi)) {
		fullSize.add(decodeURIComponent(match[1]));
	}
}

// Trivia also receives these JPEG URLs from the server. Keep URLs and format stable.
const files = (await readdir(portraits)).filter(name => /\.jpe?g$/i.test(name) && !fullSize.has(name));
let saved = 0;
let optimized = 0;
async function worker() {
	while (files.length) {
		const file = path.join(portraits, files.pop());
		const original = await readFile(file);
		const image = sharp(original, { failOn: 'warning' });
		const { width, height } = await image.metadata();
		if (width <= 480 || height <= 600) continue;
		// Cover a 240 × 300 CSS pixel frame at 2x without cropping or enlarging.
		const result = await image.rotate()
			.resize(480, 600, { fit: 'outside', withoutEnlargement: true })
			.jpeg({ quality: 80, mozjpeg: true })
			.toBuffer();
		if (result.length >= original.length) continue;
		await writeFile(file, result);
		saved += original.length - result.length;
		optimized++;
	}
}

await Promise.all(Array.from({ length: 4 }, worker));
console.log(`Portraits: ${optimized} optimized, ${(saved / 1e6).toFixed(1)} MB saved.`);
