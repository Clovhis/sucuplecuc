import { test, expect, type Page } from '@playwright/test';
const screenshotOptions = { scale: 'css', animations: 'disabled' } as const;
import { readdirSync, readFileSync } from 'node:fs';
import residentEvil from '../../src/data/editorials/resident-evil-noche-cero-la-veria-99-veces.json' with { type: 'json' };
import miasma from '../../src/data/editorials/campamento-miasma-si-venis-por-jason-preparate-para-el-delirio.json' with { type: 'json' };
import colony from '../../src/data/editorials/colony-zona-cero-me-gusto-pero-no-me-volo-la-peluca.json' with { type: 'json' };
import cancelados from '../../src/data/editorials/cancelados-por-hollywood-estrellas-cima-exilio.json' with { type: 'json' };
import insaciable from '../../src/data/editorials/insaciable-body-horror-en-modo-facil.json' with { type: 'json' };
import offni from '../../src/data/editorials/offni-cine-fest-2026-cine-fantastico-gratis-en-caba.json' with { type: 'json' };
import estrella from '../../src/data/editorials/la-estrella-que-perdi-premios-antares-2026-mirta-busnelli.json' with { type: 'json' };
import calm from '../../src/data/editorials/calm-horacio-quiroga-animacion-sitges-2026.json' with { type: 'json' };
import skydance from '../../src/data/editorials/skydance-cierra-la-compra-de-warner-octubre-2026.json' with { type: 'json' };
import benImana from '../../src/data/editorials/ben-imana-primera-pelicula-ruandesa-en-los-oscar-2026.json' with { type: 'json' };
import londonFestival from '../../src/data/editorials/glaxo-the-match-bfi-london-film-festival-2026.json' with { type: 'json' };
import animales from '../../src/data/editorials/animales-ben-affleck-me-rio-por-los-motivos-equivocados.json' with { type: 'json' };
import naHongJin from '../../src/data/editorials/na-hong-jin-sitges-2026-premio-hope.json' with { type: 'json' };
import mistyGreen from '../../src/data/editorials/misty-green-chris-rock-rosalind-eleazar-octubre-2026.json' with { type: 'json' };
import theDevils from '../../src/data/editorials/the-devils-ken-russell-restauracion-octubre-2026.json' with { type: 'json' };
import libertadDoble from '../../src/data/editorials/la-libertad-doble-lisandro-alonso-tokio-2026.json' with { type: 'json' };
import lasNoches from '../../src/data/editorials/las-noches-ana-bovino-dok-leipzig-2026.json' with { type: 'json' };
import estrenosOctubre from '../../src/data/editorials/estrenos-cines-15-octubre-2026.json' with { type: 'json' };
import estrenosOctubre22 from '../../src/data/editorials/estrenos-cines-22-octubre-2026.json' with { type: 'json' };
import estrenosOctubre29 from '../../src/data/editorials/estrenos-cines-29-octubre-2026.json' with { type: 'json' };
import loDejamosAca from '../../src/data/editorials/lo-dejamos-aca-darin-peretti-entre-la-risa-y-el-bajon.json' with { type: 'json' };
import halloween from '../../src/data/editorials/halloween-2026-sali-a-pasarla-mal.json' with { type: 'json' };
import hokum from '../../src/data/editorials/hokum-la-maldicion-de-la-bruja-ganas-de-hacer-el-check-out.json' with { type: 'json' };
import eldenRing from '../../src/data/editorials/elden-ring-pelicula-a24-amazon-apuesta-2028.json' with { type: 'json' };
import streamingOctober27 from '../../src/data/editorials/estrenos-streaming-26-octubre-1-noviembre-2026.json' with { type: 'json' };
import bitbang from '../../src/data/editorials/bitbang-2026-la-animacion-toma-buenos-aires.json' with { type: 'json' };

const editorialDirectory = new URL('../../src/data/editorials/', import.meta.url);
const publications = readdirSync(editorialDirectory).filter(file => file.endsWith('.json')).map(file =>
  JSON.parse(readFileSync(new URL(file, editorialDirectory), 'utf8')) as { slug: string; date: string; title: string; featured: boolean },
).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
const homePublications = [...publications]
  .sort((a, b) => Number(b.featured) - Number(a.featured) || b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
  .slice(0, 6);
const homePublicationSlugs = new Set(homePublications.map(entry => entry.slug));

test('the Doomsday note embeds the official Marvel trailer at 320 px', async ({ page }, testInfo) => {
  const embed = 'https://www.youtube.com/embed/Wb8Tq_HD4E8';
  await page.route(embed, route => route.fulfill({ body: '<html><body>Marvel trailer</body></html>', contentType: 'text/html' }));
  await page.goto('/editorial/avengers-doomsday-trailer-final/');
  const player = page.locator('article iframe');
  await expect(player).toHaveAttribute('title', 'Tráiler final de Avengers: Doomsday · Marvel Entertainment');
  await expect(player).toHaveAttribute('src', embed);
  await expect(player.contentFrame().getByText('Marvel trailer')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver el tráiler final en el canal oficial de Marvel' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=Wb8Tq_HD4E8');
  await player.screenshot({ ...screenshotOptions, path: testInfo.outputPath('avengers-player.png') });
  await page.setViewportSize({ width: 320, height: 760 });
  const box = await player.boundingBox();
  expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  expect(box!.width / box!.height).toBeCloseTo(16 / 9, 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('article').screenshot({ ...screenshotOptions, path: testInfo.outputPath('avengers-320.png') });
});

async function openEditorialIndex(page: Page): Promise<void> {
  const link = page.getByRole('region', { name: 'Desde CinePosta' }).getByRole('link', { name: 'Todas las publicaciones' });
  await link.scrollIntoViewIfNeeded();
  // WebKit can hit-test the previous painted position immediately after a large
  // programmatic scroll. Let that scroll paint before pressing the actual link.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await link.click();
  await expect(page).toHaveURL(/\/editorial\/$/);
}

for (const entry of [offni, estrella, calm, skydance, benImana, londonFestival, naHongJin, mistyGreen, theDevils, libertadDoble, lasNoches, estrenosOctubre, estrenosOctubre22, estrenosOctubre29, halloween, eldenRing, streamingOctober27, bitbang]) {
  test(`${entry.slug}: news sources, SEO and responsive images remain available from home and archive`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const path = `/editorial/${entry.slug}/`;
    const minutes = Math.ceil(entry.content.flatMap(block => block.type === 'paragraph' && block.text ? block.text.split(/\s+/u) : []).length / 220);
    await page.goto('/');
    const card = page.getByRole('region', { name: 'Desde CinePosta' }).locator('.editorial-card').filter({ hasText: entry.title });
    if (homePublicationSlugs.has(entry.slug)) {
      await expect(card).toBeVisible();
      await card.getByRole('link').click();
    } else {
      await expect(card).toHaveCount(0);
      await openEditorialIndex(page);
      await page.locator('.editorial-card').filter({ hasText: entry.title }).getByRole('link').click();
    }
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(entry.title);
    await expect(page.locator('time')).toHaveAttribute('datetime', entry.date);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://www.cineposta.com.ar${path}`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', entry.excerpt);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', `https://www.cineposta.com.ar/${entry.cover.src}`);
    const schema = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(schema).toMatchObject({ '@type': 'Article', headline: entry.title, datePublished: entry.date, articleSection: 'nota', timeRequired: `PT${minutes}M` });
    const sources = page.getByRole('complementary', { name: 'Fuentes consultadas' });
    await expect(sources.getByRole('link')).toHaveCount(entry.sources.length);
    for (const source of entry.sources) {
      await expect(sources.getByRole('link', { name: source.label })).toHaveAttribute('href', source.url);
    }
    for (const figure of await page.locator('.editorial-body figure').all()) {
      await figure.scrollIntoViewIfNeeded();
      const image = figure.locator('img');
      await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)).toBe(true);
      await expect(image).toHaveAttribute('srcset', /640w/);
      await expect(figure.getByRole('link', { name: 'Fuente de la imagen' })).toHaveAttribute('href', /^https:\/\//);
      expect(await image.evaluate((node: HTMLImageElement) => Math.abs(node.width / node.height - node.naturalWidth / node.naturalHeight))).toBeLessThan(.03);
    }
    if ('movieSlug' in entry && typeof entry.movieSlug === 'string') {
      const moviePath = `/peliculas/${entry.movieSlug}/`;
      await page.getByRole('link', { name: /^Ver ficha de / }).click();
      await expect(page).toHaveURL(moviePath);
      await page.getByRole('complementary', { name: 'Editorial CinePosta', exact: true })
        .filter({ has: page.getByRole('heading', { name: entry.title, exact: true }) })
        .getByRole('link', { name: 'Leer editorial' }).click();
      await expect(page).toHaveURL(path);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ ...screenshotOptions, path: testInfo.outputPath('news-viewport.png') });
    await page.screenshot({ ...screenshotOptions, path: testInfo.outputPath('news-full.png'), fullPage: true });
    await page.setViewportSize({ width: 320, height: 760 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ ...screenshotOptions, path: testInfo.outputPath('news-320-viewport.png') });
    await page.screenshot({ ...screenshotOptions, path: testInfo.outputPath('news-320-full.png'), fullPage: true });
    await page.getByRole('link', { name: 'Volver a Editorial CinePosta' }).click();
    await expect(page).toHaveURL('/editorial/');
    const archived = page.locator('.editorial-card').filter({ hasText: entry.title });
    await expect(archived.getByText(`${minutes} min de lectura`)).toBeVisible();
    await archived.getByRole('link').click();
    await expect(page).toHaveURL(path);
    expect(errors).toEqual([]);
  });
}

test('story cards navigate by keyboard, fit narrow screens and link to the complete archive in date order', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const home = page.getByRole('region', { name: 'Desde CinePosta' });
  const cards = home.locator('.editorial-card');
  await expect(cards).toHaveCount(Math.min(6, publications.length));
  expect(await cards.locator(':scope > a').evaluateAll(nodes => nodes.map(node => (node as HTMLAnchorElement).getAttribute('href'))))
    .toEqual(homePublications.map(entry => `/editorial/${entry.slug}/`));
  const archiveLink = home.getByRole('link', { name: 'Todas las publicaciones' });
  await expect(archiveLink).toHaveAttribute('href', '/editorial/');
  for (const card of await cards.all()) {
    await card.scrollIntoViewIfNeeded();
    const image = card.locator('.editorial-card__cover');
    await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)).toBe(true);
    await expect(card.getByText('Leer nota')).toBeVisible();
  }
  await home.screenshot({ ...screenshotOptions, path: testInfo.outputPath('stories-home.png') });
  const firstLink = cards.first().getByRole('link');
  const firstHref = await firstLink.getAttribute('href');
  await firstLink.focus();
  await expect(firstLink).toBeFocused();
  expect(await firstLink.evaluate(node => getComputedStyle(node).outlineStyle)).toBe('solid');
  await firstLink.press('Enter');
  await expect(page).toHaveURL(firstHref!);

  await page.goto('/');
  await page.setViewportSize({ width: 320, height: 760 });
  await home.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const card of await cards.all()) {
    const box = await card.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  }
  await home.screenshot({ ...screenshotOptions, path: testInfo.outputPath('stories-home-320.png') });
  await openEditorialIndex(page);
  await expect(page.locator('.editorial-card')).toHaveCount(publications.length);
  expect(await page.locator('.editorial-card time').evaluateAll(nodes => nodes.map(node => node.getAttribute('datetime'))))
    .toEqual(publications.map(entry => entry.date));
  expect(await page.locator('.editorial-card > a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href'))))
    .toEqual(publications.map(entry => `/editorial/${entry.slug}/`));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  // Firefox and WebKit cap screenshots at 32,767 pixels per dimension.
  const archive = await page.locator('.editorial-index').evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + scrollX, y: rect.top + scrollY, width: rect.width, height: rect.height };
  });
  const sliceHeight = 8000;
  for (let offset = 0; offset < archive.height; offset += sliceHeight) {
    await page.screenshot({
      ...screenshotOptions,
      fullPage: true,
      clip: { ...archive, y: archive.y + offset, height: Math.min(sliceHeight, archive.height - offset) },
      path: testInfo.outputPath(`stories-archive-320-${offset}.png`),
    });
  }
  expect(errors).toEqual([]);
});

for (const { entry, movieTitle, sourcePattern } of [
  { entry: residentEvil, movieTitle: 'Resident Evil: Noche Cero', sourcePattern: /^https:\/\/residentevil\.movie\// },
  { entry: miasma, movieTitle: 'Adolescencia, sexo y muerte en Campamento Miasma', sourcePattern: /^https:\/\/(trailers\.mubicdn\.net|www\.steinbrennermueller\.de)\// },
  { entry: colony, movieTitle: 'Colony: Zona Cero', sourcePattern: /^https:\/\/wellgousa\.com\// },
  { entry: insaciable, movieTitle: 'Insaciable', sourcePattern: /^https:\/\/www\.independentfilmco\.com\/films\/saccharine$/ },
  { entry: animales, movieTitle: 'Animales (Ben Affleck)', sourcePattern: /^https:\/\/www\.netflix\.com\/tudum\// },
  { entry: loDejamosAca, movieTitle: 'Lo dejamos acá', sourcePattern: /^https:\/\/assetshare\.netflixstudios\.com\// },
  { entry: hokum, movieTitle: 'Hokum: La maldición de la bruja', sourcePattern: /^https:\/\/www\.neonrated\.com\/film\/hokum$/ },
]) {
  const path = `/editorial/${entry.slug}/`;

  test(`${entry.slug}: editorial connects home, index and movie without replacing its review`, async ({ page }) => {
    await page.goto('/');
    const home = page.getByRole('region', { name: 'Desde CinePosta' });
    await expect(home.locator('.editorial-card')).toHaveCount(Math.min(6, publications.length));
    const homeCard = home.locator('.editorial-card').filter({ hasText: entry.title });
    if (homePublicationSlugs.has(entry.slug)) await expect(homeCard).toBeVisible();
    else await expect(homeCard).toHaveCount(0);
    await openEditorialIndex(page);
    const indexedEntry = page.locator('.editorial-card').filter({ hasText: entry.title });
    await expect(indexedEntry.getByText('5 min de lectura')).toBeVisible();
    await page.getByRole('heading', { name: entry.title }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(entry.title);
    await expect(page.locator('time')).toHaveAttribute('datetime', entry.date);
    await page.getByRole('link', { name: `Ver ficha de ${movieTitle}` }).click();
    await expect(page).toHaveURL(`/peliculas/${entry.movieSlug}/`);
    await expect(page.getByRole('region', { name: 'Reseña honesta' })).toBeVisible();
    const linked = page.getByRole('complementary', { name: 'Editorial CinePosta' });
    await expect(linked.getByRole('heading')).toHaveText(entry.title);
    await linked.getByRole('link', { name: 'Leer editorial' }).click();
    await expect(page).toHaveURL(path);
  });

  test(`${entry.slug}: editorial images decode, remain interleaved and fit a narrow screen`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(path);
    const figures = page.locator('.editorial-body figure');
    const expectedBodyImageCount = entry.content.filter(block => block.type === 'image').length;
    await expect(figures).toHaveCount(expectedBodyImageCount);
    for (const figure of await figures.all()) {
      await figure.scrollIntoViewIfNeeded();
      const image = figure.locator('img');
      // naturalWidth is density-corrected for srcset, especially on mobile DPRs.
      await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)).toBe(true);
      await expect(image).toHaveAttribute('loading', 'lazy');
      await expect(image).toHaveAttribute('srcset', /640w/);
      expect(await image.evaluate((node: HTMLImageElement) => Math.abs(node.width / node.height - node.naturalWidth / node.naturalHeight))).toBeLessThan(.03);
      expect(await figure.evaluate(node => node.previousElementSibling?.tagName)).toBe('P');
      expect(await figure.evaluate(node => node.nextElementSibling?.tagName)).toBe('P');
      await expect(figure.getByRole('link', { name: 'Fuente de la imagen' })).toHaveAttribute('href', sourcePattern);
    }
    await page.screenshot({ ...screenshotOptions, path: testInfo.outputPath('editorial-full.png'), fullPage: true });
    await page.setViewportSize({ width: 320, height: 760 });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ ...screenshotOptions, path: testInfo.outputPath('editorial-320.png'), fullPage: true });
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://www.cineposta.com.ar${path}`);
    const schema = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(JSON.parse(schema!).timeRequired).toBe('PT5M');
    expect(errors).toEqual([]);
  });
}

const canceladosPath = `/editorial/${cancelados.slug}/`;
const actorCases = [
  'Kevin Spacey', 'Johnny Depp', 'Amber Heard', 'Ezra Miller', 'Jonathan Majors', 'Armie Hammer',
  'Mel Gibson', 'Gina Carano', 'James Franco', 'Shia LaBeouf', 'Danny Masterson', 'Will Smith',
];
const expectedMinutes = Math.max(1, Math.ceil(
  cancelados.content.flatMap(block => block.type === 'paragraph' && typeof block.text === 'string' ? block.text.split(/\s+/u) : []).length / 220,
));
const expectedBios = ['kevin-spacey', 'johnny-depp', 'mel-gibson', 'james-franco', 'will-smith'];

test(`${cancelados.slug}: note, internal biographies, SEO and images render on desktop and mobile`, async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto('/');
  const home = page.getByRole('region', { name: 'Desde CinePosta' });
  const homeCard = home.locator('.editorial-card').filter({ hasText: cancelados.title });
  if (homePublicationSlugs.has(cancelados.slug)) await expect(homeCard).toBeVisible();
  else await expect(homeCard).toHaveCount(0);
  await openEditorialIndex(page);
  const indexCard = page.locator('.editorial-card').filter({ hasText: cancelados.title });
  await expect(indexCard.getByText(`${expectedMinutes} min de lectura`)).toBeVisible();
  await indexCard.getByRole('heading', { name: cancelados.title }).click();
  await expect(page).toHaveURL(canceladosPath);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(cancelados.title);
  await expect(page.locator('time')).toHaveAttribute('datetime', cancelados.date);
  await expect(page.locator('.editorial-body h2').first()).toHaveText(actorCases[0]);
  await expect(page.locator('.editorial-body h2').nth(11)).toHaveText(actorCases[11]);
  await expect(page.locator('.editorial-body h2')).toHaveCount(13);

  const bioLinks = page.locator('.editorial-body__bio a');
  await expect(bioLinks).toHaveCount(expectedBios.length);
  const hrefs = await bioLinks.evaluateAll(links => links.map(link => (link as HTMLAnchorElement).getAttribute('href')));
  expect(hrefs).toEqual(expectedBios.map(slug => expect.stringMatching(new RegExp(`/personas/${slug}/$`))));
  for (const href of hrefs) {
    const response = await page.request.get(new URL(href!, page.url()).toString());
    expect(response.ok()).toBe(true);
  }

  const figures = page.locator('.editorial-body figure');
  await expect(figures).toHaveCount(11);
  for (const figure of await figures.all()) {
    await figure.scrollIntoViewIfNeeded();
    const image = figure.locator('img');
    await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)).toBe(true);
    await expect(figure.getByRole('link', { name: 'Fuente de la imagen' })).toHaveAttribute('href', /^https:\/\//);
    expect(await image.evaluate((node: HTMLImageElement) => Math.abs(node.width / node.height - node.naturalWidth / node.naturalHeight))).toBeLessThan(.03);
  }
  await expect(page.locator('.editorial-body figure a', { hasText: 'Licencia de uso' })).toHaveCount(3);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://www.cineposta.com.ar${canceladosPath}`);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', new RegExp(cancelados.title));
  const schema = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(JSON.parse(schema!).timeRequired).toBe(`PT${expectedMinutes}M`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ ...screenshotOptions, path: testInfo.outputPath('cancelados-desktop-viewport.png') });
  await page.screenshot({ ...screenshotOptions, path: testInfo.outputPath('cancelados-desktop.png'), fullPage: true });

  await page.setViewportSize({ width: 320, height: 760 });
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ ...screenshotOptions, path: testInfo.outputPath('cancelados-mobile-320-viewport.png') });
  await page.screenshot({ ...screenshotOptions, path: testInfo.outputPath('cancelados-mobile-320.png'), fullPage: true });
  expect(errors).toEqual([]);
});
