import { execFileSync } from 'node:child_process';
import type { Movie } from '../types/movie';
import { getMoviePlatforms, getPlatformVariant } from './platforms.ts';
import { getArgentinaDateKey } from './home-editions.ts';

type Snapshot = Pick<Movie, 'slug' | 'year' | 'releasePlatform' | 'releasePlatforms'>;
type Revision = { date: string; before: Snapshot; after: Snapshot };
type Change = { movie: Movie; date: string; from: string; to: string; addition: boolean };

function platforms(movie: Snapshot) {
	return new Map(getMoviePlatforms(movie).map(label => [getPlatformVariant(label), label]));
}

function signature(movie: Snapshot) {
	return [...platforms(movie).keys()].sort().join(',');
}

// Revisions arrive newest first. A later removal or ambiguous edit supersedes
// the whole earlier card, even if one of its services is still present.
export function selectScreenChanges(movies: Movie[], revisions: Revision[], today: string): Change[] {
	const current = new Map(movies.map(movie => [movie.slug, movie]));
	const pendingCinema = new Map<string, Change>();
	const result: Change[] = [];
	for (const { date, before, after } of revisions) {
		const slug = after.slug;
		if (signature(before) === signature(after)) continue;
		const pending = pendingCinema.get(slug);
		pendingCinema.delete(slug);
		const movie = current.get(slug);
		current.delete(slug);
		if (before.slug !== slug || before.year !== after.year || date > today) continue;

		// Only bridge a documented exit from Cine through a single unknown state.
		if (pending && signature(before) === 'cine' && signature(after) === 'other-platforms'
			&& pending.movie.year === after.year && date <= pending.date) {
			result.push(pending);
		}
		if (!movie || movie.year !== after.year || signature(movie) !== signature(after)
			|| (movie.releaseDate && movie.releaseDate > today)) continue;

		const old = platforms(before);
		const next = platforms(after);
		if (old.size !== 1 || old.has('default') || next.has('default') || next.has('other-platforms')) continue;
		// The catalog uses Apple TV for both Store transactions and subscription.
		if (old.has('apple-tv') || next.has('apple-tv')) continue;
		const added = [...next].filter(([key]) => !old.has(key));
		if (added.length !== 1 || added[0][0] === 'cine') continue;
		const to = added[0][1];
		if (old.has('other-platforms') && next.size === 1) {
			pendingCinema.set(slug, { movie, date, from: 'Cine', to, addition: false });
			continue;
		}
		if (old.has('other-platforms')) continue;
		const [[key, from]] = old;
		// Two slots are not an exhaustive offer list. Don't infer a departure
		// when one provider displaced another on a full card.
		if (!next.has(key) && next.size !== 1) continue;
		result.push({ movie, date, from, to, addition: next.has(key) });
	}
	return result.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
}

function readRevisions(today: string): Revision[] {
	const start = new Date(today + 'T00:00:00-03:00');
	start.setUTCDate(start.getUTCDate() - 13);
	const options = { maxBuffer: 32 * 1024 * 1024, windowsHide: true };
	const log = execFileSync('git', ['log', '--first-parent', '--since=' + start.toISOString(),
		'--raw', '--no-abbrev', '--no-renames', '--format=@%ct', '--diff-filter=AM',
		'-GreleasePlatform', '--', 'src/data/movies/*.json'], options).toString();
	let date = '';
	const created = new Set<string>();
	const edits: { date: string; before: string; after: string }[] = [];
	for (const line of log.split('\n')) {
		if (line.startsWith('@')) date = getArgentinaDateKey(new Date(Number(line.slice(1)) * 1000));
		if (!line.startsWith(':')) continue;
		const [, , before, after, status, path] = line.split(/\s+/);
		if (created.has(path)) continue;
		if (status === 'A') created.add(path);
		else edits.push({ date, before, after });
	}
	if (!edits.length) return [];

	// One batch for all JSON blobs. Git reports lengths in bytes, including UTF-8.
	const ids = new Set(edits.flatMap(edit => [edit.before, edit.after]));
	const data = execFileSync('git', ['cat-file', '--batch'], { ...options, input: [...ids].join('\n') + '\n' });
	const snapshots = new Map<string, Snapshot>();
	let offset = 0;
	for (const id of ids) {
		const end = data.indexOf(10, offset);
		const size = Number(data.toString('ascii', offset, end).split(' ')[2]);
		offset = end + 1;
		snapshots.set(id, JSON.parse(data.toString('utf8', offset, offset + size).replace(/^\uFEFF/, '')));
		offset += size + 1;
	}
	return edits.map(({ date, before, after }) => ({ date, before: snapshots.get(before)!, after: snapshots.get(after)! }));
}

export function getScreenChanges(movies: Movie[]) {
	const today = getArgentinaDateKey();
	try {
		return selectScreenChanges(movies, readRevisions(today), today);
	} catch (error) {
		console.warn('Cambio de pantalla sin historial disponible', error instanceof Error ? error.name : 'Git');
		return [];
	}
}
