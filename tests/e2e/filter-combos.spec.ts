import { readHomeSearchRecords } from './home-search-index';
import { expect, test, type Page } from '@playwright/test';

async function dismissDonationPrompt(page: Page): Promise<void> {
  const prompt = page.getByRole('dialog', { name: /Ayudanos a mantener Cine Posta online/i });
  if (await prompt.isVisible().catch(() => false)) {
    await prompt.getByRole('button', { name: /Ahora no, entrar al sitio/i }).click();
    await expect(prompt).not.toBeVisible();
  }
}

async function openAdvancedFilters(page: Page): Promise<void> {
  // Let WebKit finish reload and scroll restoration before tapping the disclosure.
  await page.waitForLoadState('load');
  const advancedFilters = page.locator('[data-home-advanced-filters]');
  if ((await advancedFilters.getAttribute('open')) === null) {
    await advancedFilters.locator('summary').click();
  }
  await expect(advancedFilters).toHaveAttribute('open', '');
}

async function gotoHome(page: Page, { openAdvanced = true }: { openAdvanced?: boolean } = {}): Promise<void> {
  const response = await page.goto('/', { waitUntil: 'domcontentloaded' });
  expect(response?.ok()).toBeTruthy();
	await expect(page.locator('[data-movie-search-root]')).toHaveAttribute('data-home-catalog-ready', 'true');
  await dismissDonationPrompt(page);
  if (openAdvanced) await openAdvancedFilters(page);
}

async function visibleMovieTitles(page: Page): Promise<string[]> {
  return page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((cards) =>
    cards
      .map((card) => card.getAttribute('data-movie-title')?.trim() ?? '')
      .filter(Boolean),
  );
}

async function allMovieTitles(page: Page): Promise<string[]> {
  const titles: string[] = [];
  const next = page.locator('[data-home-page-next]');
  const previous = page.locator('[data-home-page-previous]');
  do {
    titles.push(...await visibleMovieTitles(page));
    if (!await next.isVisible() || !await next.isEnabled()) break;
    const oldPage = await page.locator('[data-home-page-summary]').textContent();
    await next.click();
    await expect(page.locator('[data-home-page-summary]')).not.toHaveText(oldPage ?? '');
  } while (true);
  while (await previous.isVisible() && await previous.isEnabled()) {
    const oldPage = await page.locator('[data-home-page-summary]').textContent();
    await previous.click();
    await expect(page.locator('[data-home-page-summary]')).not.toHaveText(oldPage ?? '');
  }
  return titles;
}

async function newestCatalogFirst(page: Page) {
  const titles = new Intl.Collator('es');
  return (await readHomeSearchRecords(page)).sort((a, b) =>
    Number(b.year) - Number(a.year) || b.releaseTimestamp - a.releaseTimestamp || titles.compare(a.title, b.title),
  );
}

async function expectMovieTitles(page: Page, expectedTitles: string[]): Promise<void> {
  await expect.poll(() => allMovieTitles(page), { message: `Esperaba ${expectedTitles.join(', ')}` })
    .toEqual(expectedTitles);
}

test.describe('home catalog filters', () => {
  test.beforeEach(async ({ page }) => {
    // Filters do not test YouTube; its external iframe delayed WebKit's load event.
    await page.route('https://www.youtube.com/embed/**', (route) => route.fulfill({
      contentType: 'text/html', body: '<html><body>Trailer fixture</body></html>',
    }));
  });
	test('quick picks and score controls share a compact desktop row', async ({ page }, testInfo) => {
		test.skip(testInfo.project.name.startsWith('mobile-'), 'Desktop hierarchy assertion');
		await gotoHome(page, { openAdvanced: false });

		const layout = await page.locator('.home-results-tools__primary-filters').evaluate((container) => {
			const quick = container.querySelector<HTMLElement>('.home-quick-filters');
			const score = container.querySelector<HTMLElement>('[data-home-filter-panel="score"]');
			const containerRect = container.getBoundingClientRect();
			const quickRect = quick?.getBoundingClientRect();
			const scoreRect = score?.getBoundingClientRect();
			const quickChipRows = new Set(
				Array.from(quick?.querySelectorAll<HTMLElement>('.home-quick-filters__chip') ?? []).map((chip) =>
					Math.round(chip.getBoundingClientRect().top),
				),
			).size;
			return {
				sameRow: Boolean(quickRect && scoreRect && Math.abs(quickRect.top - scoreRect.top) <= 1),
				ordered: Boolean(quickRect && scoreRect && quickRect.right < scoreRect.left),
        fits: containerRect.right <= window.innerWidth + 1,
			quickChipRows,
      };
    });

    expect(layout.sameRow).toBeTruthy();
    expect(layout.ordered).toBeTruthy();
    expect(layout.fits).toBeTruthy();
		expect(layout.quickChipRows).toBe(1);
  });

  test('advanced filters match search height and keep descriptions inside the panel', async ({ page }) => {
    await gotoHome(page, { openAdvanced: false });
    const panel = page.locator('[data-home-advanced-filters]');
    const height = await panel.locator('summary').evaluate(element => element.getBoundingClientRect().height);
    const searchHeight = await page.locator('#movie-search-input').evaluate(element => element.getBoundingClientRect().height);
    expect(Math.abs(height - searchHeight)).toBeLessThanOrEqual(1);
    if (!await page.evaluate(() => matchMedia('(min-width: 721px) and (hover: hover) and (pointer: fine)').matches)) return;

    await openAdvancedFilters(page);
    const clipped = await panel.evaluate(async element => {
      await Promise.all(element.getAnimations({ subtree: true }).filter(animation => animation instanceof CSSTransition).map(animation => animation.finished));
      const bounds = element.getBoundingClientRect();
      return Array.from(element.querySelectorAll<HTMLButtonElement>('[data-filter-description]')).filter(chip => {
        chip.focus({ preventScroll: true });
        const tooltip = getComputedStyle(chip, '::before');
        const center = chip.getBoundingClientRect().left + chip.clientLeft + parseFloat(tooltip.left);
        const half = parseFloat(tooltip.width) / 2;
        return center - half < bounds.left || center + half > bounds.right;
      }).map(chip => chip.textContent);
    });
    expect(clipped).toEqual([]);
  });

  test('advanced filters are closed by default, summarize active facets, and preserve URL state', async ({ page }) => {
    await gotoHome(page, { openAdvanced: false });

    const advancedFilters = page.locator('[data-home-advanced-filters]');
    const summary = advancedFilters.locator('summary');
    await expect(advancedFilters).not.toHaveAttribute('open', '');
    await expect(summary.locator('[data-home-advanced-filter-label]')).toHaveText('Filtros avanzados');
    await expect(summary.getByText('Plataforma, género, año y más')).toBeVisible();
    await expect(page.locator('[data-home-filter-panel="platform"]')).toBeHidden();

    await openAdvancedFilters(page);
    await page.getByRole('button', { name: /Filtrar por Netflix/i }).click();
    await page.getByRole('button', { name: /^Terror$/i }).click();
    const selectedUrl = page.url();

    await summary.click();
    await expect(advancedFilters).not.toHaveAttribute('open', '');
    await expect(summary.locator('[data-home-advanced-filter-label]')).toHaveText('Filtros avanzados · 2');
    await expect(page.locator('[data-home-advanced-active-filter-list] button')).toHaveCount(2);
    await expect(page.getByRole('button', { name: /Quitar Plataforma: Netflix/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Quitar Género: Terror/i })).toBeVisible();
    expect(page.url()).toBe(selectedUrl);

    await page.getByRole('button', { name: /Quitar Plataforma: Netflix/i }).click();
    await expect(summary.locator('[data-home-advanced-filter-label]')).toHaveText('Filtros avanzados · 1');
    expect(new URL(page.url()).searchParams.get('plataforma')).toBeNull();
    expect(new URL(page.url()).searchParams.get('genero')).toBe('terror');
  });

  test('score presets form a compact desktop rail above ordering', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.startsWith('mobile-'), 'Desktop alignment assertion');
    await gotoHome(page);

		const verdictPanel = page.locator('[data-home-filter-panel="score"]');
		const layout = await verdictPanel.locator('[data-home-score-chip]').evaluateAll((controls) => {
      const rects = controls.map((control) => control.getBoundingClientRect());
      const rail = controls[0]?.parentElement?.getBoundingClientRect();
      return {
        count: rects.length,
        rows: new Set(rects.map((rect) => Math.round(rect.top))).size,
        labels: controls.map((control) => control.textContent?.trim().replace(/\s+/g, ' ')),
        fits: controls.every((control) => (control as HTMLElement).scrollWidth <= (control as HTMLElement).clientWidth),
		fillsRail: Boolean(rail && rects[0] && rects.at(-1) && Math.abs(rects[0].left - rail.left) <= 1 && Math.abs(rects.at(-1)!.right - rail.right) <= 1),
      };
    });

		expect(layout.count).toBe(5);
    expect(layout.rows).toBe(1);
		expect(layout.labels).toEqual(['Todos', '7+ Muy buenas', '8+ Excelentes', '9+ Obras maestras', '10 Absolute Cinema']);
    expect(layout.fits).toBeTruthy();
    expect(layout.fillsRail).toBeTruthy();
		await expect(page.getByRole('combobox', { name: 'Ordenar películas' })).toBeVisible();
    await expect(page.locator('.home-score-filter__footer').getByRole('link', { name: /Encontrá qué ver/i })).toHaveAttribute('href', '/que-miro-hoy/');
  });

	test('score presets stay touch-safe and visible in one row on mobile', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith('mobile-'), 'Mobile layout assertion');
    await gotoHome(page, { openAdvanced: false });

		const verdictPanel = page.locator('[data-home-filter-panel="score"]');
    await verdictPanel.scrollIntoViewIfNeeded();
		const layout = await verdictPanel.locator('[data-home-score-chip]').evaluateAll((controls) => {
      const rects = controls.map((control) => control.getBoundingClientRect());
		const rail = controls[0]?.parentElement;
      return {
        count: rects.length,
        rows: new Set(rects.map((rect) => Math.round(rect.top))).size,
        touchSafe: rects.every((rect) => rect.width >= 44 && rect.height >= 44),
		canScroll: Boolean(rail && rail.scrollWidth > rail.clientWidth),
        noPageOverflow: document.documentElement.scrollWidth <= window.innerWidth,
      };
    });

		expect(layout).toEqual({ count: 5, rows: 1, touchSafe: true, canScroll: false, noPageOverflow: true });
    await expect(page.locator('.home-score-filter__footer').getByRole('link', { name: /Encontrá qué ver/i })).toBeVisible();
  });

	test('score presets can be applied and removed with the keyboard', async ({ page }) => {
		await gotoHome(page, { openAdvanced: false });

		const excellent = page.getByRole('button', { name: /8\+ Excelentes/i });
		await excellent.focus();
		await page.keyboard.press('Enter');
		await expect(excellent).toHaveAttribute('aria-pressed', 'true');
		expect(new URL(page.url()).searchParams.get('score')).toBe('8');

		const allScores = page.getByRole('button', { name: /^Todos$/i });
		await allScores.focus();
		await page.keyboard.press('Space');
		await expect(allScores).toHaveAttribute('aria-pressed', 'true');
		expect(new URL(page.url()).searchParams.has('score')).toBeFalsy();
	});

  test('quick filters reuse score, premiere and sort state while preserving refinements', async ({ page }) => {
    await gotoHome(page);

    const quickFilter = page.getByRole('button', { name: /Nuevas y buenas/i });
    const netflix = page.getByRole('button', { name: /Filtrar por Netflix/i });
    const terror = page.getByRole('button', { name: /^Terror$/i });

    await quickFilter.click();
    await expect(quickFilter).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /7\+ Muy buenas/i })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /Quitar Estrenos recientes/i })).toBeVisible();
    expect(new URL(page.url()).searchParams.get('score')).toBe('7');
    expect(new URL(page.url()).searchParams.get('estreno')).toBe('reciente');

    const newAndGoodCards = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((nodes) =>
      nodes.map((card) => ({
        title: card.getAttribute('data-movie-title'),
        year: Number(card.getAttribute('data-movie-year')),
        recent: card.getAttribute('data-movie-recent-premiere'),
      })),
    );
    const currentYear = new Date().getUTCFullYear();
    expect(newAndGoodCards.length).toBeGreaterThan(0);
    expect(newAndGoodCards.every((card) => card.recent === 'true' && card.year >= currentYear - 1 && card.year <= currentYear)).toBeTruthy();
    expect(newAndGoodCards.some((card) => card.title === 'V de Vendetta')).toBeFalsy();

    await netflix.click();
    await terror.click();
    const cards = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((nodes) =>
      nodes.map((card) => ({
        score: Number(card.getAttribute('data-movie-score')),
        recent: card.getAttribute('data-movie-recent-premiere'),
        platforms: card.getAttribute('data-movie-platforms')?.split(',') ?? [],
        genre: card.getAttribute('data-movie-primary-genre'),
      })),
    );
    expect(cards.every((card) => card.score >= 7 && card.recent === 'true' && card.platforms.includes('netflix') && card.genre === 'terror')).toBeTruthy();
  });

	test('8+ preset keeps newest-first ordering in one click', async ({ page }) => {
		await gotoHome(page);

		await page.getByRole('button', { name: /8\+ Excelentes/i }).click();
		const cards = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((nodes) =>
			nodes.map((card) => ({
				score: Number(card.getAttribute('data-movie-score')),
				year: Number(card.getAttribute('data-movie-year')),
			})),
		);

		expect(cards.length).toBeGreaterThan(0);
		expect(cards.every((card) => card.score >= 8)).toBeTruthy();
		expect(cards.every((card, index) => index === 0 || cards[index - 1].year >= card.year)).toBeTruthy();
		expect(new URL(page.url()).searchParams.get('score')).toBe('8');
	});

	test('score thresholds combine with year and can be cleared without stale state', async ({ page }) => {
		test.slow();
    await gotoHome(page);

		await page.getByRole('button', { name: /8\+ Excelentes/i }).click();
    await page.getByRole('button', { name: /^80s$/i }).click();
		await expect.poll(async () => page.locator('[data-movie-search-grid] [data-movie-card]').count(), { timeout: 15_000 }).toBeGreaterThan(0);

    const recommendedEighties = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((nodes) =>
		nodes.map((card) => ({ score: Number(card.getAttribute('data-movie-score')), year: Number(card.getAttribute('data-movie-year')) })),
    );
    expect(recommendedEighties.length).toBeGreaterThan(0);
    expect(recommendedEighties.every((card) => card.score >= 8 && card.year >= 1980 && card.year <= 1989)).toBeTruthy();
	expect(new URL(page.url()).searchParams.get('score')).toBe('8');

    await page.getByRole('button', { name: /^Limpiar todo$/i }).click();
		const absoluteCinema = page.getByRole('button', { name: /10 Absolute Cinema/i });
    await absoluteCinema.click();
    await expect(absoluteCinema).toHaveAttribute('aria-pressed', 'true');
		await expect.poll(async () => page.locator('[data-movie-search-grid] [data-movie-card]').count(), { timeout: 15_000 }).toBeGreaterThan(0);
    const absoluteCinemaCards = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((nodes) =>
      nodes.map((card) => card.getAttribute('data-movie-absolute-cinema')),
    );
    expect(absoluteCinemaCards.length).toBeGreaterThan(0);
    expect(absoluteCinemaCards.every((value) => value === 'true')).toBeTruthy();
		expect(new URL(page.url()).searchParams.get('score')).toBe('10');
		await page.getByRole('button', { name: /^Todos$/i }).click();
		expect(new URL(page.url()).searchParams.has('score')).toBeFalsy();
  });

  test('date and recommendation sorting are deterministic and URL-backed', async ({ page }) => {
		test.slow();
    await gotoHome(page);

    const sort = page.locator('[data-home-sort]');
    await sort.selectOption('oldest');
		await expect.poll(() => visibleMovieTitles(page), { timeout: 15_000 }).not.toEqual([]);
    const oldestYears = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((nodes) =>
      nodes.map((card) => Number(card.getAttribute('data-movie-year'))),
    );
    expect(oldestYears.every((year, index) => index === 0 || oldestYears[index - 1] <= year)).toBeTruthy();
    expect(new URL(page.url()).searchParams.get('orden')).toBe('oldest');

    await sort.selectOption('newest');
		await expect.poll(() => visibleMovieTitles(page), { timeout: 15_000 }).not.toEqual([]);
		const newestYears = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((nodes) =>
			nodes.map((card) => Number(card.getAttribute('data-movie-year'))),
		);
		expect(newestYears.every((year, index) => index === 0 || newestYears[index - 1] >= year)).toBeTruthy();
		expect(new URL(page.url()).searchParams.get('orden')).toBe('newest');

    await sort.selectOption('most-recommended');
		await expect.poll(() => visibleMovieTitles(page), { timeout: 15_000 }).not.toEqual([]);
    const rankedCards = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((nodes) =>
      nodes.map((card) => ({
		score: Number(card.getAttribute('data-movie-score')),
        release: Number(card.getAttribute('data-movie-release-timestamp')),
      })),
    );
		expect(rankedCards.every((card, index) => index === 0 || rankedCards[index - 1].score >= card.score)).toBeTruthy();
    expect(new URL(page.url()).searchParams.get('orden')).toBe('most-recommended');
  });

  test('editorial + subgenre + platform resolves to a single argentinian heist movie', async ({ page }) => {
    await gotoHome(page);

    await page.getByRole('button', { name: /^Cine nacional$/i }).click();
    await page.getByRole('button', { name: /^Heist$/i }).click();
    await page.getByRole('button', { name: /Filtrar por Disney\+/i }).click();

    await expectMovieTitles(page, ['Nueve reinas']);
    await expect(page.locator('[data-movie-search-summary]').first()).toHaveText(
      '1 resultado para filtro Cine nacional + subgénero Heist + plataforma Disney+.',
    );
  });

  test('Musical filters narrative musicals and preserves combined URL state', async ({ page }) => {
    // This checks all result pages, several searches, reload and a movie route.
    test.setTimeout(90_000);
    await gotoHome(page);
    const expectedMusicals = (await readHomeSearchRecords(page)).filter((record) => record.genres.includes('musical')).map((record) => record.title).sort();
    expect(expectedMusicals.length).toBeGreaterThan(80);
    const musical = page.getByRole('button', { name: 'Musical', exact: true });
    await expect(musical).toHaveAttribute('data-home-genre-kind', 'genre');
    await musical.focus();
    await page.keyboard.press('Enter');
    await expect(musical).toHaveAttribute('aria-pressed', 'true');
    expect(new URL(page.url()).searchParams.get('genero')).toBe('musical');
    await expect.poll(() => visibleMovieTitles(page)).not.toEqual([]);
    await expect.poll(async () => (await allMovieTitles(page)).sort(), { timeout: 15_000 }).toEqual(expectedMusicals);
    for (const title of ['Chicago', 'La La Land', 'Encanto']) {
      await page.locator('[data-movie-search-input]').fill(title);
      await expect(page.locator(`[data-movie-search-grid] [data-movie-card][data-movie-title="${title}"]`)).toBeVisible();
      await expect(page.locator(`[data-movie-search-grid] [data-movie-card][data-movie-title="${title}"]`)).toHaveAttribute('data-movie-meta', /Musical/);
      await expect(page.locator(`[data-movie-search-grid] [data-movie-card][data-movie-title="${title}"] .movie-card__cta`).filter({ hasText: /^Musical$/ })).toBeVisible();
    }
    await page.locator('[data-movie-search-input]').fill('');
    await expect.poll(() => visibleMovieTitles(page)).toHaveLength(36);
    for (const title of ['Whiplash: Música y obsesión', 'Casi famosos', 'Back to Black', 'Stop Making Sense']) {
      await expect(page.locator(`[data-movie-search-grid] [data-movie-card][data-movie-title="${title}"]`)).toBeHidden();
    }
    const genres = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((cards) =>
      cards.map((card) => card.getAttribute('data-movie-genres')?.split(',') ?? []),
    );
    expect(genres.every((values) => values.includes('musical'))).toBeTruthy();
    const musicalCount = Number((await page.locator('[data-home-result-count]').textContent())?.replace(/\D/g, ''));
    await expect(page.locator('[data-movie-search-summary]').first()).toContainText('género Musical');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBeTruthy();

    await page.getByRole('button', { name: 'Drama', exact: true }).click();
    expect(new URL(page.url()).searchParams.get('genero')?.split(',')).toEqual(['musical', 'drama']);
    await expect.poll(async () => Number((await page.locator('[data-home-result-count]').textContent())?.replace(/\D/g, ''))).toBeGreaterThan(musicalCount);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await dismissDonationPrompt(page);
    await openAdvancedFilters(page);
    await expect(musical).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Drama', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-home-advanced-filters] summary').click();
    await page.getByRole('button', { name: 'Quitar Género: Musical', exact: true }).click();
    expect(new URL(page.url()).searchParams.get('genero')).toBe('drama');
    await openAdvancedFilters(page);
    await expect(musical).toHaveAttribute('aria-pressed', 'false');
    await page.goto('/peliculas/chicago-2002/', { waitUntil: 'domcontentloaded' });
    await dismissDonationPrompt(page);
    await expect(page.locator('.movie-detail__credit-item').filter({ has: page.locator('dt', { hasText: /^Géneros$/ }) }).first()).toContainText('Comedia · Musical');
  });

  test('Musical genre badges stay readable and aligned across card widths', async ({ page }, testInfo) => {
    for (const width of testInfo.project.name.startsWith('mobile-') ? [320, 390, 430] : [768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/?genero=musical', { waitUntil: 'domcontentloaded' });
      await dismissDonationPrompt(page);
      await expect(page.locator('[data-movie-search-summary]').first()).toContainText('género Musical');
      let checkedCount = 0;
      do {
        const layout = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((cards) => {
          const failures: string[] = [];
          for (const card of cards) {
            const title = card.getAttribute('data-movie-title') ?? '';
            const group = card.querySelector<HTMLElement>('.movie-card__genres');
            const labels = Array.from(group?.querySelectorAll<HTMLElement>('.movie-card__cta') ?? []);
            const groupRect = group?.getBoundingClientRect();
            const platformRect = card.querySelector('.movie-card__platform-mark')?.getBoundingClientRect();
            const bodyRect = card.querySelector('.movie-card__body')?.getBoundingClientRect();
            if (labels.filter((label) => label.textContent?.trim() === 'Musical').length !== 1) failures.push(`${title}: Musical label`);
            if (groupRect && platformRect && groupRect.bottom > platformRect.top + 1) failures.push(`${title}: platform overlap`);
            for (const label of labels) {
              const rect = label.getBoundingClientRect();
              const style = getComputedStyle(label);
              const singleLineHeight = parseFloat(style.lineHeight) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + 2;
              if (rect.height > singleLineHeight + 1 || label.scrollWidth > label.clientWidth + 1) failures.push(`${title}: wrapped or clipped label`);
              if (bodyRect && (rect.left < bodyRect.left || rect.right > bodyRect.right)) failures.push(`${title}: outside card`);
            }
            if (labels.length === 2) {
              const first = labels[0].getBoundingClientRect();
              const second = labels[1].getBoundingClientRect();
              if (Math.abs(first.left - second.left) > 1 || Math.abs(second.top - first.bottom - 4) > 1 || Math.abs(first.height - second.height) > 1) failures.push(`${title}: inconsistent stack`);
            }
          }
          return { count: cards.length, failures, fits: document.documentElement.scrollWidth <= window.innerWidth };
        });
        expect(layout.count).toBeGreaterThan(0);
        expect(layout.failures, `Genre badges at ${width}px`).toEqual([]);
        expect(layout.fits).toBeTruthy();
        checkedCount += layout.count;
        const next = page.locator('[data-home-page-next]');
        if (!await next.isVisible() || !await next.isEnabled()) break;
        const oldPage = await page.locator('[data-home-page-summary]').textContent();
        await next.click();
        await expect(page.locator('[data-home-page-summary]')).not.toHaveText(oldPage ?? '');
      } while (true);
      expect(checkedCount).toBeGreaterThan(80);
      // Each viewport checks the whole result set, including after saved-page restoration.
      const previous = page.locator('[data-home-page-previous]');
      while (await previous.isEnabled()) {
        const oldPage = await page.locator('[data-home-page-summary]').textContent();
        await previous.click();
        await expect(page.locator('[data-home-page-summary]')).not.toHaveText(oldPage ?? '');
      }
    }
  });

  test('war editorial filter returns only movies tagged as war', async ({ page }) => {
    await gotoHome(page);

    const warChip = page.getByRole('button', { name: /^Guerra$/i });
    await expect(warChip).toHaveCount(1);
    await expect(warChip).toHaveAttribute('data-home-genre-kind', 'editorial');

    await warChip.click();
    await expect(warChip).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(() => visibleMovieTitles(page), {
        message: 'El filtro Guerra debería devolver películas',
      })
      .not.toEqual([]);

    const cards = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((movieCards) =>
      movieCards.map((card) => ({
        genres: card.getAttribute('data-movie-genres')?.split(',').filter(Boolean) ?? [],
      })),
    );

    expect(cards.length).toBeGreaterThan(0);
    expect(cards.every((card) => card.genres.includes('guerra'))).toBeTruthy();
    for (const title of ['El día D: Bajo presión', 'Inglourious Basterds', 'Saving Private Ryan']) {
      await expect(page.locator(`[data-movie-card][data-movie-title="${title}"]`)).toBeVisible();
    }
    for (const title of ['Casablanca', 'El puente de los espías', 'Dr. Insólito', 'El laberinto del fauno']) {
      await expect(page.locator(`[data-movie-card][data-movie-title="${title}"]`)).toBeHidden();
    }
    expect(new URL(page.url()).searchParams.get('filtro')).toBe('guerra');
    await expect(page.locator('[data-movie-search-summary]').first()).toContainText('filtro Guerra');
  });

  test('cult editorial filter returns only curated cult films', async ({ page }) => {
    await gotoHome(page);

    const cultChip = page.getByRole('button', { name: /^De culto$/i });
    await expect(cultChip).toHaveCount(1);
    await expect(cultChip).toHaveAttribute('data-home-genre-id', 'culto');
    await expect(cultChip).toHaveAttribute('data-home-genre-kind', 'editorial');

    await cultChip.click();
    await expect(cultChip).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(() => visibleMovieTitles(page), {
        message: 'El filtro De culto debería devolver películas',
      })
      .not.toEqual([]);

    const cards = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((movieCards) =>
      movieCards.map((card) => ({
        title: card.getAttribute('data-movie-title') ?? '',
        genres: card.getAttribute('data-movie-genres')?.split(',').filter(Boolean) ?? [],
      })),
    );

    expect(cards.length).toBeGreaterThan(0);
    expect(cards.every((card) => card.genres.includes('culto'))).toBeTruthy();
    for (const title of ['El espectáculo de imágenes de terror de Rocky', 'La habitación (The room)', 'Troll 2']) {
      await page.locator('[data-movie-search-input]').fill(title);
      await expect(page.locator(`[data-movie-card][data-movie-title="${title}"]`)).toBeVisible();
    }
    await page.locator('[data-movie-search-input]').fill('Battle Royale');
    await expect(page.locator('[data-movie-card][data-movie-title="Battle Royale"]')).toBeVisible();
    await expect(page.locator('[data-movie-search-summary]').first()).toContainText('filtro De culto');
    expect(new URL(page.url()).searchParams.get('filtro')).toBe('culto');
  });

  test('editorial filters stay aligned in one desktop row without horizontal overflow', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.startsWith('mobile-'), 'Desktop layout assertion');
    await gotoHome(page);

    const layout = await page.locator('[data-home-filter-panel="editorial"]').evaluate((panel) => {
      const chips = Array.from(panel.querySelectorAll<HTMLElement>('[data-home-genre-chip]'));
      const heading = panel.querySelector<HTMLElement>('.home-genre-filter__heading');
      const filters = panel.closest<HTMLElement>('.home-results-tools__filters');
      const panelRect = panel.getBoundingClientRect();
      const headingRect = heading?.getBoundingClientRect();
      const columnRects = Array.from(filters?.querySelectorAll<HTMLElement>('.home-results-tools__filter-column') ?? []).map(
        (column) => column.getBoundingClientRect(),
      );
      const chipRects = chips.map((chip) => chip.getBoundingClientRect());
      const rowTops = new Set(chipRects.map((rect) => Math.round(rect.top)));
      const labelRects = chips.map((chip) => chip.querySelector<HTMLElement>('.home-genre-filter__chip-label')?.getBoundingClientRect());

      return {
        chipCount: chips.length,
        chipRows: rowTops.size,
        chipsInsidePanel: chipRects.every(
          (rect) => rect.left >= panelRect.left - 1 && rect.right <= panelRect.right + 1,
        ),
        labelsInsideTheirChips: labelRects.every((rect, index) => {
          if (!rect) return false;
          return rect.left >= chipRects[index].left - 1 && rect.right <= chipRects[index].right + 1;
        }),
        editorialChipDecorations: chips.map((chip) => getComputedStyle(chip, '::after').display),
        editorialChipGap: headingRect && chipRects[0] ? chipRects[0].top - headingRect.bottom : Number.POSITIVE_INFINITY,
        editorialPanelHeight: panelRect.height,
        columnBottomDelta:
          columnRects.length === 2 ? Math.abs(columnRects[0].bottom - columnRects[1].bottom) : Number.POSITIVE_INFINITY,
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      };
    });

    expect(layout.chipCount).toBe(5);
    expect(layout.chipRows).toBe(1);
    expect(layout.chipsInsidePanel).toBeTruthy();
    expect(layout.labelsInsideTheirChips).toBeTruthy();
    expect(layout.editorialChipDecorations.every((display) => display === 'none')).toBeTruthy();
    // Firefox may report a nominal 12px gap as 12.00003px.
    expect(layout.editorialChipGap).toBeLessThanOrEqual(12.01);
    expect(layout.editorialPanelHeight).toBeLessThanOrEqual(128);
    expect(layout.columnBottomDelta).toBeLessThanOrEqual(1);
    expect(layout.pageOverflow).toBeFalsy();
  });

  test('platform grid includes MUBI and Flow with four desktop columns and mobile containment', async ({ page }, testInfo) => {
    await gotoHome(page);

    const platformPanel = page.locator('[data-home-filter-panel="platform"]');
    const flowChip = page.getByRole('button', { name: /Filtrar por Flow/i });

    await expect(platformPanel.locator('[data-home-platform-chip]')).toHaveCount(13);
    await expect(flowChip).toHaveCount(1);
    const flowLogo = flowChip.locator('img');
    await expect(flowLogo).toHaveAttribute('src', '/brand/platforms/flow.svg');
    await expect(page.getByRole('button', { name: /Filtrar por DGO/i })).toHaveCount(0);
    await flowLogo.evaluate((image) => image.scrollIntoView({ block: 'center', inline: 'center', behavior: 'auto' }));
    await expect(flowLogo).toHaveJSProperty('complete', true);

    const flowVisual = await flowLogo.evaluate((image) => {
      const chip = image.closest('button');
      if (!chip) return null;

      const imageRect = image.getBoundingClientRect();
      const chipRect = chip.getBoundingClientRect();
      return {
        width: imageRect.width,
        height: imageRect.height,
        centerDelta: Math.abs((imageRect.left + imageRect.right) / 2 - (chipRect.left + chipRect.right) / 2),
      };
    });

    expect(flowVisual?.width ?? 0).toBeGreaterThanOrEqual(48);
    expect(flowVisual?.height ?? 0).toBeGreaterThanOrEqual(18);
    expect(flowVisual?.centerDelta ?? Number.POSITIVE_INFINITY).toBeLessThanOrEqual(1);

    if (!testInfo.project.name.startsWith('mobile-')) {
      const layout = await platformPanel.locator('[data-home-platform-chip]').evaluateAll((chips) => {
        const rowCounts = new Map<number, number>();
        for (const chip of chips) {
          const rowTop = Math.round(chip.getBoundingClientRect().top);
          rowCounts.set(rowTop, (rowCounts.get(rowTop) ?? 0) + 1);
        }

        return {
          rows: rowCounts.size,
          rowCounts: [...rowCounts.values()],
        };
      });

      expect(layout.rows).toBe(4);
      expect(layout.rowCounts).toEqual([4, 4, 4, 1]);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();

    await flowChip.click();
    await expect(flowChip).toHaveAttribute('aria-pressed', 'true');
    expect(new URL(page.url()).searchParams.get('plataforma')).toBe('flow');
    expect(await page.locator('[data-movie-search-grid] [data-movie-card]').count()).toBeGreaterThan(0);
    for (const title of ['El Ángel', 'Mundo grúa', 'La ciénaga', 'El hombre de al lado']) {
      await expect(page.locator(`[data-movie-card][data-movie-title="${title}"]`)).toBeVisible();
    }
    await expect(page.locator('[data-movie-search-empty]')).toBeHidden();
  });

  test('legacy DGO movies remain available through the Otras plataformas filter', async ({ page }) => {
    await gotoHome(page);

    await page.getByRole('button', { name: /Filtrar por Otras plataformas/i }).click();

    for (const title of ['Godzilla vs. Kong', 'Tenet', 'Wonder Woman 1984']) {
      await page.locator('[data-movie-search-input]').fill(title);
      const card = page.locator(`[data-movie-card][data-movie-title="${title}"]`);
      await expect(card).toBeVisible();
      await expect(card.locator('.platform-chip--dgo')).toHaveAttribute('aria-label', 'Plataforma: DGO');
    }
  });

  test('subgenre and editorial chips show their concise definition only with a desktop cursor', async ({ page }, testInfo) => {
    await gotoHome(page);

    const chips = [
      {
        selector: '[data-home-subgenre-id="heist"]',
        label: 'Heist',
        description: 'Un golpe planificado, con robo, equipo y estrategia.',
      },
      {
        selector: '[data-home-genre-kind="editorial"][data-home-genre-id="guerra"]',
        label: 'Guerra',
        description: 'Conflictos armados y sus efectos en quienes los atraviesan.',
      },
    ];

    for (const { selector, label, description } of chips) {
      const chip = page.locator(selector);
      await expect(chip).toHaveAccessibleName(label);
      await expect(chip).toHaveAttribute('data-filter-description', description);

      const tooltipState = async () => chip.evaluate((element) => {
        const styles = getComputedStyle(element, '::before');
        return { content: styles.content, opacity: styles.opacity, visibility: styles.visibility };
      });

      if (testInfo.project.name.startsWith('mobile-')) {
        await expect.poll(tooltipState).toEqual({ content: 'none', opacity: '1', visibility: 'visible' });
        continue;
      }

      await expect.poll(tooltipState).toMatchObject({ opacity: '0', visibility: 'hidden' });
      await chip.scrollIntoViewIfNeeded();
      const box = await chip.boundingBox();
      expect(box).not.toBeNull();
      await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
      await expect.poll(tooltipState).toMatchObject({ opacity: '1', visibility: 'visible' });
    }
  });

  test('road movie + platform narrows correctly', async ({ page }) => {
    await gotoHome(page);

    await page.getByRole('button', { name: /^Road Movie$/i }).click();
    await page.getByRole('button', { name: /Filtrar por Prime Video/i }).click();

    const expected = (await newestCatalogFirst(page))
      .filter((card) => card.subgenres.includes('road-movie') && card.platforms.includes('prime video'))
      .map((card) => card.title);
    expect(expected.length).toBeGreaterThan(0);
    await expectMovieTitles(page, expected);
  });

  test('primary genre + platform only returns cards in the selected category', async ({ page }) => {
    await gotoHome(page);

    await page.getByRole('button', { name: /Filtrar por Apple TV\+/i }).click();
    await page.getByRole('button', { name: /^Drama$/i }).click();

    const cards = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((movieCards) =>
      movieCards.map((card) => ({
        title: card.getAttribute('data-movie-title') ?? '',
        primaryGenre: card.getAttribute('data-movie-primary-genre') ?? '',
        platforms: card.getAttribute('data-movie-platforms')?.split(',').filter(Boolean) ?? [],
        displayedCategory: Array.from(card.querySelectorAll('.movie-card__cta')).map((label) => label.textContent?.trim() ?? '').join(' · '),
        genres: card.getAttribute('data-movie-genres')?.split(',').filter(Boolean) ?? [],
      })),
    );

    expect(cards.length).toBeGreaterThan(0);
    expect(cards.every((card) => card.primaryGenre === 'drama')).toBeTruthy();
    expect(cards.every((card) => card.platforms.includes('apple tv'))).toBeTruthy();
    expect(cards.every((card) => card.displayedCategory.toLocaleLowerCase() === (card.genres.includes('musical') ? 'drama · musical' : 'drama'))).toBeTruthy();
  });

  test('multiple values stay OR within a facet and AND across facets', async ({ page }) => {
    await gotoHome(page);

    await page.getByRole('button', { name: /^Comedia$/i }).click();
    await page.getByRole('button', { name: /^Drama$/i }).click();
    await page.getByRole('button', { name: /Filtrar por Disney\+/i }).click();
    await page.getByRole('button', { name: /Filtrar por Prime Video/i }).click();

    const cards = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((movieCards) =>
      movieCards.map((card) => ({
        primaryGenre: card.getAttribute('data-movie-primary-genre') ?? '',
        platforms: card.getAttribute('data-movie-platforms')?.split(',').filter(Boolean) ?? [],
      })),
    );

    expect(cards.length).toBeGreaterThan(0);
    expect(cards.every((card) => ['comedia', 'drama'].includes(card.primaryGenre))).toBeTruthy();
    expect(cards.every((card) => card.platforms.some((platform) => ['disney plus', 'prime video'].includes(platform)))).toBeTruthy();
  });

  test('every subgenre chip intersects correctly with Netflix', async ({ page }) => {
	test.setTimeout(120_000);
    await gotoHome(page);

    const allCatalogCards = await newestCatalogFirst(page);
    const subgenreIds = await page.locator('[data-home-subgenre-chip]').evaluateAll((chips) =>
      chips
        .map((chip) => chip.getAttribute('data-home-subgenre-id')?.trim() ?? '')
        .filter(Boolean),
    );

    await page.getByRole('button', { name: /Filtrar por Netflix/i }).click();

	for (const subgenreId of subgenreIds) {
      const expectedTitles = allCatalogCards
        .filter((card) => card.platforms.includes('netflix') && card.subgenres.includes(subgenreId))
        .map((card) => card.title);
      const chip = page.locator(`[data-home-subgenre-chip][data-home-subgenre-id="${subgenreId}"]`);

      await expect(chip).toBeVisible();
      await expect(chip).toBeEnabled();
		await chip.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await chip.click();
      await expect(chip).toHaveAttribute('aria-pressed', 'true');
      await expectMovieTitles(page, expectedTitles);
      await chip.click();
      await expect(chip).toHaveAttribute('aria-pressed', 'false');
    }
  });

  test('mockumentary combines cleanly with text search', async ({ page }) => {
    await gotoHome(page);

    await page.getByRole('button', { name: /^Mockumentary$/i }).click();
    await page.locator('[data-movie-search-input]').fill('zelig');

    await expect(page.getByRole('button', { name: /^Mockumentary$/i })).toHaveAttribute('aria-pressed', 'true');
    await expectMovieTitles(page, ['Zelig']);
  });

  test('incompatible combinations reach empty state without stale cards', async ({ page }) => {
    await gotoHome(page);

    await page.getByRole('button', { name: /^Documentales$/i }).click();
    await page.getByRole('button', { name: /^Rom-Com$/i }).click();

    const emptyState = page.locator('[data-movie-search-empty]');
    await expect(emptyState).toBeVisible();
    await expect
      .poll(() => visibleMovieTitles(page), {
        message: 'No deberían quedar cards visibles con filtros incompatibles',
      })
      .toEqual([]);
  });

  test('editorial and primary genre filters stay selected and combine across groups', async ({ page }) => {
    await gotoHome(page);

    const dramaChip = page.getByRole('button', { name: /^Drama$/i });
    const oscarChip = page.getByRole('button', { name: /^Ganadoras del Oscar$/i });

    await oscarChip.click();
    await dramaChip.click();

    await expect(oscarChip).toHaveAttribute('aria-pressed', 'true');
    await expect(dramaChip).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(() => visibleMovieTitles(page), {
        message: 'La combinación Oscar + Drama debería devolver películas',
      })
      .not.toEqual([]);

    const movieGenres = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((cards) =>
      cards.map((card) => card.getAttribute('data-movie-genres')?.split(',') ?? []),
    );
    const primaryGenres = await page.locator('[data-movie-search-grid] [data-movie-card]').evaluateAll((cards) =>
      cards.map((card) => card.getAttribute('data-movie-primary-genre') ?? ''),
    );
    expect(movieGenres.every((genres) => genres.includes('oscar-mejor-pelicula') && genres.includes('drama'))).toBeTruthy();
    expect(primaryGenres.every((genre) => genre === 'drama')).toBeTruthy();
    await expect(page.locator('[data-movie-search-summary]').first()).toContainText(
      'género Drama + filtro Ganadoras del Oscar',
    );
  });

  test('multiple selections expose removable pills and survive a shared URL', async ({ page }) => {
    await gotoHome(page);

    const comediaChip = page.getByRole('button', { name: /^Comedia$/i });
    const dramaChip = page.getByRole('button', { name: /^Drama$/i });
    const disneyChip = page.getByRole('button', { name: /Filtrar por Disney\+/i });
    const primeChip = page.getByRole('button', { name: /Filtrar por Prime Video/i });

    await comediaChip.click();
    await dramaChip.click();
    await disneyChip.click();
    await primeChip.click();

    await expect(comediaChip).toHaveAttribute('aria-pressed', 'true');
    await expect(dramaChip).toHaveAttribute('aria-pressed', 'true');
    await expect(disneyChip).toHaveAttribute('aria-pressed', 'true');
    await expect(primeChip).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-home-active-filters]')).toBeVisible();
    await page.locator('[data-home-advanced-filters] summary').click();
    await expect(page.getByRole('button', { name: /Quitar Género: Comedia/i })).toBeVisible();

    const url = new URL(page.url());
    expect(url.searchParams.get('genero')).toBe('comedia,drama');
    expect(url.searchParams.get('plataforma')).toBe('disney plus,prime video');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await dismissDonationPrompt(page);
    await openAdvancedFilters(page);

    await expect(comediaChip).toHaveAttribute('aria-pressed', 'true');
    await expect(dramaChip).toHaveAttribute('aria-pressed', 'true');
    await expect(disneyChip).toHaveAttribute('aria-pressed', 'true');
    await expect(primeChip).toHaveAttribute('aria-pressed', 'true');
  });

  test('individual removal and clear-all reset every filter without stale URL state', async ({ page }) => {
    await gotoHome(page);

    await page.getByRole('button', { name: /^Ganadoras del Oscar$/i }).click();
    await page.getByRole('button', { name: /^Drama$/i }).click();
    await page.getByRole('button', { name: /^Heist$/i }).click();
    await page.getByRole('button', { name: /Filtrar por Disney\+/i }).click();
	await page.locator('[data-movie-search-input]').fill('godfather');
		await page.locator('[data-movie-search-input]').press('Escape');
		await expect(page.locator('[data-movie-search-dropdown]')).toBeHidden();

		await page.locator('[data-home-advanced-filters] summary').click();
    await page.getByRole('button', { name: /Quitar Filtro: Ganadoras del Oscar/i }).click();
    await openAdvancedFilters(page);
    await expect(page.getByRole('button', { name: /^Ganadoras del Oscar$/i })).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: /^Drama$/i })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /^Heist$/i })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /Filtrar por Disney\+/i })).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: /^Limpiar todo$/i }).click();
    await expect(page.locator('[data-home-active-filters]')).toBeHidden();
    await expect(page.locator('[data-movie-search-input]')).toHaveValue('');
    await expect(page.getByRole('button', { name: /^Drama$/i })).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: /^Heist$/i })).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: /Filtrar por Disney\+/i })).toHaveAttribute('aria-pressed', 'false');

    const url = new URL(page.url());
    expect(url.search).toBe('');
  });

  test('all filter groups expose independent controls and URL facets', async ({ page }) => {
    await gotoHome(page);

    const groups = [
      { selector: '[data-home-genre-chip]', idAttribute: 'data-home-genre-id' },
      { selector: '[data-home-subgenre-chip]', idAttribute: 'data-home-subgenre-id', param: 'subgenero' },
      { selector: '[data-home-platform-chip]', idAttribute: 'data-home-platform-id', param: 'plataforma' },
    ] as const;

    for (const group of groups) {
      const chips = page.locator(group.selector);
      const metadata = await chips.evaluateAll((nodes, idAttribute) =>
        nodes.map((node) => ({
          id: node.getAttribute(idAttribute),
          pressed: node.getAttribute('aria-pressed'),
          type: node.getAttribute('type'),
        })),
        group.idAttribute,
      );

      expect(metadata.length).toBeGreaterThan(0);
      expect(metadata.every((chip) => chip.id && chip.pressed === 'false' && chip.type === 'button')).toBeTruthy();
      expect(new Set(metadata.map((chip) => chip.id)).size).toBe(metadata.length);
    }

    const representatives = [
      {
        chip: page.locator('[data-home-genre-chip][data-home-genre-kind="genre"]').first(),
        idAttribute: 'data-home-genre-id',
        param: 'genero',
      },
      {
        chip: page.locator('[data-home-genre-chip][data-home-genre-kind="editorial"]').first(),
        idAttribute: 'data-home-genre-id',
        param: 'filtro',
      },
      {
        chip: page.locator('[data-home-subgenre-chip]').first(),
        idAttribute: 'data-home-subgenre-id',
        param: 'subgenero',
      },
      {
        chip: page.locator('[data-home-platform-chip]').first(),
        idAttribute: 'data-home-platform-id',
        param: 'plataforma',
      },
    ] as const;

    for (const representative of representatives) {
      const chipId = await representative.chip.getAttribute(representative.idAttribute);
      expect(chipId).toBeTruthy();

      await representative.chip.click();
      await expect(representative.chip).toHaveAttribute('aria-pressed', 'true');
      expect(new URL(page.url()).searchParams.get(representative.param)?.split(',')).toContain(chipId);

      await representative.chip.click();
      await expect(representative.chip).toHaveAttribute('aria-pressed', 'false');
      expect(new URL(page.url()).searchParams.has(representative.param)).toBeFalsy();
    }
  });

  test('back and forward restore filter state instead of losing selections', async ({ page }) => {
    await gotoHome(page);

    const oscarChip = page.getByRole('button', { name: /^Ganadoras del Oscar$/i });
    const dramaChip = page.getByRole('button', { name: /^Drama$/i });

    await oscarChip.click();
    await dramaChip.click();
    await expect(dramaChip).toHaveAttribute('aria-pressed', 'true');

    await page.goBack();
    await expect(oscarChip).toHaveAttribute('aria-pressed', 'true');
    await expect(dramaChip).toHaveAttribute('aria-pressed', 'false');

    await page.goForward();
    await expect(oscarChip).toHaveAttribute('aria-pressed', 'true');
    await expect(dramaChip).toHaveAttribute('aria-pressed', 'true');
  });

  test('movie detail return preserves the selected platform and genre filters', async ({ page }) => {
    await gotoHome(page);

    const netflixChip = page.getByRole('button', { name: /Filtrar por Netflix/i });
    const crimeChip = page.locator('[data-home-genre-chip][data-home-genre-id="crimen"]');

    await netflixChip.click();
    await crimeChip.click();

    const movieCard = page.locator('[data-movie-card][data-movie-title="Los mejores de Manila"]');
    await expect(movieCard).toBeVisible();
    await movieCard.getByRole('link', { name: /Ver detalle de Los mejores de Manila/i }).click();
    await expect(page).toHaveURL(/\/peliculas\/los-mejores-de-manila-2025\/$/);
    await expect(page.getByRole('heading', { name: /^Los mejores de Manila$/i })).toBeVisible();

    await page.getByRole('link', { name: 'Volver', exact: true }).click();
    await expect(page).toHaveURL(/\/\?genero=crimen&plataforma=netflix$/);
    await openAdvancedFilters(page);
    await expect(netflixChip).toHaveAttribute('aria-pressed', 'true');
    await expect(crimeChip).toHaveAttribute('aria-pressed', 'true');
  });
});
