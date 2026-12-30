import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const migration = await readFile(new URL('../supabase/sql/movie_ratings_1_to_10.sql', import.meta.url), 'utf8');
const install = await readFile(new URL('../supabase/sql/movie_ratings.sql', import.meta.url), 'utf8');
const hardening = await readFile(new URL('../supabase/migrations/20261226140933_harden_movie_rating_views.sql', import.meta.url), 'utf8');
assert.ok(migration.replaceAll('\r', '').includes(hardening.replaceAll('\r', '').trim()));
assert.ok(install.endsWith(migration), 'Fresh installation and incremental migration must expose the same API');
try {
	await db.exec('create role anon; create role authenticated; create role service_role;');
	// PGlite has gen_random_uuid built in; Supabase installs pgcrypto separately.
	const baseline = execFileSync('git', ['show', 'origin/main:supabase/sql/movie_ratings.sql'], { encoding: 'utf8' });
	await db.exec(baseline.replace('create extension if not exists pgcrypto;', ''));
	await db.exec(`insert into public.movie_ratings (movie_slug, visitor_token, rating, updated_at) values
		('akira-1988', 'visitor-legacy-0001', 4, '2026-10-17'),
		('seven-samurai-1954', 'visitor-samurai-01', 5, '2026-10-17'),
		('los-siete-samurais-1954', 'visitor-samurai-01', 3, '2026-10-16'),
		('paprika-detective-de-los-suenos-2006', 'visitor-paprika-01', 4, '2026-10-17');`);
	await db.exec(`begin; ${hardening} commit;`);
	await db.exec(migration);
	await db.exec(migration); // A retry must not double existing votes.
	const one = async (sql) => (await db.query(sql)).rows[0];
	assert.equal((await one("select * from public.get_movie_rating_v2('akira-1988', 'visitor-legacy-0001')")).rating, 8);
	assert.equal((await one("select * from public.get_movie_rating('akira-1988', 'visitor-legacy-0001')")).rating, 4);
	assert.equal((await one("select count(*)::int as count from public.movie_ratings where movie_slug = 'los-siete-samurais-1954'")).count, 1);
	assert.equal((await one("select * from public.get_movie_rating_v2('seven-samurai-1954', 'visitor-samurai-01')")).rating, 10);
	assert.equal((await one("select * from public.get_movie_rating_v2('paprika-2006', 'visitor-paprika-01')")).rating, 8);
	await db.exec('set role anon;');
	for (const value of [1, 7, 10]) {
		await db.query("select public.submit_movie_rating_v2('akira-1988', 'visitor-new-00001', $1)", [value]);
		assert.equal((await one("select * from public.get_movie_rating_v2('akira-1988', 'visitor-new-00001')")).rating, value);
	}
	for (const value of [0, 11, null]) await assert.rejects(db.query("select public.submit_movie_rating_v2('akira-1988', 'visitor-new-00001', $1)", [value]), /between 1 and 10/);
	await assert.rejects(db.query("select public.submit_movie_rating_v2('akira-1988', 'short', 8)"), /too short/);
	await assert.rejects(db.query('select * from public.movie_ratings'), /permission denied/);
	assert.equal(Number((await one("select avg_rating from public.movie_rating_stats_v2 where movie_slug = 'akira-1988'")).avg_rating), 9);
	assert.equal(Number((await one("select avg_rating from public.movie_rating_stats where movie_slug = 'akira-1988'")).avg_rating), 4.5);
	await db.exec("select public.submit_movie_rating('akira-1988', 'visitor-new-00001', 3);");
	assert.equal((await one("select * from public.get_movie_rating_v2('akira-1988', 'visitor-new-00001')")).rating, 6, 'Cached clients must keep the legacy scale on updates');
	await db.exec('reset role;');
	for (const role of ['anon', 'authenticated']) {
		await db.exec(`set role ${role};`);
		for (const view of ['movie_rating_stats', 'movie_rating_stats_v2']) {
			const summary = await one(`select * from public.${view} where movie_slug='akira-1988'`);
			assert.deepEqual(Object.keys(summary), ['movie_slug', 'avg_rating', 'vote_count']);
			assert.equal(summary.vote_count, 2);
			assert.equal(Number(summary.avg_rating), view.endsWith('_v2') ? 7 : 3.5);
		}
		await assert.rejects(db.query('select * from cineposta_ratings_private.summary'), /permission denied/);
		await assert.rejects(db.query('select visitor_token from public.movie_ratings'), /permission denied/);
		await assert.rejects(db.query('update public.movie_ratings set rating=1'), /permission denied/);
		await db.exec('reset role;');
	}
	await db.exec(install.replace('create extension if not exists pgcrypto;', ''));
	assert.equal((await one("select * from public.get_movie_rating_v2('akira-1988', 'visitor-legacy-0001')")).rating, 8);

	const retirement = await readFile(new URL('../supabase/migrations/20261229214500_retire_movie_ratings.sql', import.meta.url), 'utf8');
	const snapshot = () => db.query('select * from public.movie_ratings order by movie_slug, visitor_token');
	const before = await snapshot();
	for (let i = 0; i < 2; i++) await db.exec(`begin; ${retirement} commit;`);
	for (const role of ['anon', 'authenticated']) {
		await db.exec(`set role ${role};`);
		for (const suffix of ['', '_v2']) {
			for (const query of [
				`select * from public.movie_rating_stats${suffix}`,
				`select * from public.get_movie_rating${suffix}('akira-1988', 'visitor-legacy-0001')`,
				`select public.submit_movie_rating${suffix}('akira-1988', 'visitor-legacy-0001', 4)`,
			]) await assert.rejects(db.query(query), { code: '42501' });
		}
		await assert.rejects(db.query('select * from public.movie_ratings'), { code: '42501' });
		await db.exec('reset role;');
	}
	assert.deepEqual((await snapshot()).rows, before.rows);
	console.log('PostgreSQL: legacy migrations, vote retirement, permissions and preserved history verified.');
} finally { await db.close(); }
