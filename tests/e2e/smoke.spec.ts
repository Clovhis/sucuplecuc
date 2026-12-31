import { expect, test } from '@playwright/test';

test('support stays in the footer and section navigation replaces the top invitation', async ({ page }) => {
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });

  expect(response?.ok()).toBeTruthy();

  await expect(page.locator('.donation-invite')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Secciones de CinePosta' })).toBeVisible();
	const prompt = page.locator('.site-footer');
  await expect(prompt).toBeVisible();
  await expect(
		prompt.getByRole('link', { name: /Apoyá con un cafecito/i }),
	).toHaveAttribute('href', 'https://cafecito.app/cineposta');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('link', { name: /^Ver detalle de/i }).first()).toBeVisible();
});

test('favicon publishes the transparent glasses mark in browser sizes', async ({ page, request }) => {
	await page.goto('/', { waitUntil: 'domcontentloaded' });

	const iconHrefs = await page.locator('link[rel="icon"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
	const iconUrls = iconHrefs.map((href) => new URL(href!, page.url()));
	expect(iconUrls.map((url) => url.pathname)).toEqual(expect.arrayContaining(['/favicon.ico', '/favicon.svg', '/favicon-32x32.png', '/favicon-48x48.png', '/favicon-192x192.png']));
	for (const url of iconUrls) {
		expect(url.searchParams.get('v')).toBeTruthy();
		expect((await request.get(url.href)).ok()).toBeTruthy();
	}

	for (const path of ['/favicon.ico', '/favicon.svg', '/favicon.png', '/favicon-32x32.png', '/favicon-48x48.png', '/favicon-192x192.png', '/favicon-512x512.png', '/apple-touch-icon.png']) {
		const response = await request.get(path);
		expect(response.ok()).toBeTruthy();
	}

	const svg = await (await request.get('/favicon.svg')).text();
	expect(svg).not.toContain('<rect');
});

test('home page renders the catalog shell', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });

  expect(response?.ok()).toBeTruthy();
  await expect(page).toHaveTitle(/Cine|Posta/i);
  await expect(page.locator('body')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Catálogo de películas', exact: true })).toBeVisible();
	await expect(page.locator('.site-header__brand img')).toHaveAttribute('src', '/brand/cineposta-logo-full.png');
	await expect(page.locator('[data-movie-search-grid]')).toBeVisible();
	await expect(page.getByRole('heading', { name: /Construí tu carrera en el cine/i })).toBeVisible();
  // The people gallery is populated during catalog initialization. Let that
  // layout settle before scrolling across the whole page to click the footer.
  await expect(page.locator('[data-movie-search-root]')).toHaveAttribute('data-home-catalog-ready', 'true');
  const about = page.locator('.site-footer__about');
  if (!(await about.evaluate((node: HTMLDetailsElement) => node.open))) await about.locator('summary').click();
	await expect(page.getByRole('link', { name: 'Sobre', exact: true })).toBeVisible();
	const headerXLink = page.locator('.site-header__x');
	await expect(headerXLink).toBeVisible();
	await expect(headerXLink).toHaveAttribute('href', 'https://x.com/cineposta');
	await expect(headerXLink).toHaveAttribute('target', '_blank');
	await expect(headerXLink.locator('img')).toHaveAttribute('src', '/brand/x-logo.svg');
	const socialLinks = page.locator('.site-header__social');
	await expect(socialLinks).toHaveText(['', '', '']);
	await expect(socialLinks.nth(1).locator('img')).toHaveAttribute('src', '/brand/instagram-logo.svg');
	await expect.poll(() => socialLinks.locator('img').evaluateAll(images =>
		images.every(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0),
	)).toBe(true);
	for (const section of ['.site-header__actions', '.site-footer__channels']) {
		const tiktokLink = page.locator(section).getByRole('link', { name: /Seguir a Cine Posta en TikTok/i });
		await expect(tiktokLink).toBeVisible();
		await expect(tiktokLink).toHaveAttribute('href', 'https://www.tiktok.com/@cineposta.ar');
		await expect(tiktokLink).toHaveAttribute('target', '_blank');
		await expect(tiktokLink).toHaveAttribute('rel', 'noopener noreferrer');
		await expect(tiktokLink.locator('img')).toHaveAttribute('src', '/brand/tiktok-logo.svg');
	}
	await expect(page.getByRole('link', { name: /^Ver detalle de/i }).first()).toBeVisible();

  const bodyText = await page.locator('body').innerText();
  expect(bodyText.length).toBeGreaterThan(1000);
	expect(pageErrors).toEqual([]);
});

test('contact page offers bilingual GA4 reports and quotes by email without a public price', async ({ page }) => {
	await page.goto('/contacto/#cine-independiente');
	const section = page.locator('#cine-independiente');
	for (const heading of ['Para productores independientes', 'For independent producers']) {
		const card = section.getByRole('article').filter({ has: page.getByRole('heading', { name: heading }) });
		await expect(card).toContainText('Google Analytics 4');
		await expect(card).toContainText(/PDF.*Excel/);
		await expect(card.getByRole('link')).toHaveAttribute('href', /^mailto:prensa@cineposta\.com\.ar\?subject=.+/);
	}
	await expect(section).not.toContainText(/USD|\$\s*\d/);
	await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', /USD|\$\s*\d/);
	const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
	expect(schemas.join('')).toContain('Google Analytics 4');
	expect(schemas.join('')).not.toMatch(/"price(Currency)?"\s*:|USD/);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('contact page exposes separate general and press channels', async ({ page }) => {
	const response = await page.goto('/contacto/', { waitUntil: 'load' });

	expect(response?.ok()).toBeTruthy();
	await expect(page.getByRole('heading', { name: 'Consultas generales' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Prensa y colaboraciones' })).toBeVisible();
	await expect(page.locator('a[href="mailto:contacto@cineposta.com.ar?subject=Cine%20Posta%20-%20Consulta%20general"]').first()).toBeVisible();
	await expect(page.locator('a[href="mailto:prensa@cineposta.com.ar?subject=Cine%20Posta%20-%20Prensa"]').first()).toBeVisible();

	const footer = page.locator('footer.site-footer');
	await expect(footer.getByRole('heading', { name: 'Hablemos' })).toBeVisible();
	await expect(footer.locator('a[href^="mailto:contacto@cineposta.com.ar"]').first()).toBeVisible();
	await expect(footer.locator('a[href^="mailto:prensa@cineposta.com.ar"]').first()).toBeVisible();
	const xLink = footer.getByRole('link', { name: /Seguir a Cine Posta en X/i });
	await expect(xLink).toBeVisible();
	await expect(xLink).toHaveAttribute('href', 'https://x.com/cineposta');
	await expect(xLink).toHaveAttribute('target', '_blank');
	await expect(xLink).toHaveAttribute('rel', 'noopener noreferrer');
	await expect(xLink.locator('img')).toHaveAttribute('src', '/brand/x-logo.svg');
	const xLinkBox = await xLink.boundingBox();
	expect(xLinkBox?.width).toBeGreaterThanOrEqual(44);
	expect(xLinkBox?.height).toBeGreaterThanOrEqual(44);
	const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
	expect(hasHorizontalOverflow).toBeFalsy();
	const contactHtml = await page.content();
	expect(contactHtml).not.toMatch(/@hotmail\./i);
});

test('editorial identity is presented as a team', async ({ page }) => {
	const response = await page.goto('/equipo/', { waitUntil: 'load' });

	expect(response?.ok()).toBeTruthy();
	await expect(page).toHaveTitle(/El equipo de Cine Posta/i);
	await expect(page.getByRole('heading', { name: 'El equipo de Cine Posta' })).toBeVisible();
  const about = page.locator('.site-footer__about');
  if (!(await about.evaluate((node: HTMLDetailsElement) => node.open))) await about.locator('summary').click();
	await expect(page.getByRole('link', { name: 'Equipo', exact: true })).toBeVisible();
	await expect(page.locator('body')).toContainText('Una firma colectiva');
	const teamStructuredData = await page.locator('script[type="application/ld+json"]').allTextContents();
	const teamEntities = teamStructuredData.map((entry) => JSON.parse(entry) as Record<string, unknown>);
	expect(teamEntities).toEqual(
		expect.arrayContaining([
			expect.objectContaining({ '@type': 'Organization', name: 'El equipo de Cine Posta' }),
		]),
	);
	const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
	expect(hasHorizontalOverflow).toBeFalsy();

	for (const path of ['/', '/sobre-cine-posta/', '/politica-editorial/', '/contacto/', '/peliculas/akira-1988/']) {
		await page.goto(path, { waitUntil: 'load' });
		const html = await page.content();
		expect(html, `La identidad personal no debe aparecer en ${path}`).not.toMatch(
			/\/editor\//i,
		);
	}
});

test('home separates the initial cards into cinema and platform releases', async ({ page }) => {
	await page.goto('/', { waitUntil: 'load' });

	await expect(page.locator('[data-movie-search-root]')).toHaveAttribute('data-home-catalog-ready', 'true');
	const initialMovies = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((cards) =>
		cards.map((card) => ({
			title: card.getAttribute('data-movie-title'),
			platforms: (card.getAttribute('data-movie-platforms') ?? '').split(',').filter(Boolean),
		})),
	);

	expect(initialMovies).toHaveLength(12);
	expect(initialMovies.slice(0, 6).every(({ platforms }) => platforms.includes('cine'))).toBeTruthy();
	expect(
		initialMovies.slice(6).every(
			({ platforms }) =>
				platforms.length > 0 && !platforms.includes('cine') && !platforms.includes('otras plataformas'),
		),
	).toBeTruthy();
	expect(new Set(initialMovies.map(({ title }) => title)).size).toBe(initialMovies.length);
});

test('movie detail page renders a known title', async ({ page }) => {
  const response = await page.goto('/peliculas/akira-1988/', { waitUntil: 'domcontentloaded' });

  expect(response?.ok()).toBeTruthy();
  await expect(page.getByRole('heading', { name: /akira/i }).first()).toBeVisible();
  await expect(page.locator('body')).toContainText(/Akira/i);
});

test('Superbad title and local poster stay aligned', async ({ page }) => {
	const response = await page.goto('/peliculas/supersalidos-2007/', { waitUntil: 'domcontentloaded' });

	expect(response?.ok()).toBeTruthy();
	await expect(page.getByRole('heading', { name: 'Superbad', exact: true }).first()).toBeVisible();

	const poster = page.locator('.movie-detail__poster img[data-cineposta-poster]').first();
	await expect(poster).toHaveAttribute('src', '/assets/posters/2007/supersalidos-2007.webp');
	await expect.poll(() => poster.evaluate((element) => {
		const image = element as HTMLImageElement;
		return { complete: image.complete, naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight };
	})).toEqual({ complete: true, naturalWidth: 480, naturalHeight: 720 });
});

test('movie detail reaction follows the CinePosta score', async ({ page }) => {
	const cases = [
		{ path: '/peliculas/alien-1979/', label: '9 · Obra maestra' },
		{ path: '/peliculas/akira-1988/', label: '8 · Excelente' },
		{ path: '/peliculas/abyss-1989/', label: '6 · Buena' },
		{ path: '/peliculas/1941-1979/', label: '5 · Regular' },
		{ path: '/peliculas/a-minecraft-movie-2025/', label: '8 · Excelente' },
		{ path: '/peliculas/72-hours-2026/', label: '3 · Muy mala' },
	];

	for (const reaction of cases) {
		const response = await page.goto(reaction.path, { waitUntil: 'domcontentloaded' });
		expect(response?.ok()).toBeTruthy();

		const card = page.locator('.movie-reaction');
		await expect(card.getByRole('heading', { name: reaction.label })).toBeVisible();
		await expect(card.locator('img')).toHaveCount(0);
		if (reaction.label === '6 · Buena') {
			await expect(card).toHaveClass(/movie-reaction--pass/);
			await expect(page.locator('.movie-detail__meta .badge')).toHaveClass(/badge--buena/);
		}
	}
});

test('movie reading puts the review and reaction before the technical sidebar', async ({ page }) => {
	await page.goto('/peliculas/la-odisea-2026/', { waitUntil: 'domcontentloaded' });

	const readingOrder = await page.locator('.movie-detail__panel').evaluate((panel) =>
		Array.from(panel.querySelectorAll('.movie-detail__review-card, .movie-detail__people-panel, .movie-reaction')).map((element) =>
			element.className,
		),
	);

	expect(readingOrder).toEqual([
		'movie-detail__review-card',
		'movie-reaction movie-reaction--up',
		'movie-detail__people-panel',
	]);
});

test('trailers play in the canonical movie page only after interaction', async ({ page }) => {
  await page.goto('/peliculas/akira-1988/', { waitUntil: 'domcontentloaded' });

  const player = page.locator('[data-trailer-player]');
  await expect(player).toBeVisible();
  await expect(player.locator('iframe')).toHaveCount(0);
	const structuredData = await page.locator('script[type="application/ld+json"]').allTextContents();
	expect(structuredData.join('\n')).not.toContain('VideoObject');

  await player.getByRole('button', { name: /reproducir trailer de akira/i }).click();
  await expect(player.locator('iframe')).toHaveAttribute('src', /youtube\.com\/embed\//);
});

test('legacy trailer routes permanently consolidate into the canonical movie page', async ({ page }) => {
  await page.goto('/trailers/akira-1988/', { waitUntil: 'domcontentloaded' });

  await expect(page).toHaveURL('/peliculas/akira-1988/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index, follow/);
});

