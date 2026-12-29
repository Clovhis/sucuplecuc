import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMovieSearch, parseMovieQuery, matchesParsedQuery } from '../src/lib/movie-search.ts';
import { encodeHomeSearchIndex, decodeHomeSearchIndex } from '../src/lib/home-search-codec.ts';
import { readFile } from 'node:fs/promises';

function movie(slug, title, year, director, cast, genres, platforms, score, extra = {}) {
	const norm = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
	return { slug, title, year: String(year), normalizedTitle: norm(title), normalizedOriginalTitle: '', searchAliases: '', searchDirector: norm(director), searchCast: norm(cast), searchable: norm(`${title} ${year} ${director} ${cast}`), primaryGenre: genres[0], genres, subgenres: [], platforms, score, ...extra };
}
const records = [
	movie('shining', 'El resplandor', 1980, 'Stanley Kubrick', 'Jack Nicholson', ['terror', 'culto'], ['hbo max'], 9, { normalizedOriginalTitle: 'the shining' }),
	movie('space', '2001: Odisea del espacio', 1968, 'Stanley Kubrick', 'Keir Dullea', ['sci-fi'], ['hbo max'], 10),
	movie('fight', 'El club de la pelea', 1999, 'David Fincher', 'Brad Pitt | Edward Norton', ['drama'], ['netflix'], 8, { normalizedOriginalTitle: 'fight club', searchAliases: 'el club de la lucha' }),
	movie('seven', 'Seven', 1995, 'David Fincher', 'Brad Pitt | Morgan Freeman', ['thriller'], ['hbo max'], 8),
	movie('alien', 'Alien', 1979, 'Ridley Scott', 'Sigourney Weaver', ['terror', 'sci-fi'], ['disney plus'], 9),
	movie('unranked', 'Sin puntaje', 1985, 'Alguien', '', ['sci-fi'], ['netflix'], null),
	movie('mention', 'Una entrevista', 2026, 'Alguien', '', ['documental'], ['netflix'], 5, { searchable: 'un documental que menciona a brad pitt y stanley kubrick' }),
	movie('1984', '1984', 1984, 'Michael Radford', 'John Hurt', ['drama'], ['netflix'], 7),
	movie('musical', 'Una animación musical', 1988, '', '', ['animacion', 'musical'], ['netflix'], 7),
];
const engine = await createMovieSearch(records);
const search = (query) => [...engine.search(query).ranks.keys()].sort();

test('interpreta los cuatro ejemplos, sin falsos positivos por menciones en sinopsis', () => {
	assert.deepEqual(search('película vieja de Kubrick'), ['shining', 'space']);
	assert.deepEqual(search('terror de los 80'), ['shining']);
	assert.deepEqual(search('Brad Pitt en Netflix'), ['fight']);
	assert.deepEqual(search('ciencia ficción con más de 8 puntos'), ['space']);
});
test('títulos originales, alternativos y errores de escritura', () => {
	assert.equal(search('the shining')[0], 'shining');
	assert.deepEqual(search('EL RESPLÁNDOR'), ['shining']);
	assert.deepEqual(search('el club de la lucha'), ['fight']);
	assert.deepEqual(search('pelicula de Kubrik'), ['shining', 'space']);
	assert.deepEqual(search('Bradd Pitt en Netflx'), ['fight']);
	assert.deepEqual(search('resplndor'), ['shining']);
	assert.deepEqual(search('shinnig'), ['shining']);
	assert.deepEqual(search('pelicula de Kubrcik'), ['shining', 'space']);
});
test('protege títulos numéricos y palabras entre comillas', () => {
	assert.deepEqual(search('2001: Odisea del espacio'), ['space']);
	assert.deepEqual(search('1984'), ['1984']);
	assert.equal(engine.search('1984').parsed.minYear, null);
	assert.equal(engine.search('1984 en Netflix').parsed.minYear, null);
	assert.equal(engine.search('1984 en Netflix').parsed.text, '1984');
	assert.equal(engine.search('desde 1984 en Netflix').parsed.minYear, 1984);
	assert.equal(engine.search('entre 1980 y 1984 en Netflix').parsed.maxYear, 1984);
	assert.equal(engine.search('"terror"').parsed.genres.length, 0);
	assert.deepEqual(search('"2001: Odisea del espacio"'), ['space']);
});
test('puntajes estrictos, inclusivos, decimales, rangos y sin rankear', () => {
	assert.deepEqual(search('sci-fi con más de 8 puntos'), ['space']);
	assert.deepEqual(search('sci-fi con al menos 8 puntos'), ['space']);
	assert.deepEqual(search('score >= 9'), ['alien', 'shining', 'space']);
	assert.deepEqual(search('>= 9'), ['alien', 'shining', 'space']);
	assert.deepEqual(search('menos de 8 puntos'), ['1984', 'mention', 'musical']);
	assert.deepEqual(search('más de 8,5 puntos'), ['alien', 'shining', 'space']);
	assert.deepEqual(search('entre 8 y 9 puntos'), ['alien', 'fight', 'seven', 'shining']);
	assert.equal(matchesParsedQuery(records[5], parseMovieQuery('hasta 9 puntos')), false);
});
test('años, décadas y rangos nunca se tratan como puntajes', () => {
	for (const query of ['terror de los 80', 'terror de la década del 80', 'terror 1980s', 'terror 80s']) assert.deepEqual(search(query), ['shining']);
	assert.deepEqual(search('entre 1980 y 1989'), ['1984', 'musical', 'shining', 'unranked']);
	assert.deepEqual(search('antes de 1970'), ['space']);
	assert.deepEqual(search('después de 2020'), ['mention']);
	assert.equal(parseMovieQuery('más de 1980').minScore, null);
});

test('los límites acumulados se intersectan y no amplían una restricción anterior', () => {
	assert.deepEqual(search('de los 80 antes de 2000'), ['1984', 'musical', 'shining', 'unranked']);
	assert.deepEqual(search('antes de 2000 de los 80'), ['1984', 'musical', 'shining', 'unranked']);
	assert.deepEqual(search('más de 8 puntos y al menos 7 puntos'), ['alien', 'shining', 'space']);
	assert.deepEqual(search('menos de 8 puntos y hasta 9 puntos'), ['1984', 'mention', 'musical']);
	assert.deepEqual(search('antes de 1980 y después de 2000'), []);
	assert.deepEqual(search('más de 8 puntos y menos de 7 puntos'), []);
});
test('roles, sinónimos, límites y filtros comparten semántica con los controles', () => {
	assert.deepEqual(search('dirigida por Brad Pitt'), []);
	assert.deepEqual(search('con el actor Brad Pitt'), ['fight', 'seven']);
	assert.deepEqual(search('musical de los 80'), ['musical']);
	assert.deepEqual(search('terror de culto'), ['shining']);
	assert.deepEqual(search('ciencia ficcion de culto'), []);
	assert.deepEqual(search('suspenso en Max'), ['seven']);
	assert.deepEqual(search('terror en Disney+'), ['alien']);
	assert.deepEqual(search('terror en Netflix'), []);
	assert.deepEqual(search('noexistezzzz'), []);
	assert.doesNotThrow(() => engine.search('z'.repeat(10000)));
});
test('el ranking antepone un título exacto a una sinopsis, y cachea al cambiar filtros', () => {
	const result = engine.search('Alien');
	assert.equal([...result.ranks].sort((a, b) => a[1] - b[1])[0][0], 'alien');
	assert.equal(engine.search('Alien'), result);
});

test('los estrenos combinan novedad, lugar y proveedor sin perder títulos exactos', async () => {
	const source = [
		movie('salas', 'En la sala', 2026, '', '', ['terror'], ['cine'], 8, { recentPremiere: true }),
		movie('mixta', 'En ambos', 2026, '', '', ['terror'], ['cine', 'netflix'], 7, { recentPremiere: true }),
		movie('proveedor', 'En casa', 2026, '', '', ['terror'], ['netflix'], 8, { recentPremiere: true }),
		movie('generica', 'Sin confirmar', 2026, '', '', ['terror'], ['otras plataformas'], 7, { recentPremiere: true }),
		movie('clasica', 'Una película clásica', 1980, '', '', ['terror'], ['cine.ar'], 9),
	];
	const engine = await createMovieSearch(source);
	const hits = (query) => [...engine.search(query).ranks.keys()].sort();
	assert.deepEqual(hits('estrenos en cines'), ['mixta', 'salas']);
	assert.deepEqual(hits('estrenos de plataforma'), ['mixta', 'proveedor']);
	assert.deepEqual(hits('estrenos de cine en Netflix'), ['mixta']);
	assert.deepEqual(hits('estrenos de terror en Netflix con 8 puntos o más'), ['proveedor']);
	assert.deepEqual(hits('estrenos en CINE.AR'), []);
	const titleEngine = await createMovieSearch([movie('titulo', 'Estrenos de cine', 1980, '', '', ['terror'], ['cine.ar'], 9)]);
	assert.deepEqual([...titleEngine.search('Estrenos de cine').ranks.keys()], ['titulo']);
	assert.deepEqual([...titleEngine.search('"Estrenos de cine"').ranks.keys()], ['titulo']);
});

test('un título conocido no coincide por accidente con otra palabra o una etiqueta', async () => {
	const source = [...records, movie('brave', 'Valiente', 2012, '', '', ['animacion'], ['disney plus'], 7)];
	const engine = await createMovieSearch(source);
	assert.deepEqual([...engine.search('Alien').ranks.keys()], ['alien']);
	assert.deepEqual([...engine.search('Alien en Netflix').ranks.keys()], []);
});

test('una palabra de título tiene prioridad sobre correcciones, apellidos y personajes', async () => {
	const search = await createMovieSearch([
		movie('viaje', 'El hobbit: Un viaje inesperado', 2012, 'Peter Jackson', 'Martin Freeman', ['aventura'], ['prime video'], 8),
		movie('smaug', 'La desolación de Smaug', 2013, 'Peter Jackson', 'Martin Freeman', ['aventura'], ['prime video'], 8, { normalizedOriginalTitle: 'the hobbit: the desolation of smaug' }),
		movie('crimen', 'Crimen perfecto', 2007, 'Gregory Hoblit', 'Anthony Hopkins', ['thriller'], ['netflix'], 7),
		movie('piedra', 'La piedra filosofal', 2001, 'Chris Columbus', 'Daniel Radcliffe', ['aventura'], [], 8, { searchAliases: 'harry potter y la piedra filosofal' }),
		movie('actor', 'Otra historia', 2003, '', 'Ryan Potter', ['drama'], [], 7),
		movie('robot', 'Un robot perdido', 2019, '', '', ['drama'], [], 8),
		movie('personaje', 'Otra misión', 2018, '', '', ['drama'], [], 7, { searchCharacters: [{ character: 'Robot', actor: 'Ada Ruiz' }] }),
		movie('spider', 'Spider-Man: De regreso a casa', 2017, '', '', ['accion'], [], 7),
	]);
	const ranked = (query) => [...search.search(query).ranks].sort((a, b) => a[1] - b[1]).map(([slug]) => slug);
	for (const query of ['hobbit', 'El Hobbit', 'la trilogía del hobbit', 'pelis del hobbit en Prime', '"hobbit"']) {
		assert.deepEqual(ranked(query).sort(), ['smaug', 'viaje'], query);
		assert.doesNotMatch(search.search(query).explanation, /aproximada/);
	}
	assert.deepEqual(ranked('hobbit 2013'), ['smaug']);
	assert.deepEqual(ranked('hobbit en Netflix'), []);
	assert.deepEqual(ranked('hobit').slice(0, 2).sort(), ['smaug', 'viaje']);
	assert.deepEqual(ranked('director Hoblit'), ['crimen']);
	assert.deepEqual(ranked('Potter'), ['piedra', 'actor']);
	assert.deepEqual(ranked('actor Potter'), ['actor']);
	assert.deepEqual(ranked('robot').sort(), ['personaje', 'robot']);
	assert.deepEqual(ranked('robot perdido'), ['robot']);
	assert.deepEqual(ranked('spiderman'), ['spider']);
});

test('decodifica sin perder campos y rechaza formatos o referencias inválidas', async () => {
	const source = [{ ...records[0], searchCharacters: [], normalizedMeta: '1980 · terror · hbo max jack nicholson', releaseTimestamp: 0, recentPremiere: false, url: '/peliculas/shining/', posterUrl: '/assets/posters/1980/shining.webp', meta: '1980 · Terror · HBO Max', cast: 'Jack Nicholson', card: { verdictLabel: 'Obra maestra', verdictClass: 'badge--recomendada', genreLabels: ['Terror'], audienceRating: '+16', cult: true, platformLabels: ['HBO Max'] } }];
	assert.deepEqual(decodeHomeSearchIndex(encodeHomeSearchIndex(source)), source);
	const old = encodeHomeSearchIndex(source);
	old.version = 2; old.movies = old.movies.map((row) => [...row.slice(0, 8), ...row.slice(9)]);
	assert.deepEqual(decodeHomeSearchIndex(old), source);
	assert.throws(() => decodeHomeSearchIndex({ version: 99, movies: [], cards: [] }));
	const invalid = encodeHomeSearchIndex(source.slice(0, 1));
	invalid.movies[0][invalid.movies[0].length - 1] = 9999;
	assert.throws(() => decodeHomeSearchIndex(invalid));
});

test('la duración viaja en el índice y distingue límites inclusivos de exclusivos', async () => {
	const source = records.slice(0, 3).map((entry, i) => ({
		...entry, runtimeMinutes: [89, 90, undefined][i], card: {}, meta: '', cast: '',
	}));
	const payload = encodeHomeSearchIndex(source);
	const search = await createMovieSearch(decodeHomeSearchIndex(JSON.parse(JSON.stringify(payload))));
	assert.deepEqual([...search.search('menos de una hora y media').ranks.keys()], ['shining']);
	assert.deepEqual([...search.search('hasta 90 minutos').ranks.keys()], ['shining', 'space']);
	delete payload.runtimeMinutes;
	assert.ok(decodeHomeSearchIndex(payload).every((entry) => entry.runtimeMinutes === undefined));
});

test('las altas semanales entran por título y original sin exigir alias ni cambiar el motor', async () => {
	const added = movie('weekly-fixture', 'Película semanal', 2026, 'Directora nueva', 'Actriz nueva', ['drama'], ['netflix'], 7, { normalizedOriginalTitle: 'weekly release', searchable: 'pelicula semanal weekly release directora nueva actriz nueva' });
	const search = await createMovieSearch([...records, added]);
	assert.equal(search.search('weekly release').ranks.get('weekly-fixture'), 0);
	assert.equal(search.search('Película semanal').ranks.get('weekly-fixture'), 0);
});

test('negaciones simples, décadas escritas, años y texto no latino no producen búsquedas amplias', () => {
	assert.deepEqual(search('terror sin gore'), ['alien', 'shining']);
	assert.deepEqual(search('terror de los ochenta'), ['shining']);
	assert.deepEqual(search('año 1984'), ['1984']);
	assert.deepEqual(search('不存在的電影'), []);
	assert.deepEqual(search('"brad freeman"'), []);
	assert.deepEqual(search('actor Brad Freeman'), []);
});

test('cada alias adicional conserva película, año y URL de su evidencia', async () => {
	const { entries } = JSON.parse(await readFile('src/data/movie-search-aliases.json', 'utf8'));
	for (const entry of entries) {
		const movie = JSON.parse(await readFile(`src/data/movies/${entry.slug}.json`, 'utf8'));
		assert.equal(movie.year, entry.year);
		assert.ok(entry.titles.length);
		for (const title of entry.titles) {
			assert.ok(title.title.trim());
			assert.match(title.source, /^https:\/\/(?:www\.justwatch\.com|(?:m\.|www\.)?cinesargentinos\.com\.ar|tv\.apple\.com)\//);
			if (new URL(title.source).hostname === 'tv.apple.com') assert.ok(new URL(title.source).pathname.startsWith('/ar/'));
			assert.ok(['AR','ES','US'].includes(title.region));
		}
	}
});


test('personajes exactos y variantes verificadas respetan filtros y no amplían por aproximación', async () => {
 const source = [
  movie('pirates', 'Piratas', 2003, '', 'Johnny Depp', ['aventura'], ['disney plus'], 8, { searchCharacters: [{ actor: 'Johnny Depp', character: 'Captain Jack Sparrow / Personaje Ficticio', variants: ['Jack Sparrow'] }] }),
  movie('other', 'Otro filme', 2004, '', 'Actor', ['drama'], ['netflix'], 6, { searchable: 'jack sparrow es mencionado' }),
 ];
 const engine = await createMovieSearch(source);
 const result = engine.search('películas con Jack Sparrow en Disney+');
 assert.deepEqual([...result.ranks.keys()], ['pirates']);
 assert.deepEqual(result.characterMatches.get('pirates'), [{ actor: 'Johnny Depp', character: 'Captain Jack Sparrow / Personaje Ficticio' }]);
 assert.deepEqual([...engine.search('Jack Sparrow en Netflix').ranks.keys()], []);
 assert.deepEqual([...engine.search('Jack Sparrow').ranks.keys()], ['pirates']);
 assert.equal(engine.search('Jack Sparro').characterMatches.size, 0);
 assert.deepEqual([...engine.search('Captain Jack Sparrow').characterMatches.keys()], ['pirates']);
 assert.deepEqual([...engine.search('Personaje Ficticio').characterMatches.keys()], ['pirates']);
});
