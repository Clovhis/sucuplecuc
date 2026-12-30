import { expect, test } from '@playwright/test';

test('movie pages retire votes without disturbing games or consent', async ({ page }) => {
	const votes: string[] = [];
	page.on('request', request => {
		if (request.url().includes('movie_rating')) votes.push(request.url());
	});
	await page.addInitScript(() => {
		localStorage.setItem('la-posta-cine-visitor-token', 'old-vote');
		localStorage.setItem('cineposta-trivia-auth-v1', 'game');
		localStorage.setItem('cineposta.analytics-consent.v1', 'denied');
	});
	await page.goto('/peliculas/ant-man-2015/');
	await expect(page.locator('[data-rating-widget], .rating-stars')).toHaveCount(0);
	await expect(page.getByText('Qué dice la gente', { exact: true })).toHaveCount(0);
	await expect(page.locator('.movie-detail__reader .movie-share')).toBeVisible();
	expect(await page.evaluate(() => [
		localStorage.getItem('la-posta-cine-visitor-token'),
		localStorage.getItem('cineposta-trivia-auth-v1'),
		localStorage.getItem('cineposta.analytics-consent.v1'),
	])).toEqual([null, 'game', 'denied']);
	expect(votes).toEqual([]);
});

test('production CSP allows intended scripts and frames without inline execution', async ({ page }) => {
	for (const path of ['/', '/peliculas/ant-man-2015/', '/juegos/simulador-carrera-actor/']) {
		await page.goto(path);
		const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
		expect(policy).toContain("script-src 'self' https://www.googletagmanager.com;");
		expect(policy).toContain('frame-src https://www.youtube.com;');
		expect(policy).not.toMatch(/unsafe-eval|connect-src [^;]* https:;/);
		await expect(page.locator('script:not([src]):not([type="application/json"]):not([type="application/ld+json"])')).toHaveCount(0);
	}
});
