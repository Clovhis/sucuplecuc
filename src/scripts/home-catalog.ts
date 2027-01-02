/**
 * Astro 6 client entrypoint.
 * Keep browser-only logic in `src/scripts/*.ts` and reference it from `.astro`
 * with `<script src="../scripts/file.ts"></script>` so Astro can bundle,
 * deduplicate, and typecheck it.
 */

import type { HomeMovieRecord } from '../types/home-catalog';
import { createHomeMovieCard } from './home-movie-card';
import { createMovieSearch, matchesPersonName, type MovieSearchResult } from '../lib/movie-search';
import { matchesAnyFilterValue, matchesCatalogGenre, isMovieYearMatch } from '../lib/catalog-filters';
import { decodeHomeSearchIndex } from '../lib/home-search-codec';

type StatusMode = 'catalog' | 'search';
type ReturnBehavior = 'reset';
type ChipDataKey = 'homeGenreId' | 'homeSubgenreId' | 'homePlatformId' | 'homeYearId';
type HistoryUpdateMode = 'push' | 'replace';
type MovieSort = 'newest' | 'oldest' | 'most-recommended' | 'least-recommended' | 'title';

type MovieIndexEntry = HomeMovieRecord & {
	element: HTMLElement | null;
	initial: boolean;
	entryType: 'movie';
	poster: HTMLImageElement | null;
	linkPrepared: boolean;
};

type PersonIndexEntry = {
	normalizedTitle: string;
	normalizedMeta: string;
	searchable: string;
	title: string;
	url: string;
	posterUrl: string;
	meta: string;
	ageLabel?: string;
	nationalityLabel: string;
	cast: string;
	entryType: 'person';
};

type SearchSuggestionEntry = MovieIndexEntry | PersonIndexEntry;

type HomeFilterState = {
	query: string;
genres: string[];
	editorialFilters: string[];
	subgenres: string[];
	platforms: string[];
	minScore: number | null;
	years: string[];
	recentPremiere: boolean;
	sort: MovieSort;
	sortExplicit?: boolean;
};

type HomeState = HomeFilterState & {
	page: number;
	url: string;
	scrollY: number;
	ts: number;
};

type StoredHomeState = Partial<HomeState> & {
	genre?: unknown;
	subgenre?: unknown;
	platform?: unknown;
	verdict?: unknown;
	verdicts?: unknown;
	absoluteCinema?: unknown;
	minScore?: unknown;
	year?: unknown;
	sort?: unknown;
	sortExplicit?: unknown;
};

const homeStateKey = 'cineposta:home-list-state:v7';
const homeReturnBehaviorKey = 'cineposta:home-return-behavior:v1';
const homeUrlFilterKeys = ['q', 'genero', 'filtro', 'subgenero', 'plataforma', 'score', 'valoracion', 'anio', 'estreno', 'absolute-cinema', 'orden'] as const;
const sortOptions: ReadonlyArray<MovieSort> = ['newest', 'oldest', 'most-recommended', 'least-recommended', 'title'];
const catalogLoadingPhrases = [
	'Bancá que carga el videoclub...',
	'Estamos acomodando los posters.',
	'Le estamos soplando el polvo a la videoteca.',
	'Estamos prendiendo todas las pantallas.',
	'Un segundo, que el catálogo es grandote.',
];
const searchLoadingPhrases = [
	'Bancá, estamos buscando esa peli.',
	'Revolviendo el videoclub...',
	'Estamos filtrando títulos y posters.',
	'A ver si aparece entre tanto quilombo.',
	'No te vayas, ya salen los resultados.',
];

const searchRoot = document.querySelector('[data-movie-search-root]');

if (searchRoot instanceof HTMLElement) {
	void loadHomeCatalog(searchRoot);
}

async function loadHomeCatalog(searchRoot: HTMLElement): Promise<void> {
	const indexData = document.querySelector<HTMLScriptElement>('[data-home-movie-index]');
	const input = searchRoot.querySelector<HTMLInputElement>('[data-movie-search-input]');
	const controls = Array.from(document.querySelectorAll<HTMLButtonElement | HTMLSelectElement>(
		'[data-home-genre-chip], [data-home-subgenre-chip], [data-home-platform-chip], [data-home-score-chip], [data-home-year-chip], [data-home-quick-filter], [data-home-specific-year], [data-home-sort]',
	));
	const status = document.querySelector<HTMLElement>('[data-movie-search-status]');
	const copy = document.querySelector<HTMLElement>('[data-movie-search-status-copy]');
	if (!indexData?.dataset.homeMovieIndexUrl || !input) return;
	input.disabled = true;
	controls.forEach((control) => { control.disabled = true; });
	searchRoot.setAttribute('aria-busy', 'true');
	if (status) status.hidden = false;
	if (copy) copy.textContent = 'Bancá que carga el videoclub...';
	const controller = new AbortController();
	const timeout = window.setTimeout(() => controller.abort(), 15000);
	try {
		performance.mark('cineposta:index-fetch:start');
		const response = await fetch(indexData.dataset.homeMovieIndexUrl, { signal: controller.signal });
		if (!response.ok) throw new Error(`Catalog HTTP ${response.status}`);
		const payload = await response.json();
		performance.measure('cineposta:index-fetch', 'cineposta:index-fetch:start');
		performance.mark('cineposta:index-decode:start');
		const records = decodeHomeSearchIndex(payload);
		performance.measure('cineposta:index-decode', 'cineposta:index-decode:start');
		if (!Array.isArray(records) || !records.length || records.some((record) =>
			!record?.slug || !record?.card || !record?.url || typeof record.searchable !== 'string' ||
			typeof record.searchDirector !== 'string' || typeof record.searchCast !== 'string' || typeof record.searchAliases !== 'string' ||
			!Array.isArray(record.genres) || !Array.isArray(record.platforms) || !Array.isArray(record.subgenres))) {
			throw new Error('Invalid catalog data');
		}
		// Do not retain a second full JSON string in the DOM after decoding.
		indexData.textContent = '';
		const grid = document.querySelector<HTMLElement>('[data-movie-search-grid]');
		if (grid) grid.dataset.movieTotalCount = String(records.length);
		performance.mark('cineposta:index-build:start');
		const movieSearch = await createMovieSearch(records);
		performance.measure('cineposta:index-build', 'cineposta:index-build:start');
		input.disabled = false;
		controls.forEach((control) => { control.disabled = false; });
		initHomeCatalog(searchRoot, records, movieSearch);
		searchRoot.dataset.homeCatalogReady = 'true';
		searchRoot.removeAttribute('aria-busy');
	} catch {
		input.disabled = true;
		controls.forEach((control) => { control.disabled = true; });
		searchRoot.removeAttribute('aria-busy');
		searchRoot.dataset.homeCatalogReady = 'false';
		if (status) {
			status.hidden = false;
			status.querySelector<HTMLElement>('.movie-search__status-spinner')?.setAttribute('hidden', '');
			if (copy) copy.textContent = 'No pudimos cargar el buscador. Podés reintentar o abrir el catálogo completo.';
			const retry = document.createElement('button');
			retry.type = 'button';
			retry.className = 'home-results-tools__reset';
			retry.textContent = 'Reintentar';
			retry.addEventListener('click', () => {
				retry.remove();
				status.querySelector<HTMLElement>('.movie-search__status-spinner')?.removeAttribute('hidden');
				void loadHomeCatalog(searchRoot);
			}, { once: true });
			status.append(retry);
		}
	} finally {
		window.clearTimeout(timeout);
	}
}

function initHomeCatalog(searchRoot: HTMLElement, records: HomeMovieRecord[], movieSearch: Awaited<ReturnType<typeof createMovieSearch>>): void {
	const homeBrandLink = document.querySelector('.site-header__brand');
	const input = searchRoot.querySelector<HTMLInputElement>('[data-movie-search-input]');
	const clearButton = searchRoot.querySelector<HTMLButtonElement>('[data-movie-search-clear]');
	const interpretation = searchRoot.querySelector<HTMLElement>('[data-movie-search-interpretation]');
	const emptyState = document.querySelector<HTMLElement>('[data-movie-search-empty]');
	const emptyCopy = emptyState?.querySelector<HTMLElement>('[data-movie-search-empty-copy]');
	const emptyAction = emptyState?.querySelector<HTMLButtonElement>('[data-movie-search-empty-action]');
	const statusBox = document.querySelector<HTMLElement>('[data-movie-search-status]');
	const statusCopy = document.querySelector<HTMLElement>('[data-movie-search-status-copy]');
	const summaries = Array.from(document.querySelectorAll<HTMLElement>('[data-movie-search-summary]'));
	const suggestionsBox = searchRoot.querySelector<HTMLElement>('[data-movie-search-dropdown]');
	const suggestionsCopy = searchRoot.querySelector<HTMLElement>('[data-movie-search-dropdown-copy]');
	const suggestionsList = searchRoot.querySelector<HTMLElement>('[data-movie-search-suggestions]');
	const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-movie-card]'));
	const people = Array.from(searchRoot.querySelectorAll<HTMLElement>('[data-person-search-entry]'));
	const genreChips = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-home-genre-chip]'));
	const subgenreChips = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-home-subgenre-chip]'));
	const platformChips = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-home-platform-chip]'));
	const scoreChips = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-home-score-chip]'));
	const yearChips = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-home-year-chip]'));
	const quickFilterChips = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-home-quick-filter]'));
	const specificYearSelect = document.querySelector<HTMLSelectElement>('[data-home-specific-year]');
	const sortSelect = document.querySelector<HTMLSelectElement>('[data-home-sort]');
	const activeFiltersShell = document.querySelector<HTMLElement>('[data-home-active-filters]');
	const activeFiltersCopy = document.querySelector<HTMLElement>('[data-home-active-filter-copy]');
	const activeFiltersList = document.querySelector<HTMLElement>('[data-home-active-filter-list]');
	const advancedFilters = document.querySelector<HTMLDetailsElement>('[data-home-advanced-filters]');
	const advancedFilterLabel = document.querySelector<HTMLElement>('[data-home-advanced-filter-label]');
	const advancedActiveFiltersShell = document.querySelector<HTMLElement>('[data-home-advanced-active-filters]');
	const advancedActiveFiltersList = document.querySelector<HTMLElement>('[data-home-advanced-active-filter-list]');
	const filterResetButton = document.querySelector<HTMLButtonElement>('[data-home-filter-reset]');
	const resultCounter = document.querySelector<HTMLElement>('[data-home-result-counter]');
	const resultCount = document.querySelector<HTMLElement>('[data-home-result-count]');
	const resultCountLabel = document.querySelector<HTMLElement>('[data-home-result-count-label]');
	const peopleShowcaseGrid = document.querySelector<HTMLElement>('[data-home-people-grid]');
	const searchResultsGrid = document.querySelector<HTMLElement>('[data-movie-search-grid]');
	const pagination = document.querySelector<HTMLElement>('[data-home-pagination]');
	const previousPage = document.querySelector<HTMLButtonElement>('[data-home-page-previous]');
	const nextPage = document.querySelector<HTMLButtonElement>('[data-home-page-next]');
	const pageSummary = document.querySelector<HTMLElement>('[data-home-page-summary]');
	const pageSize = 36;
	const titleCollator = new Intl.Collator('es');

	if (!(input instanceof HTMLInputElement)) {
		return;
	}

	const normalize = (value: string): string =>
		value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
	const initialCards = new Map(cards.map((card) => [card.dataset.movieSlug, card]));
	const initialOrder = new Map(cards.map((card, index) => [card.dataset.movieSlug, index]));
	const movieIndex: MovieIndexEntry[] = records.map((record) => {
		const card = initialCards.get(record.slug) ?? null;
		return {
			...record, element: card, initial: card !== null, entryType: 'movie',
			poster: card?.querySelector<HTMLImageElement>('[data-movie-poster]') ?? null,
			linkPrepared: false,
		};
	});
	const personIndex = people.flatMap((person): PersonIndexEntry[] => {
		const url = person.dataset.personUrl ?? '';
		const title = person.dataset.personTitle ?? '';

		if (!url || !title) {
			return [];
		}

		return [{
			searchable: person.dataset.personSearch ?? '',
			normalizedTitle: normalize(title),
			normalizedMeta: normalize(`${person.dataset.personMeta ?? ''} ${person.dataset.personKnownFor ?? ''}`),
			title,
			url,
			posterUrl: person.dataset.personPosterUrl ?? '',
			meta: person.dataset.personMeta ?? 'Perfil',
			ageLabel: person.dataset.personAge ?? '',
			nationalityLabel: person.dataset.personNationality ?? '',
			cast: person.dataset.personKnownFor ?? '',
			entryType: 'person',
		}];
	});
	const totalMovieCount = Number(searchResultsGrid?.dataset.movieTotalCount ?? movieIndex.length);
	const orderedCatalogs = new Map<MovieSort, MovieIndexEntry[]>();
	const getOrderedCatalog = (sort: MovieSort): MovieIndexEntry[] => {
		const cached = orderedCatalogs.get(sort);
		if (cached) return cached;
		const entries = movieIndex.slice().sort((left, right) => {
			const newestFirst = Number(right.year) - Number(left.year) || right.releaseTimestamp - left.releaseTimestamp;
			if (sort === 'newest') return newestFirst || titleCollator.compare(left.title, right.title);
			if (sort === 'oldest') return -newestFirst || titleCollator.compare(left.title, right.title);
			if (sort === 'title') return titleCollator.compare(left.title, right.title);
			const rank = (right.score ?? 0) - (left.score ?? 0);
			return (sort === 'most-recommended' ? rank : -rank) || newestFirst || titleCollator.compare(left.title, right.title);
		});
		orderedCatalogs.set(sort, entries);
		return entries;
	};

	let visibleMovieEntries = movieIndex.filter((entry) => entry.initial);
	let matchingMovieEntries = visibleMovieEntries;
	let currentPage = 0;
	const suggestionScores = new Map<SearchSuggestionEntry, number>();
	let queryResult: MovieSearchResult | null = null;
	let activeGenres: string[] = [];
	let activeEditorialFilters: string[] = [];
	let activeSubgenres: string[] = [];
	let activePlatforms: string[] = [];
	let activeMinScore: number | null = null;
	let activeYears: string[] = [];
	let activeRecentPremiere = false;
	let activeSort: MovieSort = 'newest';
	let activeSortExplicit = false;
	let lastAppliedQuery = '\u0000';
	let lastAppliedGenre = '';
	let lastAppliedEditorialFilters = '';
	let lastAppliedSubgenre = '';
	let lastAppliedPlatform = '';
	let lastAppliedMinScore: number | null = null;
	let lastAppliedYears = '';
	let lastAppliedRecentPremiere = false;
	let lastAppliedSort: MovieSort = 'newest';
	let lastAppliedSortExplicit = false;
	let filterTimer = 0;
	let filterFrame = 0;
	let filterScheduleVersion = 0;
	let statusRotateTimer = 0;
	let statusHideTimer = 0;
	let statusToken = 0;
	let skipPersistOnPageHide = false;
	let activeStatusPhrases: string[] = [];
	let activeStatusIndex = 0;
	let activeSuggestionIndex = -1;
	let currentSuggestions: SearchSuggestionEntry[] = [];
	let renderedSuggestionQuery = '';
	let suggestionsDismissed = false;

	const getChipValues = (chips: HTMLButtonElement[], dataKey: ChipDataKey): Set<string> =>
		new Set(chips.map((chip) => chip.dataset[dataKey]).filter((value): value is string => Boolean(value)));

	const primaryGenreIds = new Set(
		genreChips
			.filter((chip) => chip.dataset.homeGenreKind === 'genre')
			.map((chip) => chip.dataset.homeGenreId)
			.filter((value): value is string => Boolean(value)),
	);
	const editorialFilterIds = new Set(
		genreChips
			.filter((chip) => chip.dataset.homeGenreKind === 'editorial')
			.map((chip) => chip.dataset.homeGenreId)
			.filter((value): value is string => Boolean(value)),
	);
	const subgenreIds = getChipValues(subgenreChips, 'homeSubgenreId');
	const platformIds = getChipValues(platformChips, 'homePlatformId');
	const yearIds = new Set([
		...getChipValues(yearChips, 'homeYearId'),
		...(specificYearSelect instanceof HTMLSelectElement
			? Array.from(specificYearSelect.options).map((option) => option.value).filter(Boolean)
			: []),
	]);
	const filterListFormatter = new Intl.ListFormat('es-AR', { style: 'long', type: 'disjunction' });
	const resultCountFormatter = new Intl.NumberFormat('es-AR');

	const formatFilterValues = (values: string[]): string =>
		filterListFormatter.format(values.filter(Boolean));

	const toggleFilterValue = (values: string[], value: string): void => {
		const currentIndex = values.indexOf(value);
		if (currentIndex >= 0) {
			values.splice(currentIndex, 1);
			return;
		}

		values.push(value);
	};


	const isMovieSort = (value: unknown): value is MovieSort =>
		typeof value === 'string' && sortOptions.includes(value as MovieSort);

	const sanitizeFilterValues = (value: unknown, allowedValues: Set<string>): string[] => {
		const rawValues = Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
		return Array.from(
			new Set(
				rawValues
					.flatMap((rawValue) => String(rawValue).split(','))
					.map((rawValue) => rawValue.trim())
					.filter((rawValue) => allowedValues.has(rawValue)),
			),
		);
	};
	const sanitizeMinScore = (value: unknown): number | null => {
		const score = Number(value);
		return Number.isInteger(score) && score >= 1 && score <= 10 ? score : null;
	};
	const getLegacyUrlMinScore = (params: URLSearchParams): number | null => {
		if (params.get('absolute-cinema') === 'true') return 10;
		const legacyScores = params.getAll('valoracion').flatMap((value) => value.split(',')).map((value) => ({
			recomendada: 7,
			zafa: 5,
			no_recomendada: 2,
			basura_atomica: 1,
		})[value]).filter((value): value is number => Number.isInteger(value));
		return legacyScores.length > 0 ? Math.min(...legacyScores) : null;
	};

	const readHomeStateFromUrl = (): HomeFilterState | null => {
		const params = new URLSearchParams(window.location.search);
		if (!homeUrlFilterKeys.some((key) => params.has(key))) {
			return null;
		}

		const sort = params.get('orden');
		const validSort = isMovieSort(sort);
		return {
			query: params.get('q')?.trim().slice(0, 300) ?? '',
			genres: sanitizeFilterValues(params.getAll('genero'), primaryGenreIds),
			editorialFilters: sanitizeFilterValues(params.getAll('filtro'), editorialFilterIds),
			subgenres: sanitizeFilterValues(params.getAll('subgenero'), subgenreIds),
			platforms: sanitizeFilterValues(params.getAll('plataforma'), platformIds),
			minScore: sanitizeMinScore(params.get('score')) ?? getLegacyUrlMinScore(params),
			years: sanitizeFilterValues(params.getAll('anio'), yearIds),
			recentPremiere: params.get('estreno') === 'reciente',
			sort: validSort ? sort : 'newest',
			sortExplicit: params.has('orden') && validSort,
		};
	};

	const updateHomeUrl = (mode: HistoryUpdateMode): void => {
		const url = new URL(window.location.href);
		const params = url.searchParams;

		for (const key of homeUrlFilterKeys) {
			params.delete(key);
		}

		const query = input.value.trim();
		if (query) params.set('q', query);
		if (activeGenres.length > 0) params.set('genero', activeGenres.join(','));
		if (activeEditorialFilters.length > 0) params.set('filtro', activeEditorialFilters.join(','));
		if (activeSubgenres.length > 0) params.set('subgenero', activeSubgenres.join(','));
		if (activePlatforms.length > 0) params.set('plataforma', activePlatforms.join(','));
		if (activeMinScore !== null) params.set('score', String(activeMinScore));
		if (activeYears.length > 0) params.set('anio', activeYears.join(','));
		if (activeRecentPremiere) params.set('estreno', 'reciente');
		if (activeSort !== 'newest' || activeSortExplicit) params.set('orden', activeSort);

		const nextUrl = `${url.pathname}${url.search}${url.hash}`;
		if (mode === 'push') {
			window.history.pushState({ homeFilters: true }, '', nextUrl);
		} else {
			window.history.replaceState({ homeFilters: true }, '', nextUrl);
		}
	};

	const shuffleEntries = <T>(entries: T[]): T[] => {
		const nextEntries = entries.slice();
		for (let index = nextEntries.length - 1; index > 0; index -= 1) {
			const swapIndex = Math.floor(Math.random() * (index + 1));
			[nextEntries[index], nextEntries[swapIndex]] = [nextEntries[swapIndex], nextEntries[index]];
		}
		return nextEntries;
	};

	const hasActiveCatalogQuery = (): boolean =>
		normalize(input.value).length > 0 ||
		activeGenres.length > 0 ||
		activeEditorialFilters.length > 0 ||
		activeSubgenres.length > 0 ||
		activePlatforms.length > 0 ||
		activeMinScore !== null ||
		activeYears.length > 0 ||
		activeRecentPremiere ||
		activeSort !== 'newest' ||
		activeSortExplicit;

	const getVisibleEntries = (): MovieIndexEntry[] => visibleMovieEntries;

	const getSuggestionMatches = (query: string, matchingMovies: MovieIndexEntry[]): SearchSuggestionEntry[] => {
		if (!query) return [];
		const parsed = queryResult?.parsed;
		const constraints = parsed && (parsed.labels.length > 0 || parsed.minYear !== null || parsed.minScore !== null || parsed.maxScore !== null);
		return [...constraints ? [] : personIndex.filter((entry) => entry.searchable.includes(query) || matchesPersonName(entry.normalizedTitle, parsed?.text ?? query)), ...matchingMovies];
	};

	const isDesktopSearchLayout = (): boolean => window.matchMedia('(min-width: 721px)').matches;

	const getScrollBehavior = (): ScrollBehavior =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

	const renderPeopleShowcase = (): void => {
		if (!(peopleShowcaseGrid instanceof HTMLElement) || personIndex.length === 0) {
			return;
		}

		const peopleIndexUrl = peopleShowcaseGrid.dataset.peopleIndexUrl ?? '/personas/';
		const showcaseEntries = shuffleEntries(personIndex).slice(0, Math.min(10, personIndex.length));
		const showcaseNodes = showcaseEntries.map((entry) => {
			const card = document.createElement('a');
			card.className = 'home-people-showcase__card';
			card.href = entry.url;

			const portrait = document.createElement('span');
			portrait.className = 'home-people-showcase__portrait';

			const image = document.createElement('img');
			image.className = 'home-people-showcase__image';
			image.src = entry.posterUrl;
			image.alt = `Retrato de ${entry.title}`;
			image.loading = 'lazy';
			image.decoding = 'async';
			image.width = 320;
			image.height = 400;
			image.referrerPolicy = 'no-referrer';
			portrait.append(image);

			const body = document.createElement('span');
			body.className = 'home-people-showcase__body';

			const title = document.createElement('span');
			title.className = 'home-people-showcase__name';
			title.textContent = entry.title;

			body.append(title);
			if (entry.nationalityLabel.trim()) {
				const nationality = document.createElement('span');
				nationality.className = 'home-people-showcase__nationality';
				nationality.textContent = entry.nationalityLabel;
				body.append(nationality);
			}
			if (entry.ageLabel) {
				const meta = document.createElement('span');
				meta.className = 'home-people-showcase__meta';
				meta.textContent = entry.ageLabel;
				body.append(meta);
			}

			card.append(portrait, body);
			card.addEventListener('click', (event) => {
				if (!isPlainLeftClick(event)) return;
				prepareResetOnReturn();
			});
			return card;
		});

		const databaseCard = document.createElement('a');
		databaseCard.className = 'home-people-showcase__card home-people-showcase__card--cta';
		databaseCard.href = peopleIndexUrl;
		databaseCard.setAttribute('aria-label', 'Explorar la base de datos de actrices y actores');

		const databaseMedia = document.createElement('span');
		databaseMedia.className = 'home-people-showcase__portrait home-people-showcase__portrait--cta';

		const databaseCount = document.createElement('strong');
		databaseCount.className = 'home-people-showcase__cta-count';
		databaseCount.textContent = `${personIndex.length}+`;

		const databaseCaption = document.createElement('span');
		databaseCaption.className = 'home-people-showcase__cta-caption';
		databaseCaption.textContent = 'perfiles conectados';

		databaseMedia.append(databaseCount, databaseCaption);

		const databaseBody = document.createElement('span');
		databaseBody.className = 'home-people-showcase__body home-people-showcase__body--cta';

		const databaseTitle = document.createElement('span');
		databaseTitle.className = 'home-people-showcase__name';
		databaseTitle.textContent = 'Explorá el catálogo de personas';

		const databaseMeta = document.createElement('span');
		databaseMeta.className = 'home-people-showcase__meta';
		databaseMeta.textContent = 'Bio, premios y filmografía';

		const databaseButton = document.createElement('span');
		databaseButton.className = 'home-people-showcase__cta-button';
		databaseButton.textContent = 'Entrar a personas';

		databaseBody.append(databaseTitle, databaseMeta, databaseButton);
		databaseCard.append(databaseMedia, databaseBody);
		databaseCard.addEventListener('click', (event) => {
			if (!isPlainLeftClick(event)) return;
			prepareResetOnReturn();
		});

		peopleShowcaseGrid.replaceChildren(...showcaseNodes, databaseCard);
	};

	const isPlainLeftClick = (event: MouseEvent): boolean =>
		event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

	const getChipLabel = (
		chips: HTMLButtonElement[],
		dataKey: ChipDataKey,
		activeValue: string,
	): string => {
		if (!activeValue) return '';

		const activeChip = chips.find((chip) => chip.dataset[dataKey] === activeValue);
		if (!(activeChip instanceof HTMLElement)) {
			return activeValue;
		}

		return (
			activeChip.dataset.homePlatformLabel ??
			activeChip.dataset.homePositiveVerdictLabel ??
			activeChip.textContent?.trim() ??
			activeValue
		);
	};

	const getChipLabels = (
		chips: HTMLButtonElement[],
		dataKey: ChipDataKey,
		values: string[],
	): string[] => values.map((value) => getChipLabel(chips, dataKey, value)).filter(Boolean);

	const getFilterSummaryPart = (
		prefix: string,
		chips: HTMLButtonElement[],
		dataKey: ChipDataKey,
		values: string[],
	): string | null => {
		const labels = getChipLabels(chips, dataKey, values);
		return labels.length > 0 ? `${prefix} ${formatFilterValues(labels)}` : null;
	};

	const getActiveFilterEntries = (): Array<{ group: string; value: string; label: string }> => [
		...activeGenres.map((value) => ({
			group: 'genre',
			value,
			label: `Género: ${getChipLabel(genreChips, 'homeGenreId', value)}`,
		})),
		...activeEditorialFilters.map((value) => ({
			group: 'editorial',
			value,
			label: `Filtro: ${getChipLabel(genreChips, 'homeGenreId', value)}`,
		})),
		...activeSubgenres.map((value) => ({
			group: 'subgenre',
			value,
			label: `Subgénero: ${getChipLabel(subgenreChips, 'homeSubgenreId', value)}`,
		})),
		...activePlatforms.map((value) => ({
			group: 'platform',
			value,
			label: `Plataforma: ${getChipLabel(platformChips, 'homePlatformId', value)}`,
		})),
		...(activeMinScore !== null ? [{
			group: 'score',
			value: String(activeMinScore),
			label: `Score CinePosta: ${activeMinScore}${activeMinScore < 10 ? '+' : ''}`,
		}] : []),
		...activeYears.map((value) => ({
			group: 'year',
			value,
			label: `Año: ${getChipLabel(yearChips, 'homeYearId', value) === value ? value.replace('year-', '') : getChipLabel(yearChips, 'homeYearId', value)}`,
		})),
		...(activeRecentPremiere ? [{ group: 'premiere', value: 'reciente', label: 'Estrenos recientes' }] : []),
		...(activeSort !== 'newest' || activeSortExplicit ? [{ group: 'sort', value: activeSort, label: `Orden: ${sortSelect?.selectedOptions[0]?.textContent?.trim() ?? activeSort}` }] : []),
		...(input.value.trim()
			? [{ group: 'query', value: input.value.trim(), label: `Búsqueda: “${input.value.trim()}”` }]
			: []),
	];

	const advancedFilterGroups = new Set(['genre', 'editorial', 'subgenre', 'platform', 'year']);

	const createActiveFilterPill = (entry: { group: string; value: string; label: string }): HTMLButtonElement => {
		const button = document.createElement('button');
		button.type = 'button';
		button.className = 'home-results-tools__active-pill';
		button.dataset.homeRemoveFilter = entry.group;
		button.dataset.homeRemoveFilterValue = entry.value;
		button.setAttribute('aria-label', `Quitar ${entry.label}`);

		const label = document.createElement('span');
		label.textContent = entry.label;
		const close = document.createElement('span');
		close.textContent = '×';
		close.setAttribute('aria-hidden', 'true');
		button.append(label, close);
		return button;
	};

	const renderActiveFilters = (): void => {
		const activeFilters = getActiveFilterEntries();
		const advancedEntries = activeFilters.filter((entry) => advancedFilterGroups.has(entry.group));
		const visibleEntries = activeFilters.filter((entry) => !advancedFilterGroups.has(entry.group));

		if (advancedFilterLabel instanceof HTMLElement) {
			advancedFilterLabel.textContent = advancedEntries.length > 0
				? `Filtros avanzados · ${advancedEntries.length}`
				: 'Filtros avanzados';
		}

		if (advancedActiveFiltersShell instanceof HTMLElement && advancedActiveFiltersList instanceof HTMLElement) {
			advancedActiveFiltersList.replaceChildren(...advancedEntries.map(createActiveFilterPill));
			advancedActiveFiltersShell.hidden = advancedEntries.length === 0;
		}

		if (activeFiltersShell instanceof HTMLElement && activeFiltersList instanceof HTMLElement) {
			activeFiltersList.replaceChildren(...visibleEntries.map(createActiveFilterPill));
			activeFiltersShell.hidden = activeFilters.length === 0;
			if (activeFiltersCopy instanceof HTMLElement) {
				activeFiltersCopy.hidden = visibleEntries.length === 0;
			}
		}

		if (filterResetButton instanceof HTMLButtonElement) {
			filterResetButton.hidden = activeFilters.length === 0;
		}
	};

	const setReturnBehavior = (behavior: ReturnBehavior | null): void => {
		try {
			if (behavior) {
				sessionStorage.setItem(homeReturnBehaviorKey, behavior);
				return;
			}

			sessionStorage.removeItem(homeReturnBehaviorKey);
		} catch {
			// Ignore storage errors.
		}
	};

	const consumeReturnBehavior = (): ReturnBehavior | null => {
		try {
			const behavior = sessionStorage.getItem(homeReturnBehaviorKey);
			sessionStorage.removeItem(homeReturnBehaviorKey);
			return behavior === 'reset' ? behavior : null;
		} catch {
			return null;
		}
	};

	const removeStoredHomeState = (): void => {
		try {
			sessionStorage.removeItem(homeStateKey);
		} catch {
			// Ignore storage errors.
		}
	};

	const prepareResetOnReturn = (): void => {
		skipPersistOnPageHide = true;
		setReturnBehavior('reset');
		removeStoredHomeState();
	};

	const prepareCardLink = (entry: MovieIndexEntry): void => {
		if (entry.linkPrepared || !(entry.element instanceof HTMLElement)) return;

		const link = entry.element.querySelector('a');
		if (!(link instanceof HTMLAnchorElement)) return;

		link.addEventListener('click', (event) => {
			if (!isPlainLeftClick(event)) return;
			persistHomeState();
		});
		entry.linkPrepared = true;
	};

	const ensureCardElement = (entry: MovieIndexEntry): HTMLElement | null => {
		if (entry.element instanceof HTMLElement) {
			prepareCardLink(entry);
			return entry.element;
		}

		const card = createHomeMovieCard(entry);
		entry.element = card;
		const poster = card.querySelector('[data-movie-poster]');
		entry.poster = poster instanceof HTMLImageElement ? poster : null;
		prepareCardLink(entry);
		return card;
	};

	const renderMovieGrid = (entries: MovieIndexEntry[]): void => {
		if (!(searchResultsGrid instanceof HTMLElement)) {
			visibleMovieEntries = entries;
			return;
		}

		// Release cards from previous pages. Keep only the original showcase and current page.
		const retained = new Set(entries);
		for (const entry of visibleMovieEntries) {
			if (!entry.initial && !retained.has(entry)) {
				entry.element = null;
				entry.poster = null;
				entry.linkPrepared = false;
			}
		}
		const elements = entries
			.map((entry) => {
				const card = ensureCardElement(entry);
				if (!card) return card;
				const matches = queryResult?.characterMatches.get(entry.slug) ?? [];
				let detail = card.querySelector<HTMLElement>('[data-character-match]');
				if (matches.length) {
					if (!detail) {
						detail = document.createElement('p');
						detail.className = 'movie-card__year';
						detail.dataset.characterMatch = '';
						card.querySelector('.movie-card__header')?.after(detail);
					}
					detail.textContent = matches.map(({ actor, character }) => `${character} · ${actor}`).join(' / ');
				} else detail?.remove();
				const link = card.querySelector('a');
				if (link) link.setAttribute('aria-label', `Ver detalle de ${entry.title}${matches.length ? `. ${matches.map(({ actor, character }) => `${character}, interpretado por ${actor}`).join('. ')}` : ''}`);
				return card;
			})
			.filter((element): element is HTMLElement => element instanceof HTMLElement);

		for (const element of elements) {
			element.hidden = false;
		}

		if (elements.length !== visibleMovieEntries.length || entries.some((entry, index) => entry !== visibleMovieEntries[index])) {
			searchResultsGrid.replaceChildren(...elements);
		}
		visibleMovieEntries = entries.filter((entry) => entry.element instanceof HTMLElement);
	};

	const renderResultPage = (): void => {
		const start = currentPage * pageSize;
		renderMovieGrid(matchingMovieEntries.slice(start, start + pageSize));
		if (pagination) pagination.hidden = matchingMovieEntries.length <= pageSize;
		if (previousPage) previousPage.disabled = currentPage === 0;
		if (nextPage) nextPage.disabled = start + pageSize >= matchingMovieEntries.length;
		if (pageSummary) pageSummary.textContent = `${start + 1}–${Math.min(start + pageSize, matchingMovieEntries.length)} de ${resultCountFormatter.format(matchingMovieEntries.length)}`;
	};

	const updateClearButtonVisibility = (): void => {
		const shouldShow = hasActiveCatalogQuery();
		if (clearButton instanceof HTMLButtonElement) {
			clearButton.hidden = !shouldShow;
			clearButton.setAttribute(
				'aria-label',
				input.value.trim().length > 0 &&
					activeGenres.length === 0 &&
					activeEditorialFilters.length === 0 &&
					activeSubgenres.length === 0 &&
					activePlatforms.length === 0
					? 'Borrar búsqueda'
					: 'Limpiar filtros y búsqueda',
			);
		}
	};

	const updateResultCounter = (visibleCount: number): void => {
		if (
			!(resultCounter instanceof HTMLElement) ||
			!(resultCount instanceof HTMLElement) ||
			!(resultCountLabel instanceof HTMLElement)
		) return;

		const isFiltered = hasActiveCatalogQuery();
		const displayedCount = isFiltered ? visibleCount : totalMovieCount;
		const displayedLabel = isFiltered
			? `resultado${displayedCount === 1 ? '' : 's'}`
			: 'películas en catálogo';

		resultCount.textContent = resultCountFormatter.format(displayedCount);
		resultCountLabel.textContent = displayedLabel;
		resultCounter.setAttribute('aria-label', `${resultCountFormatter.format(displayedCount)} ${displayedLabel}`);
	};

	const hideSuggestions = (): void => {
		activeSuggestionIndex = -1;
		currentSuggestions = [];
		if (suggestionsBox) {
			suggestionsBox.hidden = true;
		}
		suggestionsList?.replaceChildren();
	};

	const updateSuggestionHighlight = (): void => {
		if (!(suggestionsList instanceof HTMLElement)) return;

		const options = Array.from(
			suggestionsList.querySelectorAll<HTMLAnchorElement>('[data-movie-search-suggestion]'),
		);

		for (const option of options) {
			const optionIndex = Number(option.dataset.suggestionIndex ?? '-1');
			option.classList.toggle('is-active', optionIndex === activeSuggestionIndex);
		}
	};

	const getSuggestionScore = (entry: SearchSuggestionEntry, query: string): number => {
		const cached = suggestionScores.get(entry);
		if (cached !== undefined) return cached;
		if (entry.entryType === 'movie' && queryResult) {
			const rank = queryResult.ranks.get(entry.slug) ?? 300;
			suggestionScores.set(entry, rank);
			return rank;
		}
		const normalizedTitle = entry.entryType === 'movie' && entry.normalizedOriginalTitle.includes(query) && !entry.normalizedTitle.includes(query)
			? entry.normalizedOriginalTitle : entry.normalizedTitle;
		const normalizedMeta = entry.normalizedMeta;
		let score = 300;

		if (entry.entryType === 'person') score -= 35;
		if (entry.entryType === 'person' && matchesPersonName(entry.normalizedTitle, query)) score -= 50;
		if (entry.entryType === 'person' && !entry.normalizedTitle.includes(query) && matchesPersonName(entry.normalizedTitle, query)) score -= 160;
		if (normalizedTitle === query) score -= 260;
		if (normalizedTitle.startsWith(query)) score -= 180;
		else if (normalizedTitle.includes(query)) score -= 120;
		else if (entry.searchable.startsWith(query)) score -= 90;
		else if (entry.searchable.includes(query)) score -= 40;

		if (entry.entryType === 'movie' && entry.year === query) score -= 35;
		if (normalizedMeta.includes(query)) score -= 20;

		suggestionScores.set(entry, score);
		return score;
	};

	const renderSuggestions = (query: string, matchingEntries: SearchSuggestionEntry[]): void => {
		if (!(suggestionsBox && suggestionsList && suggestionsCopy)) {
			return;
		}
		if (suggestionsDismissed) {
			hideSuggestions();
			return;
		}

		if (query.length === 0 || matchingEntries.length === 0) {
			hideSuggestions();
			return;
		}

		// Select six suggestions in one pass; don't sort/normalize the entire pool.
		const suggestions: SearchSuggestionEntry[] = [];
		for (const entry of matchingEntries) {
			const score = getSuggestionScore(entry, query);
			const position = suggestions.findIndex((other) => score < getSuggestionScore(other, query));
			if (position >= 0) suggestions.splice(position, 0, entry);
			else if (suggestions.length < 6) suggestions.push(entry);
			if (suggestions.length > 6) suggestions.pop();
		}
		if (renderedSuggestionQuery === query && currentSuggestions.length === suggestions.length && suggestions.every((entry, index) => entry === currentSuggestions[index])) {
			suggestionsBox.hidden = false;
			return;
		}

		renderedSuggestionQuery = query;
		currentSuggestions = suggestions;
		activeSuggestionIndex = -1;
		suggestionsCopy.textContent = `${matchingEntries.length} coincidencia${
			matchingEntries.length === 1 ? '' : 's'
		} rápida${matchingEntries.length === 1 ? '' : 's'}.`;

		const suggestionNodes = suggestions.map((entry, index) => {
			const link = document.createElement('a');
			link.className = 'movie-search__suggestion';
			link.href = entry.url;
			link.dataset.movieSearchSuggestion = 'true';
			link.dataset.suggestionIndex = String(index);

			const poster = document.createElement('img');
			poster.className = 'movie-search__suggestion-poster';
			if (entry.entryType === 'movie') {
				poster.dataset.cinepostaPoster = 'true';
				poster.dataset.posterSearchTitle = entry.title;
				poster.dataset.posterSearchYear = entry.year;
			}
			poster.src = entry.posterUrl;
			poster.alt = '';
			poster.loading = 'lazy';
			poster.decoding = 'async';
			poster.width = 48;
			poster.height = 72;

			const body = document.createElement('span');
			body.className = 'movie-search__suggestion-body';

			const title = document.createElement('span');
			title.className = 'movie-search__suggestion-title';
			title.textContent = entry.title;

			const meta = document.createElement('span');
			meta.className = 'movie-search__suggestion-meta';
			meta.textContent = entry.meta;

			body.append(title, meta);

			if (entry.cast) {
				const cast = document.createElement('span');
				cast.className = 'movie-search__suggestion-cast';
				cast.textContent = entry.cast;
				body.append(cast);
			}
			if (entry.entryType === 'movie') {
				const credits = queryResult?.characterMatches.get(entry.slug) ?? [];
				for (const credit of credits) {
					body.append(Object.assign(document.createElement('span'), { className: 'movie-search__suggestion-meta', textContent: `${credit.character} · ${credit.actor}` }));
				}
			}
			if (entry.entryType === 'movie' && queryResult?.parsed.text) {
				const text = normalize(queryResult.parsed.text);
				const alias = entry.searchAliases.split(' | ').find((value) => value === text);
				if (alias && alias !== entry.normalizedTitle && alias !== entry.normalizedOriginalTitle) {
					body.append(Object.assign(document.createElement('span'), { className: 'movie-search__suggestion-meta', textContent: `También conocida como: ${alias}` }));
				}
			}

			if (entry.entryType === 'person') {
				const tag = document.createElement('span');
				tag.className = 'movie-search__suggestion-tag';
				tag.textContent = 'Persona';
				body.append(tag);
			}

			link.append(poster, body);
			return link;
		});

		suggestionsList.replaceChildren(...suggestionNodes);
		suggestionsBox.hidden = false;
	};

	const updateSummary = (visibleCount: number): void => {
		renderActiveFilters();
		updateClearButtonVisibility();
		updateResultCounter(visibleCount);
		if (summaries.length === 0) return;

		const query = normalize(input.value);
		const hasQuery = query.length > 0;
		const hasGenre = activeGenres.length > 0;
		const hasEditorialFilter = activeEditorialFilters.length > 0;
		const hasSubgenre = activeSubgenres.length > 0;
		const hasPlatform = activePlatforms.length > 0;

		if (!hasQuery && !hasGenre && !hasEditorialFilter && !hasSubgenre && !hasPlatform) {
			for (const summary of summaries) {
				summary.textContent = `${visibleCount} títulos recientes visibles de ${totalMovieCount} publicados.`;
			}
			return;
		}

		const parts: string[] = [];
		if (hasGenre) {
			const genreSummaryPart = getFilterSummaryPart(
				activeGenres.length === 1 ? 'género' : 'géneros',
				genreChips,
				'homeGenreId',
				activeGenres,
			);
			if (genreSummaryPart) parts.push(genreSummaryPart);
		}
		if (hasEditorialFilter) {
			const editorialSummaryPart = getFilterSummaryPart(
				activeEditorialFilters.length === 1 ? 'filtro' : 'filtros',
				genreChips,
				'homeGenreId',
				activeEditorialFilters,
			);
			if (editorialSummaryPart) parts.push(editorialSummaryPart);
		}
		if (hasSubgenre) {
			const subgenreSummaryPart = getFilterSummaryPart(
				activeSubgenres.length === 1 ? 'subgénero' : 'subgéneros',
				subgenreChips,
				'homeSubgenreId',
				activeSubgenres,
			);
			if (subgenreSummaryPart) parts.push(subgenreSummaryPart);
		}
		if (hasPlatform) {
			const platformSummaryPart = getFilterSummaryPart(
				activePlatforms.length === 1 ? 'plataforma' : 'plataformas',
				platformChips,
				'homePlatformId',
				activePlatforms,
			);
			if (platformSummaryPart) parts.push(platformSummaryPart);
		}
		if (hasQuery) {
			parts.push(`búsqueda "${input.value.trim()}"`);
		}

		for (const summary of summaries) {
			summary.textContent = `${visibleCount} resultado${visibleCount === 1 ? '' : 's'} para ${parts.join(' + ')}.`;
		}
	};

	const stopStatusRotation = (): void => {
		window.clearInterval(statusRotateTimer);
		statusRotateTimer = 0;
	};

	const hideStatus = (): void => {
		window.clearTimeout(statusHideTimer);
		stopStatusRotation();
		if (statusBox instanceof HTMLElement) {
			statusBox.hidden = true;
		}
	};

	const showStatus = (phrases: string[]): void => {
		if (!(statusBox && statusCopy)) return;

		const nextPhrases = phrases.length > 0 ? phrases : catalogLoadingPhrases;
		const signature = nextPhrases.join('|');

		if (signature !== activeStatusPhrases.join('|')) {
			activeStatusPhrases = nextPhrases.slice();
			activeStatusIndex = 0;
		}

		statusCopy.textContent = activeStatusPhrases[activeStatusIndex] ?? 'Bancá...';
		statusBox.hidden = false;
		window.clearTimeout(statusHideTimer);

		if (statusRotateTimer !== 0) return;

		statusRotateTimer = window.setInterval(() => {
			if (!(statusCopy instanceof HTMLElement) || activeStatusPhrases.length === 0) return;

			activeStatusIndex = (activeStatusIndex + 1) % activeStatusPhrases.length;
			statusCopy.textContent = activeStatusPhrases[activeStatusIndex];
		}, 1350);
	};

	const prioritizeVisiblePosters = (entries: MovieIndexEntry[]): void => {
		entries.slice(0, 10).forEach((entry, index) => {
			if (!(entry.poster instanceof HTMLImageElement)) return;

			entry.poster.decoding = 'async';
			entry.poster.loading = index < 5 ? 'eager' : 'lazy';
			entry.poster.setAttribute('fetchpriority', index < 3 ? 'high' : 'auto');
		});
	};

	const syncStatusWithVisiblePosters = (mode: StatusMode, visibleCount?: number): void => {
		const visibleEntries = getVisibleEntries();
		const pendingImages = visibleEntries
			.slice(0, mode === 'catalog' ? 12 : 8)
			.map((entry) => entry.poster)
			.filter((poster): poster is HTMLImageElement => poster instanceof HTMLImageElement);
		const imagesToWait = pendingImages.filter((poster) => !poster.complete);
		const nextToken = ++statusToken;

		updateSummary(typeof visibleCount === 'number' ? visibleCount : visibleEntries.length);
		prioritizeVisiblePosters(visibleEntries);

		if (imagesToWait.length === 0) {
			// Keep the empty-state action stable once there are no posters to wait for.
			hideStatus();
			return;
		}

		showStatus(mode === 'catalog' ? catalogLoadingPhrases : searchLoadingPhrases);

		let remainingImages = imagesToWait.length;

		const finish = (): void => {
			if (nextToken !== statusToken) return;
			hideStatus();
		};

		const handlePosterSettled = (): void => {
			if (nextToken !== statusToken) return;
			remainingImages -= 1;
			if (remainingImages <= 0) {
				finish();
			}
		};

		for (const poster of imagesToWait) {
			poster.addEventListener('load', handlePosterSettled, { once: true });
			poster.addEventListener('error', handlePosterSettled, { once: true });
		}

		statusHideTimer = window.setTimeout(finish, mode === 'catalog' ? 3200 : 1800);
	};

	const persistHomeState = (): void => {
		try {
			const payload: HomeState = {
				query: input.value,
				genres: [...activeGenres],
				editorialFilters: [...activeEditorialFilters],
				subgenres: [...activeSubgenres],
				platforms: [...activePlatforms],
				minScore: activeMinScore,
				years: [...activeYears],
				recentPremiere: activeRecentPremiere,
				sort: activeSort,
				sortExplicit: activeSortExplicit,
				page: currentPage,
				url: window.location.pathname + window.location.search,
				scrollY: Math.max(0, Math.round(window.scrollY)),
				ts: Date.now(),
			};

			sessionStorage.setItem(homeStateKey, JSON.stringify(payload));
		} catch {
			// Ignore storage errors.
		}
	};

	const runFilter = (): number => {
		const query = normalize(input.value);
		const genreKey = activeGenres.join('|');
		const editorialFilterKey = activeEditorialFilters.join('|');
		const subgenreKey = activeSubgenres.join('|');
		const platformKey = activePlatforms.join('|');
		const yearKey = activeYears.join('|');

		updateClearButtonVisibility();

		if (
			query === lastAppliedQuery &&
			genreKey === lastAppliedGenre &&
			editorialFilterKey === lastAppliedEditorialFilters &&
			subgenreKey === lastAppliedSubgenre &&
			platformKey === lastAppliedPlatform
			&& activeMinScore === lastAppliedMinScore
			&& yearKey === lastAppliedYears
			&& activeRecentPremiere === lastAppliedRecentPremiere
			&& activeSort === lastAppliedSort
			&& activeSortExplicit === lastAppliedSortExplicit
		) {
			const visibleCount = matchingMovieEntries.length;
			renderSuggestions(query, getSuggestionMatches(query, matchingMovieEntries));
			updateSummary(visibleCount);
			return visibleCount;
		}

		lastAppliedQuery = query;
		lastAppliedGenre = genreKey;
		lastAppliedEditorialFilters = editorialFilterKey;
		lastAppliedSubgenre = subgenreKey;
		lastAppliedPlatform = platformKey;
		lastAppliedMinScore = activeMinScore;
		lastAppliedYears = yearKey;
		lastAppliedRecentPremiere = activeRecentPremiere;
		lastAppliedSort = activeSort;
		lastAppliedSortExplicit = activeSortExplicit;
		suggestionScores.clear();
		performance.clearMeasures('cineposta:search');
		performance.mark('cineposta:search:start');
		queryResult = query ? movieSearch.search(query) : null;
		if (interpretation) {
			interpretation.textContent = queryResult?.explanation ?? '';
			interpretation.hidden = !interpretation.textContent;
		}

		let matchingEntries: MovieIndexEntry[] = [];
		const shouldShowFullCatalogMatches = hasActiveCatalogQuery();
		const rankByRelevance = Boolean(query) && !activeSortExplicit;
		const relevanceBuckets = new Map<number, MovieIndexEntry[]>();
		const catalog = shouldShowFullCatalogMatches ? getOrderedCatalog(activeSort) : movieIndex;

		for (const entry of catalog) {
			if (!shouldShowFullCatalogMatches) {
				if (entry.initial) {
					matchingEntries.push(entry);
				}
				continue;
			}

			// Musical also applies to films in other primary lanes, such as animation or comedy.
			const genreMatch = matchesCatalogGenre(activeGenres, entry);
			const editorialFilterMatch = matchesAnyFilterValue(activeEditorialFilters, entry.genres);
			const subgenreMatch = matchesAnyFilterValue(activeSubgenres, entry.subgenres);
			const platformMatch = matchesAnyFilterValue(activePlatforms, entry.platforms);
			const scoreMatch = activeMinScore === null || (entry.score !== null && entry.score >= activeMinScore);
			const yearMatch = isMovieYearMatch(entry.year, activeYears);
			const premiereMatch = !activeRecentPremiere || entry.recentPremiere;
			const queryMatch = queryResult === null || queryResult.ranks.has(entry.slug);
			const show = genreMatch && editorialFilterMatch && subgenreMatch && platformMatch && scoreMatch && yearMatch && premiereMatch && queryMatch;

			if (show) {
				if (rankByRelevance) {
					const rank = getSuggestionScore(entry, query);
					const bucket = relevanceBuckets.get(rank);
					if (bucket) bucket.push(entry);
					else relevanceBuckets.set(rank, [entry]);
				} else matchingEntries.push(entry);
			}
		}

		if (rankByRelevance) {
			// Relevance has a small, fixed set of numeric ranks. Preserve cached catalog order
			// within each bucket, sorting only those ranks rather than thousands of records.
			matchingEntries = [...relevanceBuckets.keys()].sort((a, b) => a - b).flatMap((rank) => relevanceBuckets.get(rank) ?? []);
		} else if (!shouldShowFullCatalogMatches) {
			matchingEntries.sort((left, right) => (initialOrder.get(left.slug) ?? 0) - (initialOrder.get(right.slug) ?? 0));
		}

		matchingMovieEntries = matchingEntries;
		currentPage = 0;
		renderResultPage();
		const visibleCount = matchingEntries.length;

		if (emptyState instanceof HTMLElement) {
			emptyState.hidden = visibleCount > 0 || !shouldShowFullCatalogMatches;
			if (visibleCount === 0 && emptyCopy && emptyAction) {
				const blockedByControls = Boolean(queryResult?.ranks.size);
				emptyCopy.textContent = blockedByControls
					? 'Encontramos películas para esa búsqueda, pero ninguna cumple los filtros manuales que elegiste.'
					: query ? 'No encontramos esa combinación en el catálogo. Probá el título original, un nombre completo o menos condiciones. La disponibilidad es la registrada en CinePosta.'
					: 'No apareció nada con ese combo. Probá aflojar algún filtro.';
				emptyAction.textContent = blockedByControls || !query ? 'Quitar filtros manuales' : 'Editar búsqueda';
				emptyAction.dataset.clearManualFilters = String(blockedByControls || !query);
			}
		}

		renderSuggestions(query, getSuggestionMatches(query, matchingEntries));
		updateSummary(visibleCount);
		performance.measure('cineposta:search', 'cineposta:search:start');
		performance.clearMarks('cineposta:search:start');
		return visibleCount;
	};

	const applyGenreUI = (): void => {
		for (const chip of genreChips) {
			const chipGenre = chip.dataset.homeGenreId;
			const activeValues = chip.dataset.homeGenreKind === 'editorial' ? activeEditorialFilters : activeGenres;
			const isActive = Boolean(chipGenre && activeValues.includes(chipGenre));
			chip.classList.toggle('is-active', isActive);
			chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
		}
	};

	const applySubgenreUI = (): void => {
		for (const chip of subgenreChips) {
			const chipSubgenre = chip.dataset.homeSubgenreId;
			const isActive = Boolean(chipSubgenre && activeSubgenres.includes(chipSubgenre));
			chip.classList.toggle('is-active', isActive);
			chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
		}
	};

	const applyPlatformUI = (): void => {
		for (const chip of platformChips) {
			const chipPlatform = chip.dataset.homePlatformId;
			const isActive = Boolean(chipPlatform && activePlatforms.includes(chipPlatform));
			chip.classList.toggle('is-active', isActive);
			chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
		}
	};

	const applyScoreUI = (): void => {
		for (const chip of scoreChips) {
			const value = sanitizeMinScore(chip.dataset.homeScoreMin);
			const isActive = value === activeMinScore;
			chip.classList.toggle('is-active', isActive);
			chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
		}
	};

	const applyYearUI = (): void => {
		for (const chip of yearChips) {
			const value = chip.dataset.homeYearId;
			const isActive = Boolean(value && activeYears.includes(value));
			chip.classList.toggle('is-active', isActive);
			chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
		}
		if (specificYearSelect instanceof HTMLSelectElement) {
			const selectedYear = activeYears.find((value) => value.startsWith('year-')) ?? '';
			specificYearSelect.value = selectedYear;
		}
	};

	const applyQuickFilterUI = (): void => {
		for (const chip of quickFilterChips) {
			const quickFilter = chip.dataset.homeQuickFilter;
			const isActive =
				(quickFilter === 'new-and-good' && activeRecentPremiere && activeMinScore === 7 && activeSort === 'newest') ||
				(quickFilter === 'premieres' && activeRecentPremiere && activeSort === 'newest') ||
				(quickFilter === 'recommended' && activeMinScore === 7);
			chip.classList.toggle('is-active', isActive);
			chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
		}
	};

	const applySortUI = (): void => {
		if (sortSelect instanceof HTMLSelectElement) sortSelect.value = activeSort;
	};

	const resetCatalog = (mode: StatusMode = 'catalog', historyMode: HistoryUpdateMode = 'replace'): number => {
		filterScheduleVersion += 1;
		window.clearTimeout(filterTimer);
		window.cancelAnimationFrame(filterFrame);
		activeGenres = [];
		activeEditorialFilters = [];
		activeSubgenres = [];
		activePlatforms = [];
		activeMinScore = null;
		activeYears = [];
		activeRecentPremiere = false;
		activeSort = 'newest';
		activeSortExplicit = false;
		input.value = '';
		hideSuggestions();
		applyGenreUI();
		applySubgenreUI();
		applyPlatformUI();
		applyScoreUI();
		applyYearUI();
		applyQuickFilterUI();
		applySortUI();
		updateHomeUrl(historyMode);
		updateClearButtonVisibility();
		removeStoredHomeState();
		setReturnBehavior(null);
		const visibleCount = runFilter();
		syncStatusWithVisiblePosters(mode, visibleCount);
		return visibleCount;
	};

	const settleSearchAndHideSuggestions = (): void => {
		suggestionsDismissed = true;
		filterScheduleVersion += 1;
		window.clearTimeout(filterTimer);
		window.cancelAnimationFrame(filterFrame);
		filterTimer = 0;
		filterFrame = 0;

		const visibleCount = runFilter();
		updateHomeUrl('replace');
		persistHomeState();
		syncStatusWithVisiblePosters('search', visibleCount);
		hideSuggestions();
	};

	const scheduleFilter = (): void => {
		window.clearTimeout(filterTimer);
		window.cancelAnimationFrame(filterFrame);
		filterTimer = 0;
		filterFrame = 0;
		const scheduleVersion = ++filterScheduleVersion;
		showStatus(searchLoadingPhrases);
		filterTimer = window.setTimeout(() => {
			if (scheduleVersion !== filterScheduleVersion) return;
			filterTimer = 0;
			filterFrame = window.requestAnimationFrame(() => {
				if (scheduleVersion !== filterScheduleVersion) return;
				filterFrame = 0;
				const visibleCount = runFilter();
				updateHomeUrl('replace');
				persistHomeState();
				syncStatusWithVisiblePosters('search', visibleCount);
			});
		}, 175);
	};

	const scrollToVisibleSearchResults = (): void => {
		if (!isDesktopSearchLayout()) return;

		const firstVisibleResult = getVisibleEntries()[0]?.element;
		const scrollTarget = firstVisibleResult ?? searchResultsGrid;
		if (!(scrollTarget instanceof HTMLElement)) return;

		window.requestAnimationFrame(() => {
			const targetTop = Math.max(0, scrollTarget.getBoundingClientRect().top + window.scrollY - 16);
			window.scrollTo({
				top: targetTop,
				left: 0,
				behavior: getScrollBehavior(),
			});
		});
	};

	const confirmDesktopSearch = (): void => {
		if (!isDesktopSearchLayout() || input.value.trim().length === 0) return;

		suggestionsDismissed = true;
		filterScheduleVersion += 1;
		window.clearTimeout(filterTimer);
		window.cancelAnimationFrame(filterFrame);

		const visibleCount = runFilter();
		updateHomeUrl('replace');
		persistHomeState();
		syncStatusWithVisiblePosters('search', visibleCount);
		hideSuggestions();

		if (visibleCount > 0) {
			scrollToVisibleSearchResults();
		}
	};

	const applyHomeFilterState = (state: HomeFilterState): void => {
		filterScheduleVersion += 1;
		window.clearTimeout(filterTimer);
		window.cancelAnimationFrame(filterFrame);
		input.value = state.query.slice(0, 300);
		activeGenres = sanitizeFilterValues(state.genres, primaryGenreIds);
		activeEditorialFilters = sanitizeFilterValues(state.editorialFilters, editorialFilterIds);
		activeSubgenres = sanitizeFilterValues(state.subgenres, subgenreIds);
		activePlatforms = sanitizeFilterValues(state.platforms, platformIds);
		activeMinScore = sanitizeMinScore(state.minScore);
		activeYears = sanitizeFilterValues(state.years, yearIds);
		activeRecentPremiere = state.recentPremiere;
		activeSort = state.sort;
		activeSortExplicit = state.sortExplicit ?? state.sort !== 'newest';
		applyGenreUI();
		applySubgenreUI();
		applyPlatformUI();
		applyScoreUI();
		applyYearUI();
		applyQuickFilterUI();
		applySortUI();
		updateClearButtonVisibility();
		lastAppliedQuery = '\u0000';
		lastAppliedGenre = '';
		lastAppliedEditorialFilters = '';
		lastAppliedSubgenre = '';
		lastAppliedPlatform = '';
		lastAppliedMinScore = null;
		lastAppliedYears = '';
		lastAppliedRecentPremiere = false;
		lastAppliedSort = 'newest';
		lastAppliedSortExplicit = false;
	};

	const getCurrentFilterMode = (): StatusMode => (hasActiveCatalogQuery() ? 'search' : 'catalog');

	const renderCurrentHomeState = (): void => {
		const mode = getCurrentFilterMode();
		const visibleCount = runFilter();
		syncStatusWithVisiblePosters(mode, visibleCount);
	};

	const restoreUrlHomeState = (): void => {
		const urlState = readHomeStateFromUrl();
		applyHomeFilterState(urlState ?? {
			query: '',
			genres: [],
			editorialFilters: [],
			subgenres: [],
			platforms: [],
			minScore: null,
			years: [],
			recentPremiere: false,
			sort: 'newest',
			sortExplicit: false,
		});
		if (urlState) {
			updateHomeUrl('replace');
		}
		renderCurrentHomeState();
	};

	const restoreHomeState = (): void => {
		const urlState = readHomeStateFromUrl();
		let parsed: StoredHomeState | null = null;

		try {
			const raw = sessionStorage.getItem(homeStateKey);
			if (raw) {
				parsed = JSON.parse(raw) as StoredHomeState;
			}
		} catch {
			parsed = null;
		}
		const restorePage = (): void => {
			if (!parsed || parsed.url !== window.location.pathname + window.location.search) return;
			const page = Number(parsed.page);
			const age = Date.now() - Number(parsed.ts ?? 0);
			if (!Number.isInteger(page) || page <= 0 || page * pageSize >= matchingMovieEntries.length || !Number.isFinite(age) || age > 30 * 60 * 1000) return;
			currentPage = page;
			renderResultPage();
			syncStatusWithVisiblePosters(getCurrentFilterMode(), matchingMovieEntries.length);
		};
		if (urlState) {
			applyHomeFilterState(urlState);
			updateHomeUrl('replace');
			renderCurrentHomeState();
			restorePage();
			return;
		}

		if (!parsed || typeof parsed !== 'object') {
			renderCurrentHomeState();
			return;
		}

		const ageMs = Date.now() - Number(parsed.ts ?? 0);
		if (!Number.isFinite(ageMs) || ageMs > 1000 * 60 * 30) {
			removeStoredHomeState();
			renderCurrentHomeState();
			return;
		}

		applyHomeFilterState({
			query: typeof parsed.query === 'string' ? parsed.query.slice(0, 300) : '',
			genres: sanitizeFilterValues(parsed.genres ?? parsed.genre, primaryGenreIds),
			editorialFilters: sanitizeFilterValues(parsed.editorialFilters, editorialFilterIds),
			subgenres: sanitizeFilterValues(parsed.subgenres ?? parsed.subgenre, subgenreIds),
			platforms: sanitizeFilterValues(parsed.platforms ?? parsed.platform, platformIds),
			minScore: sanitizeMinScore(parsed.minScore) ?? (parsed.absoluteCinema === true ? 10 : null),
			years: sanitizeFilterValues(parsed.years ?? parsed.year, yearIds),
			recentPremiere: parsed.recentPremiere === true,
			sort: isMovieSort(parsed.sort) ? parsed.sort : 'newest',
			sortExplicit:
				typeof parsed.sortExplicit === 'boolean'
					? parsed.sortExplicit
					: isMovieSort(parsed.sort) && parsed.sort !== 'newest',
		});
		updateHomeUrl('replace');
		renderCurrentHomeState();
		restorePage();

		const savedScrollY = Number(parsed.scrollY);
		if (Number.isFinite(savedScrollY) && savedScrollY > 0) {
			window.requestAnimationFrame(() => {
				window.scrollTo(0, savedScrollY);
			});
		}

		removeStoredHomeState();
	};

	const applyFilterChange = (): void => {
		applyGenreUI();
		applySubgenreUI();
		applyPlatformUI();
		applyScoreUI();
		applyYearUI();
		applyQuickFilterUI();
		applySortUI();
		showStatus(searchLoadingPhrases);
		updateHomeUrl('push');
		const visibleCount = runFilter();
		syncStatusWithVisiblePosters('search', visibleCount);
		persistHomeState();
	};

	for (const chip of genreChips) {
		chip.addEventListener('click', () => {
			const nextGenre = chip.dataset.homeGenreId;
			if (!nextGenre) return;
			const targetValues = chip.dataset.homeGenreKind === 'editorial' ? activeEditorialFilters : activeGenres;
			toggleFilterValue(targetValues, nextGenre);
			applyFilterChange();
		});
	}

	for (const chip of subgenreChips) {
		chip.addEventListener('click', () => {
			const nextSubgenre = chip.dataset.homeSubgenreId;
			if (!nextSubgenre) return;
			toggleFilterValue(activeSubgenres, nextSubgenre);
			applyFilterChange();
		});
	}

	for (const chip of platformChips) {
		chip.addEventListener('click', () => {
			const nextPlatform = chip.dataset.homePlatformId;
			if (!nextPlatform) return;
			toggleFilterValue(activePlatforms, nextPlatform);
			applyFilterChange();
		});
	}

	for (const chip of scoreChips) {
		chip.addEventListener('click', () => {
			activeMinScore = sanitizeMinScore(chip.dataset.homeScoreMin);
			applyFilterChange();
		});
	}

	for (const chip of yearChips) {
		chip.addEventListener('click', () => {
			const year = chip.dataset.homeYearId;
			if (!year) return;
			toggleFilterValue(activeYears, year);
			applyFilterChange();
		});
	}

	specificYearSelect?.addEventListener('change', () => {
		const selectedYear = specificYearSelect.value;
		activeYears = activeYears.filter((value) => !value.startsWith('year-'));
		if (selectedYear) activeYears.push(selectedYear);
		applyFilterChange();
	});

	sortSelect?.addEventListener('change', () => {
		activeSort = isMovieSort(sortSelect.value) ? sortSelect.value : 'newest';
		activeSortExplicit = true;
		applyFilterChange();
	});

	for (const chip of quickFilterChips) {
		chip.addEventListener('click', () => {
			switch (chip.dataset.homeQuickFilter) {
				case 'new-and-good':
					activeRecentPremiere = true;
					activeMinScore = 7;
					activeSort = 'newest';
					activeSortExplicit = false;
					break;
				case 'premieres':
					activeRecentPremiere = true;
					activeMinScore = null;
					activeSort = 'newest';
					activeSortExplicit = false;
					break;
				case 'recommended':
					activeRecentPremiere = false;
					activeMinScore = 7;
					activeSort = 'newest';
					activeSortExplicit = false;
					break;
				default:
					return;
			}
			applyFilterChange();
		});
	}

	const removeActiveFilter = (event: Event): void => {
		const target = event.target;
		const removeButton = target instanceof Element
			? target.closest<HTMLButtonElement>('[data-home-remove-filter]')
			: null;
		if (!(removeButton instanceof HTMLButtonElement)) return;

		const group = removeButton.dataset.homeRemoveFilter;
		const value = removeButton.dataset.homeRemoveFilterValue ?? '';
		if (group === 'query') {
			input.value = '';
		} else if (group === 'genre') {
			activeGenres = activeGenres.filter((item) => item !== value);
		} else if (group === 'editorial') {
			activeEditorialFilters = activeEditorialFilters.filter((item) => item !== value);
		} else if (group === 'subgenre') {
			activeSubgenres = activeSubgenres.filter((item) => item !== value);
		} else if (group === 'platform') {
			activePlatforms = activePlatforms.filter((item) => item !== value);
		} else if (group === 'score') {
			activeMinScore = null;
		} else if (group === 'year') {
			activeYears = activeYears.filter((item) => item !== value);
		} else if (group === 'premiere') {
			activeRecentPremiere = false;
		} else if (group === 'sort') {
			activeSort = 'newest';
			activeSortExplicit = false;
		} else {
			return;
		}

		applyFilterChange();
	};

	activeFiltersList?.addEventListener('click', removeActiveFilter);
	advancedActiveFiltersList?.addEventListener('click', removeActiveFilter);
	advancedFilters?.addEventListener('toggle', renderActiveFilters);
	// Keep each description inside the animated panel, including the outermost chips.
	function positionFilterDescription(event: Event) {
		const chip = event.target;
		if (!(chip instanceof HTMLButtonElement) || !chip.hasAttribute('data-filter-description') || !advancedFilters) return;
		const half = parseFloat(getComputedStyle(chip, '::before').width) / 2;
		if (!half) return;
		const panel = advancedFilters.getBoundingClientRect();
		const button = chip.getBoundingClientRect();
		const center = Math.max(panel.left + half + 4, Math.min(button.left + button.width / 2, panel.right - half - 4));
		chip.style.setProperty('--description-center', `${center - button.left - chip.clientLeft}px`);
	}
	advancedFilters?.addEventListener('pointerover', positionFilterDescription);
	advancedFilters?.addEventListener('focusin', positionFilterDescription);

	applyGenreUI();
	applySubgenreUI();
	applyPlatformUI();
	applyScoreUI();
	applyYearUI();
	applyQuickFilterUI();
	applySortUI();
	updateClearButtonVisibility();

	input.addEventListener('input', () => {
		suggestionsDismissed = false;
		// Keyboard navigation must never activate suggestions from the previous query.
		hideSuggestions();
		updateClearButtonVisibility();
		scheduleFilter();
	});

	const changePage = (direction: number): void => {
		const page = currentPage + direction;
		if (page < 0 || page * pageSize >= matchingMovieEntries.length) return;
		currentPage = page;
		renderResultPage();
		persistHomeState();
		syncStatusWithVisiblePosters(getCurrentFilterMode(), matchingMovieEntries.length);
		// Put keyboard and touch users at the beginning of the new page.
		searchResultsGrid?.scrollIntoView({ block: 'start', behavior: 'auto' });
	};
	previousPage?.addEventListener('click', () => changePage(-1));
	nextPage?.addEventListener('click', () => changePage(1));

	input.addEventListener('focus', () => {
		if (
			input.value.trim().length > 0 &&
			currentSuggestions.length > 0 &&
			!suggestionsDismissed &&
			suggestionsBox instanceof HTMLElement
		) {
			suggestionsBox.hidden = false;
		}
	});

	input.addEventListener('keydown', (event: KeyboardEvent) => {
		if (
			event.key === 'Enter' &&
			activeSuggestionIndex < 0 &&
			input.value.trim().length > 0 &&
			isDesktopSearchLayout()
		) {
			event.preventDefault();
			confirmDesktopSearch();
			return;
		}

		if (currentSuggestions.length === 0) {
			if (event.key === 'Escape') {
				event.preventDefault();
				settleSearchAndHideSuggestions();
			}
			return;
		}

		if (event.key === 'ArrowDown') {
			event.preventDefault();
			activeSuggestionIndex = Math.min(activeSuggestionIndex + 1, currentSuggestions.length - 1);
			updateSuggestionHighlight();
			return;
		}

		if (event.key === 'ArrowUp') {
			event.preventDefault();
			activeSuggestionIndex = Math.max(activeSuggestionIndex - 1, 0);
			updateSuggestionHighlight();
			return;
		}

		if (event.key === 'Enter') {
			if (activeSuggestionIndex >= 0) {
				event.preventDefault();
				if (currentSuggestions[activeSuggestionIndex]?.entryType === 'movie') {
					persistHomeState();
				} else {
					prepareResetOnReturn();
				}
				window.location.href = currentSuggestions[activeSuggestionIndex].url;
				return;
			}

			const query = normalize(input.value);
			const firstSuggestion = currentSuggestions[0];
			if (
				firstSuggestion?.entryType === 'person' &&
				normalize(firstSuggestion.title) === query
			) {
				event.preventDefault();
				prepareResetOnReturn();
				window.location.href = firstSuggestion.url;
			}
			return;
		}

		if (event.key === 'Escape') {
			event.preventDefault();
			settleSearchAndHideSuggestions();
		}
	});

	if (suggestionsList instanceof HTMLElement) {
		suggestionsList.addEventListener('mousemove', (event: MouseEvent) => {
			const target = event.target;
			const suggestion =
				target instanceof Element
					? target.closest<HTMLAnchorElement>('[data-movie-search-suggestion]')
					: null;

			if (!(suggestion instanceof HTMLAnchorElement)) return;

			activeSuggestionIndex = Number(suggestion.dataset.suggestionIndex ?? '-1');
			updateSuggestionHighlight();
		});

		suggestionsList.addEventListener('click', (event: MouseEvent) => {
			const target = event.target;
			const suggestion =
				target instanceof Element
					? target.closest<HTMLAnchorElement>('[data-movie-search-suggestion]')
					: null;

			if (!(suggestion instanceof HTMLAnchorElement)) return;
			if (!isPlainLeftClick(event)) return;

			const suggestionIndex = Number(suggestion.dataset.suggestionIndex ?? '-1');
			if (currentSuggestions[suggestionIndex]?.entryType === 'movie') {
				persistHomeState();
			} else {
				prepareResetOnReturn();
			}
		});
	}

	clearButton?.addEventListener('click', () => {
		showStatus(catalogLoadingPhrases);
		resetCatalog('catalog', 'push');
		input.focus();
	});

	filterResetButton?.addEventListener('click', () => {
		resetCatalog('catalog', 'push');
		input.focus();
	});
	emptyAction?.addEventListener('click', () => {
		if (emptyAction.dataset.clearManualFilters === 'true') {
			applyHomeFilterState({ query: input.value, genres: [], editorialFilters: [], subgenres: [], platforms: [], minScore: null, years: [], recentPremiere: false, sort: activeSort, sortExplicit: activeSortExplicit });
			applyFilterChange();
		}
		// Safari can keep the input focused while the user taps a distant button;
		// focus() alone then leaves the editable field outside the viewport.
		input.scrollIntoView({ block: 'center', behavior: 'auto' });
		input.focus({ preventScroll: true });
	});

	document.addEventListener('pointerdown', (event: PointerEvent) => {
		if (!(event.target instanceof Node) || searchRoot.contains(event.target)) return;
		hideSuggestions();
	});

	if (homeBrandLink instanceof HTMLAnchorElement) {
		homeBrandLink.addEventListener('click', (event) => {
			event.preventDefault();
			skipPersistOnPageHide = true;
			showStatus(catalogLoadingPhrases);
			resetCatalog('catalog');
			window.requestAnimationFrame(() => {
				window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
			});
		});
	}

	window.addEventListener('pagehide', () => {
		if (skipPersistOnPageHide) {
			skipPersistOnPageHide = false;
			return;
		}

		persistHomeState();
	});

	window.addEventListener('pageshow', () => {
		if (consumeReturnBehavior() !== 'reset') return;
		resetCatalog('catalog');
	});

	window.addEventListener('popstate', () => {
		restoreUrlHomeState();
	});

	showStatus(catalogLoadingPhrases);
	renderPeopleShowcase();
	restoreHomeState();
}
