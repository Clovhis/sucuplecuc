import test from 'node:test';
import assert from 'node:assert/strict';
import { selectScreenChanges } from '../src/lib/screen-changes.ts';

const today = '2026-12-23';
const snapshot = (...releasePlatforms) => ({
	slug: 'ejemplo', year: 2025, releasePlatform: releasePlatforms[0], releasePlatforms,
});
const cine = snapshot('Cine');
const netflix = snapshot('Netflix');
const prime = snapshot('Prime Video');
const unknown = snapshot('Otras plataformas');
const both = snapshot('Netflix', 'Prime Video');
const edit = (before, after, date = today) => ({ before, after, date });

test('distinguishes transfers from additions regardless of primary ordering', () => {
	const [move] = selectScreenChanges([netflix], [edit(prime, netflix)], today);
	assert.deepEqual(move, { movie: netflix, from: 'Prime Video', to: 'Netflix', addition: false, date: today });
	const [added] = selectScreenChanges([both], [edit(prime, both)], today);
	assert.deepEqual(added, { movie: both, from: 'Prime Video', to: 'Netflix', addition: true, date: today });
});

test('requires actual cinema history to bridge an unconfirmed interval', () => {
	const arrival = edit(unknown, netflix);
	assert.deepEqual(selectScreenChanges([netflix], [arrival], today), []);
	const [move] = selectScreenChanges([netflix], [arrival, edit(cine, unknown, '2026-12-16')], today);
	assert.equal(move.from, 'Cine');
	assert.equal(move.date, today);
});

test('omits removals, slot substitutions, transactional ambiguity, reorders, aliases and future movies', () => {
	for (const revision of [
		edit(snapshot('Cine', 'Netflix'), netflix), edit(both, snapshot('Netflix', 'MUBI')),
		edit(cine, snapshot('Apple TV')), edit(both, snapshot('Prime Video', 'Netflix')),
		edit(snapshot('Paramount Plus'), snapshot('Paramount+')), edit(cine, unknown),
		edit(prime, netflix, '2026-12-24'), edit(prime, { ...netflix, releaseDate: '2026-12-24' }),
	]) assert.deepEqual(selectScreenChanges([revision.after], [revision], today), []);
});

test('a later removal invalidates a previous addition and the current catalog must agree', () => {
	assert.deepEqual(selectScreenChanges([prime], [edit(both, prime), edit(prime, both)], today), []);
	assert.deepEqual(selectScreenChanges([prime], [edit(cine, netflix)], today), []);
	assert.deepEqual(selectScreenChanges([], [edit(cine, netflix)], today), []);
});
