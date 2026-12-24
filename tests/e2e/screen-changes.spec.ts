import { expect, test } from '@playwright/test';

test('screen changes link to films and support keyboard and button navigation', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	const section = page.locator('#cambio-de-pantalla');
	test.skip(!(await section.count()), 'No qualifying changes in the recent catalog history');
	await expect(page.locator('#streaming-release-carousel + #cambio-de-pantalla ~ #weekly-recommendations')).toHaveCount(1);
	const links = section.getByRole('link');
	expect(await links.count()).toBeLessThanOrEqual(12);
	await expect(links.first()).toHaveAttribute('href', /\/peliculas\/.+\//);
	await expect(links.first()).toHaveAccessibleName(/Registro del .+Ver ficha/);
	await page.setViewportSize({ width: 320, height: 840 });
	await section.scrollIntoViewIfNeeded();
	await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
	if (await links.count() < 2) {
		await expect(section.getByRole('button')).toHaveCount(0);
		return;
	}
	const back = section.getByRole('button', { name: 'Ver cambios anteriores' });
	const next = section.getByRole('button', { name: 'Ver más cambios' });
	await expect(back).toBeDisabled();
	await next.click();
	await expect(back).toBeEnabled();
	await back.click();
	await expect(back).toBeDisabled();
	await links.last().focus();
	await expect(links.last()).toBeInViewport();
	await expect(next).toBeDisabled();
});
