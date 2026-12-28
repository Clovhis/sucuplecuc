import { expect, test } from '@playwright/test';
import { GENERATED_UPCOMING_RELEASES } from '../../src/data/upcomingReleases.generated';

async function openAdvancedFilters(page: import('@playwright/test').Page): Promise<void> {
  const advancedFilters = page.locator('[data-home-advanced-filters]');
  if ((await advancedFilters.getAttribute('open')) === null) {
    await advancedFilters.locator('summary').click();
  }
  await expect(advancedFilters).toHaveAttribute('open', '');
}

test('mobile shortcuts stay reachable and return to search after scrolling', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile-'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const shortcuts = page.locator('.home-mobile-nav');
  const search = page.locator('[data-movie-search-input]');
  await expect(search).toBeEnabled();

  for (const width of [320, 390, 430, 600]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const primaryLinks = page.locator('.site-navigation__primary a');
    const rows = await primaryLinks.evaluateAll(links => links.map(link => link.getBoundingClientRect().top));
    expect(new Set(rows).size).toBe(1);
    const logoFits = await page.locator('.site-header__brand').evaluate(brand => {
      const image = brand.querySelector('img')!.getBoundingClientRect();
      const frame = brand.getBoundingClientRect();
      return image.top >= frame.top && image.bottom <= frame.bottom && image.width <= frame.width;
    });
    expect(logoFits).toBe(true);
    await expect(page.locator('.movie-card').first()).toBeInViewport({ ratio: .25 });
    await expect(shortcuts.getByRole('link')).toHaveCount(4);
    await page.evaluate(() => window.scrollTo(0, 1500));
    await expect(shortcuts).toBeInViewport({ ratio: 1 });
    await shortcuts.getByRole('link', { name: 'Buscar películas' }).tap();
    await expect(search).toBeFocused();
    await expect(search).toBeInViewport({ ratio: 1 });
  }
});

test('mobile home keeps touch targets and content within the viewport', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile-'), 'This layout check is intentionally mobile-only.');
  await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/', { waitUntil: 'load' });

  const donationGate = page.getByRole('dialog', { name: /Ayudanos a mantener Cine Posta online/i });
  if (await donationGate.isVisible()) {
    await donationGate.getByRole('button', { name: /Ahora no, entrar al sitio/i }).click();
  }

  await expect(page.locator('.site-header__actions > a')).toHaveCount(4);

  const measurements = await page.evaluate(() => {
    const controls = [
      ...document.querySelectorAll<HTMLElement>('.site-header__actions > a'),
      ...document.querySelectorAll<HTMLElement>('.home-platform-filter__chip'),
      ...document.querySelectorAll<HTMLElement>('.home-genre-filter__chip'),
    ].filter((control) => control.getClientRects().length > 0);

    const viewportWidth = window.innerWidth;
    const platformBounds = [...document.querySelectorAll<HTMLElement>('.movie-card__platform-mark')]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, right: rect.right, width: rect.width };
      })
      .filter((rect) => rect.width > 0 && (rect.left < -1 || rect.right > viewportWidth + 1));

    const cardCollisions = [...document.querySelectorAll<HTMLElement>('.movie-card')]
      .map((card) => {
        const category = card.querySelector<HTMLElement>('.movie-card__genres')?.getBoundingClientRect();
        const platform = card.querySelector<HTMLElement>('.movie-card__platform-mark')?.getBoundingClientRect();
        if (!category || !platform) return false;
        return category.right > platform.left && category.left < platform.right && category.bottom > platform.top && category.top < platform.bottom;
      })
      .filter(Boolean);

    return {
      contentFits: document.documentElement.scrollWidth <= window.innerWidth,
      controlHeights: controls.map((control) => control.getBoundingClientRect().height),
      platformBounds,
      cardCollisions,
    };
  });

  expect(measurements.contentFits).toBeTruthy();
  expect(measurements.controlHeights.length).toBeGreaterThan(0);
  expect(Math.min(...measurements.controlHeights)).toBeGreaterThanOrEqual(44);
  expect(measurements.platformBounds).toEqual([]);
  expect(measurements.cardCollisions).toEqual([]);
});

test('mobile quick filters stay aligned and legible at narrow widths', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile-'), 'This layout check is intentionally mobile-only.');

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
	await page.goto('/', { waitUntil: 'load' });

    const layout = await page.locator('.home-quick-filters').evaluate((section) => {
      const buttons = [...section.querySelectorAll<HTMLElement>('.home-quick-filters__chip')];
      const buttonRects = buttons.map((button) => button.getBoundingClientRect());
      const labelsContained = buttons.every((button) => {
        const buttonRect = button.getBoundingClientRect();
        const label = button.querySelector<HTMLElement>('.home-quick-filters__chip-label');
        const labelRect = label?.getBoundingClientRect();
        return Boolean(
          labelRect &&
          labelRect.left >= buttonRect.left - 1 &&
          labelRect.right <= buttonRect.right + 1 &&
          labelRect.top >= buttonRect.top - 1 &&
          labelRect.bottom <= buttonRect.bottom + 1,
        ) && Boolean(label && label.scrollWidth <= label.clientWidth + 1);
      });

      return {
        count: buttons.length,
        heights: buttonRects.map((rect) => Math.round(rect.height)),
        tops: buttonRects.map((rect) => Math.round(rect.top)),
        labelsContained,
        scores: [...document.querySelectorAll<HTMLElement>('[data-home-score-chip]')].map((chip) => {
          const rect = chip.getBoundingClientRect();
          const label = chip.querySelector<HTMLElement>('strong');
          const labelRect = label?.getBoundingClientRect();
          const labelFits = !label || Boolean(labelRect && labelRect.left >= rect.left && labelRect.right <= rect.right && labelRect.top >= rect.top && labelRect.bottom <= rect.bottom && label.scrollWidth <= label.clientWidth + 1);
          return { left: rect.left, right: rect.right, height: rect.height, labelFits };
        }),
        pageContained: document.documentElement.scrollWidth <= window.innerWidth + 1,
      };
    });

    expect(layout.count).toBe(3);
    expect(Math.max(...layout.heights) - Math.min(...layout.heights)).toBeLessThanOrEqual(1);
    expect(layout.tops[0]).toBe(layout.tops[1]);
    expect(layout.tops[2]).toBe(layout.tops[0]);
    expect(Math.min(...layout.heights)).toBeGreaterThanOrEqual(44);
    expect(layout.labelsContained).toBeTruthy();
    expect(layout.scores).toHaveLength(5);
    const scores = page.locator('[data-home-score-chip]');
    for (const [index, name] of ['Todos', '7+ Muy buenas', '8+ Excelentes', '9+ Obras maestras', '10 Absolute Cinema'].entries()) {
      await expect(scores.nth(index)).toHaveAccessibleName(name);
    }
    expect(layout.scores.every((rect) => rect.left >= 0 && rect.right <= width && rect.height >= 44 && rect.labelFits)).toBeTruthy();
    expect(layout.pageContained).toBeTruthy();
  }
});

test('mobile home exposes the complete app flow and keeps cinema labels on one line', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile-'), 'This flow is intentionally mobile-only.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'load' });

  await expect(page.locator('.home-mobile-nav')).toBeVisible();
  await expect.poll(() => page.evaluate(() => {
    const selectors = [
      '[data-home-people-grid]',
      '.news-rail',
      '[data-cinema-release-carousel="cinema-release-carousel"]',
      '[data-cinema-release-carousel="streaming-release-carousel"]',
      '.weekly-suggestion',
      '[data-home-actor-game]',
    ];

    return Object.fromEntries(
      selectors.map((selector) => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) return [selector, false];
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return [selector, style.display !== 'none' && style.visibility !== 'hidden' && rect.height > 0];
      }),
    );
  })).toEqual({
    '[data-home-people-grid]': true,
    '.news-rail': true,
    '[data-cinema-release-carousel="cinema-release-carousel"]': true,
    '[data-cinema-release-carousel="streaming-release-carousel"]': true,
    '.weekly-suggestion': true,
    '[data-home-actor-game]': true,
  });

  for (const target of ['#catalogo-filtros', '#cinema-release-carousel']) {
    await page.locator(`.home-mobile-nav a[href="${target}"]`).click();
    await expect
      .poll(() => page.evaluate((selector) => {
        const targetElement = document.querySelector<HTMLElement>(selector);
        const navigation = document.querySelector<HTMLElement>('.home-mobile-nav');
        if (!targetElement || !navigation) return Number.NEGATIVE_INFINITY;
        return targetElement.getBoundingClientRect().top - navigation.getBoundingClientRect().bottom;
      }, target))
      .toBeGreaterThanOrEqual(-1);
  }

  await expect(page.locator('.home-mobile-nav a').filter({ hasText: 'Qué vemos hoy' })).toHaveAttribute('href', '/que-miro-hoy/');

  const cinemaLabels = await page.locator('.movie-card__platform-mark .platform-mark--tile.platform-chip--cine .platform-chip__cine-label').evaluateAll((elements) =>
    elements.map((element) => ({
      whiteSpace: getComputedStyle(element).whiteSpace,
      height: Math.round(element.getBoundingClientRect().height),
      lineHeight: Number.parseFloat(getComputedStyle(element).lineHeight),
    })),
  );

  expect(cinemaLabels.length).toBeGreaterThan(0);
  expect(cinemaLabels.every((label) => label.whiteSpace === 'nowrap' && label.height <= label.lineHeight * 1.25)).toBeTruthy();
});

test('mobile home compacts filters and keeps every facet reachable in the carousel', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile-'), 'This compact layout is intentionally mobile-only.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'load' });

  const advancedFilters = page.locator('[data-home-advanced-filters]');
  const carousel = page.locator('[data-home-filter-carousel]');
  const panels = page.locator('[data-home-filter-panel]');
  await expect(advancedFilters).not.toHaveAttribute('open', '');
  await expect(carousel).toBeHidden();
  await expect(panels).toHaveCount(6);
  await openAdvancedFilters(page);
  await expect(carousel).toBeVisible();

  const initialLayout = await carousel.evaluate((element) => {
    const node = element as HTMLElement;
    return {
      clientWidth: node.clientWidth,
      scrollWidth: node.scrollWidth,
      display: getComputedStyle(node).display,
      overflowX: getComputedStyle(node).overflowX,
    };
  });

  expect(initialLayout.scrollWidth).toBeLessThanOrEqual(initialLayout.clientWidth + 1);
  expect(initialLayout.display).toBe('grid');
  expect(initialLayout.overflowX).toBe('visible');

  const rails = carousel.locator('.home-platform-filter__chips, .home-genre-filter__chips');
  await expect(rails).toHaveCount(5);
  const editorialRail = carousel.locator('[data-home-filter-panel="editorial"] .home-genre-filter__chips');
  await expect(editorialRail.locator('[data-home-genre-chip]')).toHaveCount(5);
  await expect(editorialRail.locator('[data-home-genre-chip]').last()).toHaveText('De culto');
  const railLayouts = await rails.evaluateAll((elements) =>
    elements.map((element) => {
      const node = element as HTMLElement;
      const style = getComputedStyle(node);
      const chips = [...node.children].map((child) => (child as HTMLElement).getBoundingClientRect());
      return {
        clientWidth: node.clientWidth,
        scrollWidth: node.scrollWidth,
        clientHeight: node.clientHeight,
        scrollHeight: node.scrollHeight,
        touchAction: style.touchAction,
        snapType: style.scrollSnapType,
        oneLine: chips.length > 0 && Math.max(...chips.map((rect) => rect.bottom)) - Math.min(...chips.map((rect) => rect.top)) <= node.clientHeight + 1,
      };
    }),
  );

  expect(railLayouts.every((rail) => rail.scrollHeight <= rail.clientHeight + 1)).toBeTruthy();
  expect(railLayouts.every((rail) => rail.touchAction === 'auto' && /x|inline/.test(rail.snapType))).toBeTruthy();
  expect(railLayouts.every((rail) => rail.oneLine)).toBeTruthy();

  for (let index = 0; index < await rails.count(); index += 1) {
    const rail = rails.nth(index);
    await rail.evaluate((element) => {
      const node = element as HTMLElement;
      node.scrollTo({ left: node.scrollWidth, behavior: 'auto' });
    });
    await expect
      .poll(() => rail.evaluate((element) => {
        const node = element as HTMLElement;
        const lastChip = node.lastElementChild as HTMLElement | null;
        if (!lastChip) return false;
        const railBounds = node.getBoundingClientRect();
        const chipBounds = lastChip.getBoundingClientRect();
        return chipBounds.left >= railBounds.left - 1 && chipBounds.right <= railBounds.right + 1;
      }))
      .toBeTruthy();
  }

  const peopleCards = await page.locator('[data-home-people-grid] .home-people-showcase__card:not(.home-people-showcase__card--cta)').count();
  expect(peopleCards).toBeGreaterThan(0);
  await expect(page.locator('[data-home-people-grid] .home-people-showcase__card:visible')).toHaveCount(3);
  await expect(page.locator('.upcoming-release-list__item:visible')).toHaveCount(2);
  const upcomingCount = Math.min(4, GENERATED_UPCOMING_RELEASES.length);
  await expect(page.locator('.weekly-suggestion__queue-item:visible')).toHaveCount(upcomingCount);
  const upcomingNext = page.locator('[data-upcoming-suggestion-next]');
  const upcomingCounter = page.locator('[data-upcoming-suggestion-count]');
  if (upcomingCount === 1) {
    await expect(upcomingNext).toHaveCount(0);
  } else {
    await expect(upcomingCounter).toHaveText(`1 de ${upcomingCount}`);
    for (let index = 1; index <= upcomingCount; index++) {
      await upcomingNext.click();
      await expect(upcomingCounter).toHaveText(`${(index % upcomingCount) + 1} de ${upcomingCount}`);
    }
  }
  await expect(page.locator('.editorial-rankings')).toHaveCount(0);
  await expect(page.locator('.home-people-showcase__card--cta:visible')).toContainText('perfiles conectados');
  await expect(page.locator('.postometro-teaser__link').first()).toHaveJSProperty('offsetHeight', 48);
});

test('mobile keeps a dense active-filter combination inside the viewport', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile-'), 'This containment check is intentionally mobile-only.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'load' });

  const donationGate = page.getByRole('dialog', { name: /Ayudanos a mantener Cine Posta online/i });
  if (await donationGate.isVisible()) {
    await donationGate.getByRole('button', { name: /Ahora no, entrar al sitio/i }).click();
  }

  await page.getByRole('button', { name: /Nuevas y buenas/i }).click();
  await openAdvancedFilters(page);
  await page.getByRole('button', { name: /Filtrar por Netflix/i }).click();
  await page.getByRole('button', { name: /^Terror$/i }).click();
  await page.getByRole('button', { name: /^2020s$/i }).click();
  await page.locator('[data-home-sort]').selectOption('most-recommended');

  await page.locator('[data-home-advanced-filters] summary').click();
  await expect(page.locator('[data-home-advanced-active-filters]')).toBeVisible();
  const layout = await page.evaluate(() => {
    const active = document.querySelector<HTMLElement>('[data-home-active-filters]');
    const pills = [...document.querySelectorAll<HTMLElement>('[data-home-advanced-active-filter-list] button')];
    const viewport = window.innerWidth;
    return {
      fits: document.documentElement.scrollWidth <= viewport,
      activeFits: !active || (active.getBoundingClientRect().left >= -1 && active.getBoundingClientRect().right <= viewport + 1),
      pillsFit: pills.every((pill) => pill.getBoundingClientRect().left >= -1 && pill.getBoundingClientRect().right <= viewport + 1),
      pillCount: pills.length,
    };
  });

  expect(layout.fits).toBeTruthy();
  expect(layout.activeFits).toBeTruthy();
  expect(layout.pillsFit).toBeTruthy();
  expect(layout.pillCount).toBe(3);
});

test('mobile layout stays contained when the browser reports a desktop viewport', async ({ page }) => {
  await page.setViewportSize({ width: 980, height: 640 });
  await page.goto('/', { waitUntil: 'load' });

  const measurements = await page.evaluate(() => {
    const top = (selector: string) => document.querySelector<HTMLElement>(selector)?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
    return {
      contentFits: document.documentElement.scrollWidth <= window.innerWidth,
      catalogTop: top('[data-movie-search-grid]'),
      gameTop: top('[data-home-actor-game]'),
      agendaTop: top('[data-upcoming-2027-root]'),
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
    };
  });

  expect(measurements.contentFits).toBeTruthy();
  expect(measurements.document).toBeLessThanOrEqual(measurements.viewport + 1);
  expect(measurements.catalogTop).toBeLessThan(measurements.gameTop);
  expect(measurements.gameTop).toBeLessThan(measurements.agendaTop);
});

test('touch landscape keeps the mobile app shell contained', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile-'), 'This flow is intentionally touch-only.');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/', { waitUntil: 'load' });

  const measurements = await page.evaluate(() => ({
    contentFits: document.documentElement.scrollWidth <= window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
    navVisible: getComputedStyle(document.querySelector<HTMLElement>('.home-mobile-nav')!).display !== 'none',
    completeFlowVisible: ['.news-rail', '.weekly-suggestion'].every((selector) => {
      const element = document.querySelector<HTMLElement>(selector);
      return Boolean(element && getComputedStyle(element).display !== 'none');
    }),
  }));

  expect(measurements.contentFits).toBeTruthy();
  expect(measurements.documentWidth).toBeLessThanOrEqual(measurements.viewportWidth + 1);
  expect(measurements.navVisible).toBeTruthy();
  expect(measurements.completeFlowVisible).toBeTruthy();
});

test('desktop keeps the complete home while mobile-only reductions stay hidden', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('desktop-'), 'This regression is intentionally desktop-only.');
  await page.goto('/', { waitUntil: 'load' });
  await expect(page.locator('[data-home-people-grid] .home-people-showcase__card')).toHaveCount(11);
  await expect(page.locator('.upcoming-release-list__item')).toHaveCount(3);
  const upcomingCount = Math.min(5, GENERATED_UPCOMING_RELEASES.length);
  await expect(page.locator('.weekly-suggestion__queue-item')).toHaveCount(upcomingCount);
  const upcomingCounter = page.locator('[data-upcoming-suggestion-count]');
  if (upcomingCount === 1) await expect(upcomingCounter).toHaveCount(0);
  else await expect(upcomingCounter).toHaveText(`1 de ${upcomingCount}`);
  await expect(page.locator('.editorial-rankings')).toHaveCount(0);
  await expect(page.locator('.home-mobile-nav')).toBeHidden();
});
