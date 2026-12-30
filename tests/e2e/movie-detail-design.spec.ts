import { expect, test } from '@playwright/test';
import { captureUnhandledErrors } from './runtime-errors';
import antMan from '../../src/data/movies/ant-man-2015.json' with { type: 'json' };

test('movie edition has a readable layout at phone, tablet and desktop widths', async ({ page }) => {
	for (const width of [320, 390, 768, 1024, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/peliculas/digger-2026/', { waitUntil: 'load' });
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Digger');
		await expect(page.getByRole('navigation', { name: 'Secciones de la ficha' })).toBeVisible();
		const layout = await page.evaluate(() => {
			const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
			const reading = rect('.movie-detail__hero-stack');
			const side = rect('.movie-detail__side-stack');
			const poster = rect('.movie-detail__poster');
			const title = rect('.movie-detail__title');
			return {
				overflow: document.documentElement.scrollWidth > innerWidth + 1,
				sideBelow: side.top >= reading.bottom - 1,
				sideBeside: side.left >= reading.right,
				posterBeforeTitle: poster.right <= title.left,
				controls: Array.from(
					document.querySelectorAll(
						'.movie-detail__jump-links a, .movie-share__button:not([hidden])',
					),
				).map((element) => element.getBoundingClientRect().height),
				secondaryText: Array.from(document.querySelectorAll('.movie-detail__eyebrow, .movie-detail__editorial-byline, .movie-detail__person-meta, .movie-detail__person-origin, .movie-detail__person-flag'))
					.map(element => Number.parseFloat(getComputedStyle(element).fontSize)),
				portraitTargets: Array.from(document.querySelectorAll('.movie-detail__person-avatar--link'))
					.map(element => element.getBoundingClientRect().width),
			};
		});
		expect(layout.overflow, `${width}px overflow`).toBe(false);
		expect(layout.posterBeforeTitle).toBe(true);
		expect(width <= 760 ? layout.sideBelow : layout.sideBeside).toBe(true);
		expect(Math.min(...layout.controls)).toBeGreaterThanOrEqual(44);
		expect(Math.min(...layout.secondaryText)).toBeGreaterThanOrEqual(12);
		expect(Math.min(...layout.portraitTargets)).toBeGreaterThanOrEqual(48);
	}
});

test('reading links, canonical sharing and person navigation work after the redesign', async ({ page }) => {
	const errors = await captureUnhandledErrors(page);
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: {
				writeText: async (value: string) => {
					(window as Window & { copiedUrl?: string }).copiedUrl = value;
				},
			},
			configurable: true,
		});
	});
	await page.goto('/peliculas/digger-2026/', { waitUntil: 'load' });
	const navigation = page.getByRole('navigation', { name: 'Secciones de la ficha' });
	await navigation.getByRole('link', { name: /Leer reseña/ }).click();
	await expect(page).toHaveURL(/#resena$/);
	await expect
		.poll(() => page.locator('#resena').evaluate((element) => element.getBoundingClientRect().top))
		.toBeGreaterThanOrEqual(0);
	await page.getByRole('button', { name: 'Copiar URL' }).click();
	await expect(page.locator('[data-share-status]')).toHaveText('Link copiado.');
	expect(await page.evaluate(() => (window as Window & { copiedUrl?: string }).copiedUrl)).toBe(
		'https://www.cineposta.com.ar/peliculas/digger-2026/',
	);
	await expect(page.getByRole('link', { name: 'Compartir Digger por WhatsApp' })).toHaveAttribute(
		'href',
		/wa\.me\/\?text=/,
	);
	await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
		'href',
		'https://www.cineposta.com.ar/peliculas/digger-2026/',
	);
	await page.locator('.movie-detail__person-name-link').filter({ hasText: 'Tom Cruise' }).click();
	await expect(page).toHaveURL(/\/personas\/tom-cruise\//);
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Tom Cruise');
	expect(errors).toEqual([]);
});

test('long titles, post-credit information and reduced motion retain their content', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 760 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/peliculas/everything-you-always-wanted-to-know-about-sex-but-were-afraid-to-ask-1972/', { waitUntil: 'load' });
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Todo lo que usted siempre quiso saber');
	expect(await page.getByRole('heading', { level: 1 }).evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
	await page.goto('/peliculas/ant-man-2015/', { waitUntil: 'load' });
	await expect(page.getByRole('region', { name: 'Escenas post-créditos', exact: true })).toBeVisible();
	await expect(page.locator('.movie-detail__meta .badge')).toContainText(`${antMan.cinepostaScore} ·`);
	await page.locator('[data-trailer-player]').scrollIntoViewIfNeeded();
	await expect(page.locator('[data-trailer-player] iframe')).toHaveCount(0);
});
