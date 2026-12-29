import MiniSearch from 'minisearch';
import type { HomeMovieRecord } from '../types/home-catalog';
import { matchesAnyFilterValue, matchesCatalogGenre } from './catalog-filters.ts';

export const normalizeQuery = (value: string): string => value.toLowerCase().normalize('NFD')
	.replace(/[\u0300-\u036f]/g, '').replace(/[–—]/g, '-').replace(/[^\p{L}\p{N}+<>=.,"\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
const words = (value: string): string[] => value.match(/[\p{L}\p{N}]+/gu) ?? [];
const characterTerms = (credit: { character: string; variants?: string[] }): string[] => [credit.character, ...credit.character.split(' / ').map((name) => name.trim()), ...(credit.variants ?? [])];
const stopWords = new Set('pelicula peliculas peli pelis filme filmes cine una un el la los las de del en con por para que sea sean quiero ver buscar buscame mostrar mostrame algo y o'.split(' '));
const genreAliases: Record<string, string[]> = {
	accion: ['accion', 'action'], comedia: ['comedia', 'comedias', 'comedy'],
	documental: ['documental', 'documentales'], terror: ['terror', 'horror', 'miedo'],
	drama: ['drama', 'dramas'], thriller: ['thriller', 'suspenso', 'suspense'],
	'sci-fi': ['ciencia ficcion', 'sci fi', 'scifi', 'sci-fi'],
	superheroes: ['superheroes'], animacion: ['animacion', 'animada', 'animadas', 'dibujos animados'],
	anime: ['anime'], romance: ['romance', 'romantica', 'romanticas'], musical: ['musical', 'musicales'],
	crimen: ['crimen', 'criminal', 'policial', 'policiales'], aventura: ['aventura', 'aventuras'],
	guerra: ['guerra', 'belica', 'belicas'], culto: ['de culto'],
	'pelicula-nacional': ['argentina', 'argentinas', 'argentino', 'argentinos', 'nacional', 'nacionales'],
};
const subgenreAliases: Record<string, string[]> = {
	gore: ['gore'], slasher: ['slasher'], 'found-footage': ['found footage', 'metraje encontrado'],
	romcom: ['comedia romantica', 'comedias romanticas', 'romcom'], 'body-horror': ['body horror', 'terror corporal'],
	psychological: ['psicologico', 'psicologica'], supernatural: ['sobrenatural'], heist: ['heist', 'robos'],
	'road-movie': ['road movie'], 'coming-of-age': ['coming of age'], mockumentary: ['mockumentary', 'falso documental'],
	exploitation: ['exploitation'],
};
const platformAliases: Record<string, string[]> = {
	netflix: ['netflix'], 'hbo max': ['hbo max', 'hbo', 'max'],
	'disney plus': ['disney plus', 'disney+', 'disney'], 'prime video': ['amazon prime video', 'amazon prime', 'prime video', 'prime'],
	'paramount plus': ['paramount plus', 'paramount+', 'paramount'], 'apple tv': ['apple tv+', 'apple tv', 'apple'],
	'mercado play': ['mercado play'], 'cine.ar': ['cine ar', 'cine.ar', 'en cine ar', 'en cine.ar'], cine: ['en el cine', 'en cine', 'en cines', 'en salas', 'en cartelera'],
	flow: ['personal flow', 'flow'], mubi: ['mubi'], crunchyroll: ['crunchyroll'], 'otras plataformas': ['otras plataformas'],
};

type FacetKind = 'genres' | 'subgenres' | 'platforms';
const editorialGenreIds = new Set(['superheroes', 'pelicula-nacional', 'guerra', 'culto', 'oscar-mejor-pelicula']);
type Alias = { phrase: string; value: string; kind: FacetKind };
const aliases: Alias[] = Object.entries({ genres: genreAliases, subgenres: subgenreAliases, platforms: platformAliases })
	.flatMap(([kind, values]) => Object.entries(values).flatMap(([value, phrases]) => phrases.map((phrase) => ({ phrase, value, kind: kind as FacetKind }))))
	.sort((a, b) => b.phrase.length - a.phrase.length);
const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const aliasesByPhrase = new Map(aliases.map((alias) => [alias.phrase, alias]));
const exactFacetPattern = new RegExp(`(^|[\\s,.])(?:(sin|excepto|ni)\\s+)?(${aliases.map(({ phrase }) => escapeRegex(phrase)).join('|')})(?=$|[\\s,.])`, 'g');
const typoFacetAliases = aliases.filter(({ phrase }) => phrase.length >= 5 && !phrase.includes(' '));
const numberPattern = '(10|[0-9](?:[.,][0-9])?)(?![0-9])';
const premierePattern = /\b(?:estrenos?(?: recientes?)?|recien estrenad[oa]s?|que se estreno)\b(?: (?:de|del|en)(?: (?:el|las))? (cartelera|cines?|salas|plataformas?|streaming)\b(?![. ]ar\b))?/g;

export interface ParsedMovieQuery {
	text: string;
	genres: string[];
	editorialFilters: string[];
	subgenres: string[];
	platforms: string[];
	recentPremiere: boolean;
	premiereVenue: 'cine' | 'streaming' | null;
	castMember: string;
	minMinutes: number | null;
	maxMinutes: number | null;
	minYear: number | null;
	maxYear: number | null;
	minScore: number | null;
	maxScore: number | null;
	role: 'searchDirector' | 'searchCast' | null;
	labels: string[];
	excludedGenres: string[];
	excludedSubgenres: string[];
	excludedPlatforms: string[];
	phrases: string[];
}

// A single insertion, deletion, substitution or adjacent transposition. Only used
// for long, unambiguous facet names; never fuzzy-match dates or numeric scores.
function oneTypo(a: string, b: string): boolean {
	if (a === b) return true;
	if (Math.abs(a.length - b.length) > 1) return false;
	if (a.length === b.length) {
		const differences = [...a].flatMap((char, i) => char === b[i] ? [] : [i]);
		return differences.length === 1 || (differences.length === 2 && differences[1] === differences[0] + 1 &&
			a[differences[0]] === b[differences[1]] && a[differences[1]] === b[differences[0]]);
	}
	const [shorter, longer] = a.length < b.length ? [a, b] : [b, a];
	let i = 0;
	while (i < shorter.length && shorter[i] === longer[i]) i++;
	return shorter.slice(i) === longer.slice(i + 1);
}

export function parseMovieQuery(raw: string, titles: ReadonlySet<string> = new Set(), names?: ReadonlySet<string>, directors?: ReadonlySet<string>, titleWords?: ReadonlySet<string>): ParsedMovieQuery {
	let query = normalizeQuery(raw.slice(0, 300));
	const parsed: ParsedMovieQuery = { text: '', castMember: '', minMinutes: null, maxMinutes: null, genres: [], editorialFilters: [], subgenres: [], platforms: [], recentPremiere: false, premiereVenue: null, minYear: null, maxYear: null, minScore: null, maxScore: null, role: null, labels: [], excludedGenres: [], excludedSubgenres: [], excludedPlatforms: [], phrases: [] };
	const intersectRange = (minKey: 'minYear' | 'minScore' | 'minMinutes', maxKey: 'maxYear' | 'maxScore' | 'maxMinutes', min: number | null, max: number | null): void => {
		if (min !== null) parsed[minKey] = Math.max(parsed[minKey] ?? min, min);
		if (max !== null) parsed[maxKey] = Math.min(parsed[maxKey] ?? max, max);
	};
	const years = (min: number | null, max: number | null): void => intersectRange('minYear', 'maxYear', min, max);
	const scores = (min: number | null, max: number | null): void => intersectRange('minScore', 'maxScore', min, max);
	const protectedText: string[] = [];
	const protect = (text: string): string => { protectedText.push(text); return ` zprotected${protectedText.length - 1}z `; };
	// Quotes and known titles win over facet words/numbers: "1984", Max,
	// 2001: Odisea del espacio, etc. Only whole titles, never arbitrary substrings.
	query = query.replace(/"([^"]+)"/g, (_, text: string) => { parsed.phrases.push(text); return protect(text); });
	const tokens = query.split(' ');
	for (let i = 0; i < tokens.length; i++) {
		for (let end = tokens.length; end > i; end--) {
			const phrase = tokens.slice(i, end).join(' ');
			const numericTitleWithPlatform = /^\d{4}$/.test(phrase) && tokens[end] === 'en' &&
				tokens.slice(0, i).every((token) => stopWords.has(token)) && !/^(de|del)$/.test(tokens[i - 1] ?? '');
			if ((titles.has(phrase) && (end - i > 1 || tokens.length === 1 || numericTitleWithPlatform)) || (end - i > 1 && names?.has(phrase))) {
				tokens.splice(i, end - i, protect(phrase).trim());
				break;
			}
		}
	}
	query = tokens.join(' ');
	query = query.replace(/^(?:la )?(?:saga|trilogia) (?:de |del )?(?=\S)/, '');
	query = query.replace(premierePattern, (_, venue?: string) => {
		parsed.recentPremiere = true;
		if (venue) parsed.premiereVenue = /^(?:plataforma|streaming)/.test(venue) ? 'streaming' : 'cine';
		return ' ';
	});
	query = query.replace(/\bque (?:peliculas? )?(?:hay(?: para ver)?|puedo ver|estan dando) (?=en (?:cartelera|salas|cines?|el cine)\b)/g, ' ');
	const score = (value: string): number => Number(value.replace(',', '.'));
	// Consume explicit time units before a small number can be read as a score.
	query = query.replace(/\b(menos de|mas de|hasta|al menos|como maximo|como minimo|de)?\s*\b(\d+(?:[.,]\d+)?|una?|dos|tres) (minutos?|mins?|horas?)( y media)?\b/g, (_, operator: string, amount: string, unit: string, half: string) => {
		const value = ({ una: 1, un: 1, dos: 2, tres: 3 }[amount] ?? score(amount));
		const minutes = unit.startsWith('hora') ? value * 60 + (half ? 30 : 0) : value;
		const lower = operator === 'mas de' ? Math.floor(minutes) + 1 : Math.ceil(minutes);
		const upper = operator === 'menos de' ? Math.ceil(minutes) - 1 : Math.floor(minutes);
		intersectRange('minMinutes', 'maxMinutes',
			['menos de', 'hasta', 'como maximo'].includes(operator) ? null : lower,
			['mas de', 'al menos', 'como minimo'].includes(operator) ? null : upper);
		return ' ';
	});
	query = query.replace(new RegExp(`\\b${numberPattern} puntos? o (mas|menos)\\b`, 'g'), (_, value: string, direction: string) => {
		scores(direction === 'mas' ? score(value) : null, direction === 'menos' ? score(value) : null);
		return ' ';
	});
	query = query.replace(new RegExp(`\\bentre ${numberPattern} y ${numberPattern} (?:puntos?|estrellas?)\\b`, 'g'), (_, low: string, high: string) => {
		scores(score(low), score(high)); return ' ';
	});
	query = query.replace(new RegExp(`(?:\\b(?:score|puntaje|puntuacion|nota)\\s*)?(?:\\b(mas de|mayor (?:a|que)|menos de|menor (?:a|que)|al menos|minimo(?: de)?|como minimo|hasta|como maximo|maximo(?: de)?)\\s*|([<>]=?|=)\\s*)${numberPattern}(?:\\s*(?:puntos?|estrellas?|de score))?`, 'g'), (_, operator: string, symbol: string, value: string) => {
		const n = score(value);
		const op = symbol || ({ 'mas de': '>', 'mayor a': '>', 'mayor que': '>', 'menos de': '<', 'menor a': '<', 'menor que': '<', hasta: '<=', 'como maximo': '<=', maximo: '<=', 'maximo de': '<=' }[operator] ?? '>=');
		if (op === '>') scores(Math.floor(n) + 1, null);
		else if (op === '>=') scores(n, null);
		else if (op === '<') scores(null, Math.ceil(n) - 1);
		else if (op === '<=') scores(null, n);
		else scores(n, n);
		return ' ';
	});
	query = query.replace(new RegExp(`\\b(?:score|puntaje|puntuacion|nota)(?: de)? ${numberPattern}(?:\\s*puntos?)?\\b`, 'g'), (_, value: string) => {
		scores(score(value), score(value)); return ' ';
	});
	query = query.replace(/\b(?:entre ((?:18|19|20)\d{2}) y |(?:(?:de|desde) )?((?:18|19|20)\d{2})(?: +(?:a|hasta) +| *- *))((?:18|19|20)\d{2})\b/g, (_, between: string, from: string, high: string) => {
		years(Number(between ?? from), Number(high)); return ' ';
	});
	const decadeNames: Record<string, number> = { veinte: 2020, treinta: 1930, cuarenta: 1940, cincuenta: 1950, sesenta: 1960, setenta: 1970, ochenta: 1980, noventa: 1990 };
	query = query.replace(/\b(?:de )?(?:los |anos )?(veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)\b/g, (_, decade: string) => {
		years(decadeNames[decade], decadeNames[decade] + 9); return ' ';
	});
	query = query.replace(/\b(?:de (?:la )?decada (?:de|del)|(?:de )?(?:los(?: anos)?|anos)) ((?:(?:19|20)\d{2})|\d{2})\b|\b((?:19|20)?\d{2})s\b/g, (_, decade: string, suffix: string) => {
		const n = Number(decade ?? suffix);
		const year = n < 100 ? (n <= 20 ? 2000 : 1900) + n : n;
		const start = Math.floor(year / 10) * 10;
		years(start, start + 9); return ' ';
	});
	query = query.replace(/\b(antes de|anterior(?:es)? a|despues de|posterior(?:es)? a|desde|a partir de|hasta)(?: el ano)? ((?:18|19|20)\d{2})\b/g, (_, operator: string, year: string) => {
		const value = Number(year);
		if (/^(antes|anterior)/.test(operator)) years(null, value - 1);
		else if (operator === 'hasta') years(null, value);
		else years(value + (/^(despues|posterior)/.test(operator) ? 1 : 0), null);
		return ' ';
	});
	query = query.replace(/\b(?:viejas?|antiguas?|clasicas?|clasicos?)\b/g, () => { years(null, 1999); return ' '; });
	query = query.replace(/\b(?:del? (?:ano )?|ano )?((?:18|19|20)\d{2})\b/g, (_, year: string) => {
		years(Number(year), Number(year)); return ' ';
	});
	const exclusions = { genres: parsed.excludedGenres, subgenres: parsed.excludedSubgenres, platforms: parsed.excludedPlatforms };
	const addFacet = (alias: Alias, negate: boolean): string => {
		const target = negate ? exclusions[alias.kind] : parsed[alias.kind];
		if (!target.includes(alias.value)) target.push(alias.value);
		return ' ';
	};
	// Longest phrases first keeps "comedia romántica" and CINE.AR intact.
	query = query.replace(exactFacetPattern, (_, _boundary: string, negation: string, phrase: string) => addFacet(aliasesByPhrase.get(phrase)!, Boolean(negation)));
	query = query.replace(/(^|[\s,.])(?:(sin|excepto|ni)\s+)?(\p{L}{5,})(?=$|[\s,.])/gu, (original, _boundary: string, negation: string, token: string) => {
		// A literal title word like "robot" is stronger evidence than a typo for "robos".
		if (!negation && (titleWords?.has(token) || names?.has(token))) return original;
		const candidates = typoFacetAliases.filter((alias) => oneTypo(token, alias.phrase));
		const unique = new Map(candidates.map((alias) => [`${alias.kind}:${alias.value}`, alias]));
		return unique.size === 1 ? addFacet(candidates[0], Boolean(negation)) : original;
	});
	// Keep the actor as an independent constraint when another clause names the director.
	const restoreName = (token: string) => token.replace(/^zprotected(\d+)z$/, (_, i: string) => protectedText[Number(i)] ?? token);
	const explicitDirection = /\b(?:dirigid[oa]s?(?: por)?|directora?)\b/.test(query);
	const implicitDirection = !explicitDirection && Array.from(query.matchAll(/\bde (\S+)/g)).some(([, token]) => directors?.has(restoreName(token)));
	if (explicitDirection || implicitDirection) {
		query = query.replace(/\b(?:con (?:el actor |la actriz )?|protagonizad[oa]s? por )(\S+)/, (clause, token: string) => {
			const name = restoreName(token);
			if (!names?.has(name)) return clause;
			parsed.castMember = name;
			return ' ';
		});
		if (parsed.castMember && implicitDirection) parsed.role = 'searchDirector';
	}
	query = query.replace(/\b(?:dirigida|dirigidas|dirigido|dirigidos|director|directora)(?: por)?\b/g, () => { parsed.role = 'searchDirector'; return ' '; });
	query = query.replace(/\b(?:protagonizada|protagonizadas|protagonizado|protagonizados|actor|actriz)(?: por)?\b/g, () => { parsed.role = 'searchCast'; return ' '; });
	parsed.text = query.replace(/[.,]+/g, ' ').split(/\s+/).filter((token) => token && !stopWords.has(token)).join(' ')
		.replace(/zprotected(\d+)z/g, (_, index: string) => protectedText[Number(index)]).trim();
	parsed.editorialFilters = parsed.genres.filter((genre) => editorialGenreIds.has(genre));
	parsed.genres = parsed.genres.filter((genre) => !editorialGenreIds.has(genre));
	const displayLabels: Record<string, string> = { accion: 'Acción', comedia: 'Comedia', terror: 'Terror', documental: 'Documentales', drama: 'Drama', thriller: 'Suspenso', animacion: 'Animación', musical: 'Musical', romance: 'Romance', crimen: 'Crimen', aventura: 'Aventura', culto: 'De culto', gore: 'Gore', romcom: 'Comedia romántica', psychological: 'Psicológico', supernatural: 'Sobrenatural', heist: 'Robos', 'sci-fi': 'Ciencia ficción', 'pelicula-nacional': 'Cine nacional', 'hbo max': 'HBO Max', netflix: 'Netflix', 'disney plus': 'Disney+', 'prime video': 'Prime Video', 'apple tv': 'Apple TV', 'paramount plus': 'Paramount+', mubi: 'MUBI', 'cine.ar': 'CINE.AR', cine: 'En cartelera' };
	const label = (value: string): string => displayLabels[value] ?? value.replaceAll('-', ' ');
	parsed.labels = [...parsed.genres, ...parsed.editorialFilters, ...parsed.subgenres, ...parsed.platforms].map(label);
	if (parsed.recentPremiere) parsed.labels.unshift(parsed.premiereVenue === 'cine' ? 'Estrenos recientes en cine' : parsed.premiereVenue === 'streaming' ? 'Estrenos recientes en plataformas' : 'Estrenos recientes');
	parsed.labels.push(...[...parsed.excludedGenres, ...parsed.excludedSubgenres, ...parsed.excludedPlatforms].map((value) => `Sin ${label(value)}`));
	if (parsed.minYear !== null || parsed.maxYear !== null) parsed.labels.push(parsed.minYear !== null && parsed.maxYear !== null && parsed.minYear > parsed.maxYear ? 'Años incompatibles' : parsed.minYear === parsed.maxYear ? `${parsed.minYear}` : parsed.minYear === null ? `Anterior a ${parsed.maxYear! + 1}` : parsed.maxYear === null ? `Desde ${parsed.minYear}` : `${parsed.minYear}–${parsed.maxYear}`);
	if (parsed.minScore !== null || parsed.maxScore !== null) parsed.labels.push(parsed.minScore !== null && parsed.maxScore !== null && parsed.minScore > parsed.maxScore ? 'Puntajes incompatibles' : parsed.minScore === parsed.maxScore ? `Score = ${parsed.minScore}` : parsed.minScore === null ? `Score ≤ ${parsed.maxScore}` : parsed.maxScore === null ? `Score ≥ ${parsed.minScore}` : `Score ${parsed.minScore}–${parsed.maxScore}`);
	if (parsed.castMember) parsed.labels.push(`Reparto: ${parsed.castMember}`);
	if (parsed.minMinutes !== null || parsed.maxMinutes !== null) {
		const { minMinutes: min, maxMinutes: max } = parsed;
		parsed.labels.push(min === max ? `${min} min` : min === null ? `Hasta ${max} min` : max === null ? `Desde ${min} min` : `${min}–${max} min`);
	}
	if (parsed.role) parsed.labels.push(parsed.role === 'searchDirector' ? 'dirección' : 'reparto');
	return parsed;
}

export function matchesParsedQuery(entry: HomeMovieRecord, parsed: ParsedMovieQuery): boolean {
	return matchesCatalogGenre(parsed.genres, entry) && matchesAnyFilterValue(parsed.editorialFilters, entry.genres) && matchesAnyFilterValue(parsed.subgenres, entry.subgenres) &&
		(!parsed.recentPremiere || entry.recentPremiere) &&
		(parsed.premiereVenue !== 'cine' || entry.platforms.includes('cine')) &&
		(parsed.premiereVenue !== 'streaming' || entry.platforms.some((platform) => platform !== 'cine' && platform !== 'otras plataformas')) &&
		matchesAnyFilterValue(parsed.platforms, entry.platforms) &&
		!parsed.excludedGenres.some((genre) => editorialGenreIds.has(genre) ? entry.genres.includes(genre) : matchesCatalogGenre([genre], entry)) &&
		!parsed.excludedSubgenres.some((value) => entry.subgenres.includes(value)) && !parsed.excludedPlatforms.some((value) => entry.platforms.includes(value)) &&
		(!parsed.castMember || entry.searchCast.split(' | ').some((name) => name === parsed.castMember || words(name).at(-1) === parsed.castMember)) &&
		(parsed.minMinutes === null || (entry.runtimeMinutes !== undefined && entry.runtimeMinutes >= parsed.minMinutes)) &&
		(parsed.maxMinutes === null || (entry.runtimeMinutes !== undefined && entry.runtimeMinutes <= parsed.maxMinutes)) &&
		(parsed.minYear === null || Number(entry.year) >= parsed.minYear) && (parsed.maxYear === null || Number(entry.year) <= parsed.maxYear) &&
		(parsed.minScore === null || (entry.score !== null && entry.score >= parsed.minScore)) &&
		(parsed.maxScore === null || (entry.score !== null && entry.score <= parsed.maxScore));
}

export interface MovieSearchResult {
	ranks: Map<string, number>;
	parsed: ParsedMovieQuery;
	explanation: string;
	characterMatches: Map<string, { actor: string; character: string }[]>;
}

export function matchesPersonName(name: string, query: string): boolean {
	return Boolean(query) && (name.includes(query) || (query.length >= 5 && oneTypo(name, query)));
}

export async function createMovieSearch(records: HomeMovieRecord[]) {
	const recordsBySlug = new Map(records.map((entry) => [entry.slug, entry]));
	const titles = new Set<string>();
	const titleWords = new Set<string>();
	const titleFields = ['normalizedTitle', 'normalizedOriginalTitle', 'searchAliases'];
	const names = new Set<string>();
	const directors = new Set<string>();
	const directorCounts = new Map<string, number>();
	const castCounts = new Map<string, number>();
	const recordTitles = new Map<string, string[]>();
	const characterNames = new Set<string>();
	for (const entry of records) {
		const values = [entry.normalizedTitle, entry.normalizedOriginalTitle, ...entry.searchAliases.split(' | ')];
		// Index joined spellings of hyphenated titles (Spider-Man, X-Men) locally.
		for (const title of new Set(values)) {
			const joined = title.replace(/(\p{L})[-–—](?=\p{L})/gu, '$1');
			if (joined !== title) values.push(joined);
		}
		const normalizedTitles = values.map(normalizeTitle);
		for (const title of values) if (title) titles.add(normalizeQuery(title));
		for (const title of normalizedTitles) if (title) {
			titles.add(title);
			for (const word of title.split(' ')) if (word.length >= 4) titleWords.add(word);
		}
		recordTitles.set(entry.slug, normalizedTitles);
		for (const credit of entry.searchCharacters ?? []) {
			for (const name of characterTerms(credit)) {
				const normalized = normalizeQuery(name);
				if (normalized) characterNames.add(normalized);
			}
		}
		for (const [isDirector, value] of [[true, entry.searchDirector], [false, entry.searchCast]] as const) {
			for (const name of value.split(isDirector ? /\s*(?:,|\/|&| and | y )\s*/ : ' | ')) {
				if (!name) continue;
				names.add(name); if (isDirector) directors.add(name);
				const surname = words(name).at(-1);
				if (surname && surname.length >= 4) { names.add(surname); if (isDirector) directors.add(surname); }
				const counts = isDirector ? directorCounts : castCounts;
				for (const key of new Set([name, ...surname && surname.length >= 4 ? [surname] : []])) counts.set(key, (counts.get(key) ?? 0) + 1);
			}
		}
	}
	const protectedNames = new Set([...names, ...[...characterNames].filter((name) => name.includes(' '))]);
	const namesByLength = new Map<number, string[]>();
	for (const name of names) {
		const group = namesByLength.get(name.length) ?? []; group.push(name); namesByLength.set(name.length, group);
	}
	const index = new MiniSearch({
		idField: 'slug', fields: ['normalizedTitle', 'normalizedOriginalTitle', 'searchAliases', 'searchDirector', 'searchCast', 'searchCharacters'],
		tokenize: words, processTerm: (term) => term,
		searchOptions: { combineWith: 'AND', boost: { normalizedTitle: 8, normalizedOriginalTitle: 7, searchAliases: 7, searchDirector: 5, searchCast: 4 } },
	});
	// The synopsis remains searchable by a literal scan; indexing it multiplies
	// postings, startup cost and fuzzy false positives without helping title/credit queries.
	await index.addAllAsync(records.map((entry) => ({
		...entry,
		searchAliases: recordTitles.get(entry.slug)!.slice(2).join(' | '),
		searchCharacters: (entry.searchCharacters ?? []).flatMap((credit) => characterTerms(credit)).map(normalizeQuery).join(' | '),
	})), { chunkSize: 200 });
	let lastQuery = '';
	let cached: MovieSearchResult | undefined;
	return {
		stats: { documents: index.documentCount, terms: index.termCount },
		search(raw: string): MovieSearchResult {
			const query = normalizeQuery(raw.slice(0, 300));
			if (cached && query === lastQuery) return cached;
			lastQuery = query;
			const parsed = parseMovieQuery(query, titles, protectedNames, directors, titleWords);
			const creditTerms = words(parsed.text);
			if (!creditTerms.length && (parsed.role || !parsed.labels.length)) {
				const explanation = parsed.role === 'searchDirector' ? 'Agregá el nombre de quien dirigió la película.' :
					parsed.role === 'searchCast' ? 'Agregá el nombre de un actor o una actriz.' : '';
				cached = { ranks: new Map(), parsed, explanation, characterMatches: new Map() };
				return cached;
			}
			const knownTitleWord = titleWords.has(parsed.text);
			let person = names.has(parsed.text) ? parsed.text : '';
			if (!person && (parsed.role || !knownTitleWord) && parsed.text.length >= 5 && !titles.has(parsed.text) && !parsed.phrases.length) {
				const candidates = [-1, 0, 1].flatMap((offset) => namesByLength.get(parsed.text.length + offset) ?? []).filter((name) => oneTypo(name, parsed.text));
				// Don't restrict an ambiguous spelling to credits if a title is just as close.
				if (candidates.length === 1 && (parsed.role || !index.search(parsed.text, { fields: titleFields, prefix: true, fuzzy: 1 }).length)) person = candidates[0];
			}
			// "de Spielberg" indicates direction when the name is a known director;
			// an explicit actor/actress instruction always wins.
			if (!parsed.role && directors.has(person) && (directorCounts.get(person) ?? 0) >= 2 && (directorCounts.get(person) ?? 0) > 2 * (castCounts.get(person) ?? 0) && /\bde\s/.test(query)) parsed.role = 'searchDirector';
			const titleQuery = !parsed.role && (titles.has(parsed.text) || titles.has(normalizeTitle(parsed.text)));
			// A word can belong to a title AND be a surname or a character. Keep
			// both kinds of results unless the user explicitly asked for a role.
			const titleWord = !parsed.role && knownTitleWord;
			const fields = parsed.role ? [parsed.role] : titleQuery ? titleFields : person && !titleWord ? ['searchDirector', 'searchCast'] : undefined;
			const characterQuery = !parsed.role && characterNames.has(normalizeQuery(parsed.text));
			const personPattern = person && fields && !titleQuery ? new RegExp(`(^|[^\\p{L}])${escapeRegex(person)}($|[^\\p{L}])`, 'u') : null;
			const phraseTitles = parsed.phrases.map((phrase) => ` ${normalizeTitle(phrase)} `);
			const eligible = records.filter((entry) => matchesParsedQuery(entry, parsed) &&
				(!parsed.phrases.length || parsed.phrases.every((phrase, i) => entry.searchable.includes(phrase) ||
					recordTitles.get(entry.slug)?.some((title) => ` ${title} `.includes(phraseTitles[i])) ||
					(entry.searchCharacters ?? []).some((credit) => characterTerms(credit).some((name) => normalizeQuery(name) === phrase)))) &&
				(!personPattern || fields!.some((field) => personPattern.test(entry[field as 'searchDirector' | 'searchCast']))) &&
				(!parsed.role || person || !creditTerms.length || entry[parsed.role].split(parsed.role === 'searchCast' ? ' | ' : /\s*(?:,|\/|&| and | y )\s*/).some((name) => creditTerms.every((term) => words(name).some((part) => part === term || (term.length >= 3 && part.startsWith(term)) || (term.length >= 4 && oneTypo(part, term)))))));
			const eligibleIds = new Set(eligible.map((entry) => entry.slug));
			const ranks = new Map<string, number>();
			let fuzzy = false;
			const text = words(parsed.text).join(' ');
			const normalizedText = normalizeTitle(parsed.text);
			if (text) {
				const options = { fields: fields ?? [...titleFields, 'searchDirector', 'searchCast'], filter: (result: { id: string | number }) => eligibleIds.has(String(result.id)), prefix: (term: string) => term.length >= 3 && !parsed.phrases.length };
				let results = index.search(text, options);
				if (!results.length && !titleQuery && !titleWord && !characterQuery && !parsed.phrases.length && words(text).some((word) => word.length >= 4)) {
					results = index.search(text, { ...options, fuzzy: (term) => term.length >= 6 ? 2 : term.length >= 4 ? 1 : false, maxFuzzy: 2 });
					fuzzy = results.length > 0;
				}
				for (const result of results) {
					const matchingTitles = fuzzy ? (recordTitles.get(String(result.id)) ?? []).filter((title) => result.terms.every((term) => title.split(' ').includes(term))) : [];
					const rank = matchingTitles.length ? 80 + Math.min(...matchingTitles.map((title) => words(title).length)) + 1 / (1 + result.score) : 200 - 140 * result.score / (20 + result.score);
					ranks.set(String(result.id), rank);
				}
			}
			for (const entry of eligible) {
				if (!text) { ranks.set(entry.slug, 200); continue; }
				// Keep literal synopsis matches for free text, without adding incidental
				// mentions to a known title word, e.g. "hobbits" for "hobbit".
				const literal = !fields && !titleWord && entry.searchable.includes(query.replaceAll('"', ''));
				if (literal && !ranks.has(entry.slug)) ranks.set(entry.slug, 220);
				if (ranks.has(entry.slug)) {
					if ((!fields || titleQuery) && recordTitles.get(entry.slug)?.includes(normalizedText)) ranks.set(entry.slug, 0);
					else if (titleWord && recordTitles.get(entry.slug)?.some((title) => title.split(' ').includes(parsed.text))) ranks.set(entry.slug, 5);
					else if ((!fields || titleQuery) && recordTitles.get(entry.slug)?.some((title) => title.startsWith(normalizedText))) ranks.set(entry.slug, 20);
				}
			}
			if (!ranks.size && !fields && !titleWord && !parsed.phrases.length && text) {
				const terms = words(text);
				for (const entry of eligible) if (terms.every((term) => entry.searchable.includes(term))) ranks.set(entry.slug, 240);
			}
			const characterMatches = new Map<string, { actor: string; character: string }[]>();
			if (characterQuery) {
				if (!titleQuery && !person && !titleWord) ranks.clear();
				// Only full, verified names or aliases qualify; no fuzzy or prefix character matches.
				const characterResults = index.search(text, { fields: ['searchCharacters'], combineWith: 'AND', prefix: false, fuzzy: false });
				for (const result of characterResults) {
					const entry = recordsBySlug.get(String(result.id));
					if (!entry || !matchesParsedQuery(entry, parsed)) continue;
					const matches = (entry.searchCharacters ?? []).filter((credit) => characterTerms(credit).some((name) => normalizeQuery(name) === normalizeQuery(parsed.text)));
					if (!matches.length) continue;
					characterMatches.set(entry.slug, matches.map(({ actor, character }) => ({ actor, character })));
					ranks.set(entry.slug, Math.min(ranks.get(entry.slug) ?? 200, 10));
				}
			}
			const labels = parsed.labels.slice();
			if (person && parsed.role && !labels.includes('dirección') && !labels.includes('reparto')) labels.push(parsed.role === 'searchDirector' ? 'dirección' : 'reparto');
			const explanation = [...labels.length ? [`Interpretamos: ${labels.join(' · ')}.`] : [], ...fuzzy && ranks.size ? ['Incluimos coincidencias por escritura aproximada.'] : []].join(' ');
			cached = { ranks, parsed, explanation, characterMatches };
			return cached;
		},
	};
}

const normalizeTitle = (title: string): string => words(title).join(' ');
