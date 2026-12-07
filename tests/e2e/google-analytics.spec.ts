import { expect, test, type BrowserContext } from '@playwright/test';

const origin = 'https://www.cineposta.com.ar';
const measurementId = 'G-8DS67D8JRQ';
const tagUrl = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;

async function serveProductionBuild(context: BrowserContext, baseURL: string, siteOrigin = origin) {
	const tagRequests: string[] = [];
	await context.route('**/*', async route => {
		const url = new URL(route.request().url());
		if (url.origin === siteOrigin) {
			const response = await route.fetch({ url: new URL(url.pathname + url.search, baseURL).href });
			await route.fulfill({ response });
		} else if (url.href === tagUrl) {
			tagRequests.push(url.href);
			await route.fulfill({
				contentType: 'application/javascript',
				body: "document.cookie = '_ga=test; Path=/; Secure'; document.cookie = '_ga_8DS67D8JRQ=test; Path=/; Domain=cineposta.com.ar';",
			});
		} else {
			await route.abort();
		}
	});
	return tagRequests;
}

test('requires consent and initializes once with the public canonical URL', async ({ context, page, baseURL }) => {
	const tagRequests = await serveProductionBuild(context, baseURL!);
	await page.goto(`${origin}/?q=private%40example.test&utm_source=private#private`);

	const banner = page.getByRole('complementary', { name: 'Cookies de estadísticas' });
	await expect(banner).toBeVisible();
	expect(tagRequests).toHaveLength(0);
	expect((await context.cookies()).filter(cookie => cookie.name.startsWith('_ga'))).toHaveLength(0);

	await banner.getByRole('button', { name: 'Rechazar' }).click();
	await page.reload();
	await expect(banner).toBeHidden();
	expect(tagRequests).toHaveLength(0);

	const footer = page.locator('.site-footer');
	const about = footer.locator('details');
	if (await about.getAttribute('open') === null) await about.locator('summary').click();
	const preferences = footer.getByRole('button', { name: 'Preferencias de cookies' });
	await preferences.press('Enter');
	await expect(banner).toBeVisible();
	await banner.getByRole('button', { name: 'Aceptar estadísticas' }).click();
	await expect.poll(() => tagRequests.length).toBe(1);
	await expect.poll(async () => (await context.cookies()).filter(cookie => cookie.name.startsWith('_ga')).length).toBe(2);

	await page.evaluate(() => history.pushState({}, '', '/?q=other-private'));
	const commands = await page.evaluate(() =>
		(Reflect.get(window, 'dataLayer') as IArguments[]).map(args => Array.from(args))
	);
	const configs = commands.filter(([type]) => type === 'config');
	expect(configs).toHaveLength(1);
	expect(configs[0]).toEqual(['config', measurementId, expect.objectContaining({
		page_location: origin + '/',
		page_referrer: origin + '/',
		ignore_referrer: true,
		allow_google_signals: false,
		allow_ad_personalization_signals: false,
	})]);
	expect(JSON.stringify(commands)).not.toContain('private');
	const tag = page.locator('script[src*="googletagmanager.com/gtag/js"]');
	await expect(tag).toHaveCount(1);
	await expect(tag).toHaveJSProperty('async', true);

	await page.goto(`${origin}/juegos/cinecriptico/`);
	await expect(banner).toBeHidden();
	await expect.poll(() => tagRequests.length).toBe(2);
	if (await about.getAttribute('open') === null) await about.locator('summary').click();
	await preferences.click();
	await banner.getByRole('button', { name: 'Rechazar' }).click();
	expect((await context.cookies()).filter(cookie => cookie.name.startsWith('_ga'))).toHaveLength(0);
	await page.reload();
	await expect(banner).toBeHidden();
	expect(tagRequests).toHaveLength(2);
});

test('a production artifact stays inactive on other hosts', async ({ context, page, baseURL }) => {
	const previewOrigin = 'https://preview.example.test';
	const tagRequests = await serveProductionBuild(context, baseURL!, previewOrigin);
	await page.goto(previewOrigin);
	await expect(page.getByRole('complementary', { name: 'Cookies de estadísticas' })).toBeHidden();
	await expect(page.getByRole('button', { name: 'Preferencias de cookies' })).toBeHidden();
	expect(tagRequests).toHaveLength(0);
});
