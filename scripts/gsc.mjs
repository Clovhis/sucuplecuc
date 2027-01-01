import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { google } from 'googleapis';

const READONLY_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const WRITE_SCOPE = 'https://www.googleapis.com/auth/webmasters';
const DEFAULT_SITE_URL = process.env.GSC_SITE_URL || 'https://www.cineposta.com.ar/';

function printUsage() {
	console.log(`Usage:
  node scripts/gsc.mjs sites
  node scripts/gsc.mjs sitemaps [--site <site-url>]
  node scripts/gsc.mjs submit-sitemap [--site <site-url>] [--sitemap <sitemap-url>]
  node scripts/gsc.mjs queries [--site <site-url>] [--days <n>] [--limit <n>] [--json]
  node scripts/gsc.mjs pages [--site <site-url>] [--days <n>] [--limit <n>] [--json] [--with-queries]
  Analytics filters: --start-date YYYY-MM-DD --end-date YYYY-MM-DD --country arg --page <absolute-url>
  node scripts/gsc.mjs inspect --url <absolute-url> [--site <site-url>] [--language <code>]
  node scripts/gsc.mjs inspect-sitemap [--site <site-url>] [--sitemap <sitemap-url>] [--path-prefix <pathname> | --urls-file <file>] [--limit <n>] [--concurrency <n>] [--compact]
  --urls-file: one absolute URL per line. Only exact matches in the sitemap are inspected.
  Inspection output includes all results; --compact omits full results and preserves API errors.

Auth env:
  GSC_SITE_URL
  GSC_SERVICE_ACCOUNT_KEY_PATH
  GOOGLE_APPLICATION_CREDENTIALS
  GSC_SERVICE_ACCOUNT_KEY_JSON
`);
}

function parseArgs(argv) {
	const args = { _: [] };

	for (let index = 0; index < argv.length; index += 1) {
		const value = argv[index];
		if (!value.startsWith('--')) {
			args._.push(value);
			continue;
		}

		const key = value.slice(2);
		const nextValue = argv[index + 1];
		if (!nextValue || nextValue.startsWith('--')) {
			args[key] = true;
			continue;
		}

		args[key] = nextValue;
		index += 1;
	}

	return args;
}

function normalizeSiteUrl(value) {
	if (!value) {
		throw new Error('Missing Search Console site URL.');
	}

	return value.endsWith('/') ? value : `${value}/`;
}

async function loadServiceAccountCredentials() {
	if (process.env.GSC_SERVICE_ACCOUNT_KEY_JSON) {
		return JSON.parse(process.env.GSC_SERVICE_ACCOUNT_KEY_JSON);
	}

	let credentialsPath =
		process.env.GSC_SERVICE_ACCOUNT_KEY_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS;

	if (!credentialsPath) {
		const credentialsDir = path.resolve(process.cwd(), 'credentials');
		try {
			const entries = await fs.readdir(credentialsDir, { withFileTypes: true });
			const jsonFiles = entries
				.filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.json'))
				.map((entry) => path.join(credentialsDir, entry.name));

			if (jsonFiles.length === 1) {
				credentialsPath = jsonFiles[0];
			}
		} catch {
			// Ignore auto-discovery failures and fall back to the explicit env vars error below.
		}
	}

	if (!credentialsPath) {
		throw new Error(
			'Missing credentials. Set GSC_SERVICE_ACCOUNT_KEY_PATH, GOOGLE_APPLICATION_CREDENTIALS, or GSC_SERVICE_ACCOUNT_KEY_JSON.',
		);
	}

	const raw = await fs.readFile(credentialsPath, 'utf8');
	return JSON.parse(raw);
}

async function createSearchConsoleClient({ writeAccess = false } = {}) {
	const credentials = await loadServiceAccountCredentials();
	const auth = new google.auth.GoogleAuth({
		credentials,
		scopes: [writeAccess ? WRITE_SCOPE : READONLY_SCOPE],
	});

	return google.searchconsole({
		version: 'v1',
		auth,
	});
}

function getDateRange(days, start, end) {
	if (start || end) {
		const isDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
			!Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
		if (!isDate(start) || !isDate(end) || start > end) {
			throw new Error('Provide valid --start-date and --end-date in chronological YYYY-MM-DD order.');
		}
		return { startDate: start, endDate: end };
	}
	const numericDays = Number(days);
	if (!Number.isFinite(numericDays) || numericDays < 1) {
		throw new Error(`Invalid --days value "${String(days)}".`);
	}

	const endDate = new Date();
	endDate.setUTCDate(endDate.getUTCDate() - 1);
	const startDate = new Date(endDate);
	startDate.setUTCDate(startDate.getUTCDate() - numericDays + 1);

	const format = (value) => value.toISOString().slice(0, 10);
	return {
		startDate: format(startDate),
		endDate: format(endDate),
	};
}

function toTable(rows) {
	return rows.map((row) => ({
		keys: row.keys ?? [],
		clicks: row.clicks ?? 0,
		impressions: row.impressions ?? 0,
		ctr: row.ctr ?? 0,
		position: row.position ?? 0,
	}));
}

async function listSites() {
	const client = await createSearchConsoleClient();
	const response = await client.sites.list();
	const entries = response.data.siteEntry ?? [];
	if (entries.length === 0) {
		console.log('No Search Console properties available for these credentials.');
		return;
	}

	console.table(
		entries.map((entry) => ({
			siteUrl: entry.siteUrl,
			permissionLevel: entry.permissionLevel,
		})),
	);
}

async function submitSitemap(args) {
	const siteUrl = normalizeSiteUrl(args.site || DEFAULT_SITE_URL);
	const sitemapUrl = args.sitemap || `${siteUrl}sitemap.xml`;
	const client = await createSearchConsoleClient({ writeAccess: true });

	await client.sitemaps.submit({
		siteUrl,
		feedpath: sitemapUrl,
	});

	console.log(`Submitted sitemap: ${sitemapUrl}`);
}

async function listSitemaps(args) {
	const siteUrl = normalizeSiteUrl(args.site || DEFAULT_SITE_URL);
	const client = await createSearchConsoleClient();
	const response = await client.sitemaps.list({ siteUrl });
	const entries = response.data.sitemap ?? [];

	if (entries.length === 0) {
		console.log(`No submitted sitemaps found for ${siteUrl}.`);
		return;
	}

	console.table(
		entries.map((entry) => ({
			path: entry.path,
			type: entry.type,
			isPending: entry.isPending ?? false,
			isSitemapsIndex: entry.isSitemapsIndex ?? false,
			lastSubmitted: entry.lastSubmitted,
			lastDownloaded: entry.lastDownloaded,
			warnings: entry.warnings ?? 0,
			errors: entry.errors ?? 0,
			contents: (entry.contents ?? [])
				// Google deprecated contents[].indexed; it is not an indexation count.
				.map((content) => `${content.type}: submitted=${content.submitted ?? 'N/D'}`)
				.join('; '),
		})),
	);
	console.log('Indexed URLs: unavailable in the Sitemaps API (deprecated field). Use URL Inspection for individual URLs.');
}

async function runSearchAnalytics(args, dimensions) {
	const siteUrl = normalizeSiteUrl(args.site || DEFAULT_SITE_URL);
	const limit = parsePositiveInteger(args.limit, 'limit', 25);
	if (limit > 25000) throw new Error('--limit must not exceed 25000.');
	const { startDate, endDate } = getDateRange(args.days || 28, args['start-date'], args['end-date']);
	const filters = [];
	if (args.country) {
		if (!/^[a-z]{3}$/i.test(String(args.country))) throw new Error('--country requires a three-letter country code, e.g. arg.');
		filters.push({ dimension: 'country', operator: 'equals', expression: String(args.country).toLowerCase() });
	}
	if (args.page) {
		const pageUrl = new URL(String(args.page));
		if (pageUrl.origin !== new URL(siteUrl).origin) throw new Error('--page must belong to the selected site.');
		filters.push({ dimension: 'page', operator: 'equals', expression: pageUrl.toString() });
	}
	const queryDimensions = args['with-queries'] && dimensions.includes('page') ? [...dimensions, 'query'] : dimensions;
	const client = await createSearchConsoleClient();

	const response = await client.searchanalytics.query({
		siteUrl,
		requestBody: {
			startDate,
			endDate,
			dimensions: queryDimensions,
			rowLimit: limit,
			dataState: 'final',
			type: 'web',
			...(filters.length ? { dimensionFilterGroups: [{ filters }] } : {}),
		},
	});

	if (args.json) {
		console.log(JSON.stringify({ siteUrl, startDate, endDate, dimensions: queryDimensions, filters, dataState: 'final', ...response.data }, null, 2));
		return;
	}
	console.log(`${queryDimensions.join(' + ')} from ${startDate} to ${endDate}`);
	console.table(toTable(response.data.rows ?? []));
}

async function inspectUrl(args) {
	const siteUrl = normalizeSiteUrl(args.site || DEFAULT_SITE_URL);
	const inspectionUrl = args.url;
	if (!inspectionUrl) {
		throw new Error('Missing --url for inspect command.');
	}

	const client = await createSearchConsoleClient();
	const response = await client.urlInspection.index.inspect({
		requestBody: {
			inspectionUrl,
			siteUrl,
			languageCode: args.language || 'es-AR',
		},
	});

	console.log(JSON.stringify(response.data, null, 2));
}

function getSitemapUrls(xml, siteUrl) {
	const siteOrigin = new URL(siteUrl).origin;
	const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), ([, value]) => value.trim());

	return Array.from(new Set(urls)).filter((value) => {
		try {
			const url = new URL(value);
			return url.origin === siteOrigin && !url.search && !url.hash;
		} catch {
			return false;
		}
	});
}

function parsePositiveInteger(value, label, fallback) {
	if (value === undefined) {
		return fallback;
	}

	const parsed = Number(value);
	if (!Number.isInteger(parsed) || parsed < 1) {
		throw new Error(`Invalid --${label} value "${String(value)}".`);
	}

	return parsed;
}

function incrementCount(counts, value) {
	const key = String(value || 'UNSPECIFIED');
	counts[key] = (counts[key] ?? 0) + 1;
}

async function inspectSitemap(args) {
	const siteUrl = normalizeSiteUrl(args.site || DEFAULT_SITE_URL);
	const sitemapUrl = args.sitemap || `${siteUrl}sitemap.xml`;
	const limit = parsePositiveInteger(args.limit, 'limit', Number.POSITIVE_INFINITY);
	const concurrency = Math.min(parsePositiveInteger(args.concurrency, 'concurrency', 4), 16);
	const sitemapResponse = await fetch(sitemapUrl, {
		signal: AbortSignal.timeout(30_000),
		headers: {
			Accept: 'application/xml,text/xml;q=0.9,*/*;q=0.1',
			'User-Agent': 'CinePosta-GSC-Audit/1.0',
		},
	});

	if (!sitemapResponse.ok) {
		throw new Error(`Could not download ${sitemapUrl}: HTTP ${sitemapResponse.status}.`);
	}

	const sitemapXml = await sitemapResponse.text();
	const sitemapUrls = getSitemapUrls(sitemapXml, siteUrl);
	let requested;
	let missingFromSitemap;
	if (args['urls-file'] !== undefined) {
		if (typeof args['urls-file'] !== 'string' || args['path-prefix'] !== undefined) {
			throw new Error('Provide --urls-file <file> without --path-prefix.');
		}
		const lines = await fs.readFile(args['urls-file'], 'utf8');
		requested = [...new Set(lines.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];
		if (!requested.length || requested.some((url) => !url.startsWith(siteUrl) || /[?#\s]/.test(url))) {
			throw new Error('Expected absolute URLs from the selected site without parameters or fragments.');
		}
		const available = new Set(sitemapUrls);
		missingFromSitemap = requested.filter((url) => !available.has(url));
		requested = requested.filter((url) => available.has(url));
	}
	const urls = (requested ?? sitemapUrls)
		.filter((value) => {
			if (!args['path-prefix']) {
				return true;
			}

			return new URL(value).pathname.startsWith(String(args['path-prefix']));
		})
		.slice(0, limit);
	if (urls.length === 0 && !missingFromSitemap?.length) {
		throw new Error(`No canonical ${new URL(siteUrl).origin} URLs found in ${sitemapUrl}.`);
	}

	const client = await createSearchConsoleClient();
	const results = new Array(urls.length);
	let nextIndex = 0;
	let completed = 0;

	async function worker() {
		while (nextIndex < urls.length) {
			const index = nextIndex;
			nextIndex += 1;
			const inspectionUrl = urls[index];

			try {
				const response = await client.urlInspection.index.inspect({
					requestBody: {
						inspectionUrl,
						siteUrl,
						languageCode: args.language || 'es-AR',
					},
				}, { timeout: 30_000 });
				results[index] = {
					url: inspectionUrl,
					...(response.data.inspectionResult?.indexStatusResult ?? {}),
				};
			} catch (error) {
				results[index] = {
					url: inspectionUrl,
					apiError: error instanceof Error ? error.message : String(error),
				};
			}

			completed += 1;
			if (completed % 100 === 0 || completed === urls.length) {
				console.error(`Inspected ${completed}/${urls.length} URLs...`);
			}
		}
	}

	await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, () => worker()));

	const verdicts = {};
	const coverageStates = {};
	const fetchStates = {};
	const indexingStates = {};
	const issues = [];

	for (const result of results) {
		incrementCount(verdicts, result.verdict);
		incrementCount(coverageStates, result.coverageState);
		incrementCount(fetchStates, result.pageFetchState);
		incrementCount(indexingStates, result.indexingState);

		const userCanonical = result.userCanonical || result.url;
		const canonicalMismatch =
			Boolean(result.googleCanonical) && result.googleCanonical !== userCanonical;
		const isHealthy =
			result.verdict === 'PASS' &&
			result.pageFetchState === 'SUCCESSFUL' &&
			result.indexingState === 'INDEXING_ALLOWED' &&
			!canonicalMismatch &&
			!result.apiError;

		if (!isHealthy) {
			issues.push({
				url: result.url,
				verdict: result.verdict,
				coverageState: result.coverageState,
				pageFetchState: result.pageFetchState,
				indexingState: result.indexingState,
				lastCrawlTime: result.lastCrawlTime,
				userCanonical: result.userCanonical,
				googleCanonical: result.googleCanonical,
				referringUrls: result.referringUrls,
				apiError: result.apiError,
			});
		}
	}

	const outputIssues = args.compact
		? issues.map((issue) => ({
				url: issue.url,
				coverageState: issue.coverageState,
				lastCrawlTime: issue.lastCrawlTime,
				...(issue.apiError ? { apiError: issue.apiError } : {}),
			}))
		: issues;

	console.log(
		JSON.stringify(
			{
				generatedAt: new Date().toISOString(),
				siteUrl,
				sitemapUrl,
				...(missingFromSitemap ? { missingFromSitemap } : {}),
				inspected: results.length,
				summary: {
					verdicts,
					coverageStates,
					fetchStates,
					indexingStates,
					issues: issues.length,
				},
				issues: outputIssues,
				...(!args.compact ? { results } : {}),
			},
			null,
			2,
		),
	);
}

async function main() {
	const args = parseArgs(process.argv.slice(2));
	const command = args._[0];

	switch (command) {
		case 'sites':
			await listSites();
			break;
		case 'sitemaps':
			await listSitemaps(args);
			break;
		case 'submit-sitemap':
			await submitSitemap(args);
			break;
		case 'queries':
			await runSearchAnalytics(args, ['query']);
			break;
		case 'pages':
			await runSearchAnalytics(args, ['page']);
			break;
		case 'inspect':
			await inspectUrl(args);
			break;
		case 'inspect-sitemap':
			await inspectSitemap(args);
			break;
		case 'help':
		case undefined:
			printUsage();
			break;
		default:
			throw new Error(`Unknown command "${command}".`);
	}
}

main().catch((error) => {
	console.error(error.message);
	process.exitCode = 1;
});
