import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const ROUTES = [
  '/',
  '/projects/',
  '/projects/compasslink/',
  '/projects/cursorly/',
  '/projects/fairscore/',
  '/projects/orbit/',
  '/projects/smartwatch/',
  '/skills/',
  '/coding/',
  '/journey/',
  '/lab/',
  '/lab/compasslink-motion/',
  '/lab/cursorly-trackpad/',
  '/lab/orbit-migration/',
  '/lab/fairscore-explainability/',
  '/lab/engineering-workbench/',
  '/lab/smartwatch-replica/',
  '/contact/',
];

test.describe('Portfolio static routes & assets', () => {
  for (const route of ROUTES) {
    test(`loads and reloads ${route} with zero console/page errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });

      const res = await page.goto(route, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();

      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.locator('h1').first()).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test('serves 404 page with recovery links and downloadable resume PDF', async ({ request }) => {
    const notFound = await request.get('/nonexistent-route/');
    expect(notFound.status()).toBe(404);
    const body = await notFound.text();
    expect(body).toContain('Back to Home');

    const resume = await request.get('/assets/resume/Mohamed_Hashin_S_Resume.pdf');
    expect(resume.status()).toBe(200);
  });
});

test.describe('Responsive 320px/390px header, Skills placement & Workbench containment', () => {
  for (const width of [320, 390]) {
    test(`header buttons fit and no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/', { waitUntil: 'networkidle' });

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow).toBe(false);

      for (const id of ['#command-palette-trigger', '#theme-toggle', '#mobile-nav-toggle']) {
        const box = await page.locator(id).boundingBox();
        expect(box).not.toBeNull();
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width + 1);
      }

      const headerLinks = page.getByRole('group', { name: 'Social profiles and portfolio source' });
      const links = headerLinks.getByRole('link');
      await expect(links).toHaveCount(3);
      await expect(headerLinks.getByRole('link', { name: 'View portfolio source on GitHub' }))
        .toHaveAttribute('href', 'https://github.com/mhsatgit/mhsatgit.github.io');
      const nameBox = await page.locator('.brand-name').boundingBox();
      for (const link of await links.all()) {
        const box = await link.boundingBox();
        if (!nameBox || !box) throw new Error('Header name or link is missing.');
        expect(box.x).toBeGreaterThanOrEqual(nameBox.x + nameBox.width);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(box.y).toBeLessThanOrEqual(nameBox.y);
        expect(box.y + box.height).toBeGreaterThanOrEqual(nameBox.y + nameBox.height);
      }

      // Open mobile menu and dismiss with Escape restoring focus
      const toggle = page.locator('#mobile-nav-toggle');
      await toggle.click();
      await expect(page.locator('#mobile-nav-drawer')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('#mobile-nav-drawer')).toBeHidden();
      await expect(toggle).toBeFocused();
    });
  }

  test('mobile Skills places evidence directly below selected group and preserves focus', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/skills/', { waitUntil: 'networkidle' });

    const kotlinBtn = page.locator('[data-skill-id="kotlin"]');
    await kotlinBtn.click();
    await expect(kotlinBtn).toBeFocused();
    await expect(kotlinBtn).toHaveAttribute('aria-pressed', 'true');

    // Evidence panel must now live inside the Languages mobile slot (above Frontend group)
    const inLanguagesSlot = await page
      .locator('[data-mobile-slot="languages"] #skill-evidence-panel')
      .count();
    expect(inLanguagesSlot).toBe(1);
    await expect(page.locator('#skill-evidence-title')).toHaveText('Kotlin');
    await expect(page.locator('#skill-evidence-list')).toContainText('Cursorly');
    await expect(page.locator('#skill-evidence-list')).toContainText('CompassLink');

    const afterDir = path.resolve(process.cwd(), 'test-results/after');
    fs.mkdirSync(afterDir, { recursive: true });
    await page.screenshot({ path: path.join(afterDir, 'skills-mobile.png') });
  });

  test('Engineering Workbench contains code scroll within 320px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/lab/engineering-workbench/', { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);

    const afterDir = path.resolve(process.cwd(), 'test-results/after');
    fs.mkdirSync(afterDir, { recursive: true });
    await page.screenshot({ path: path.join(afterDir, 'workbench-320.png') });
  });

  test('CompassLink case study fits at 320px with long technical identifiers', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/projects/compasslink/', { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
  });
});

test.describe('Home SystemOverview state transitions, tooltips & visual captures', () => {
  test('the three-layer stack folds together and returns to its starting position', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const stack = page.locator('#hero-iso-stack');
    await expect(stack).toBeVisible();

    const positions = await stack.evaluate((element) => {
      const layers = Array.from(element.querySelectorAll('.iso-layer-bot, .iso-layer-mid, .iso-layer-top'));
      const animations = layers.flatMap((layer) => layer.getAnimations());
      animations.forEach((animation) => animation.pause());

      return [0, 2300, 4600].map((time) => {
        animations.forEach((animation) => { animation.currentTime = time; });
        return layers.map((layer) => layer.getBoundingClientRect().top);
      });
    });

    expect(positions[1][0] - positions[1][2]).toBeLessThan((positions[0][0] - positions[0][2]) / 3);
    expect(positions[2]).toEqual(positions[0]);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await stack.evaluate((element) => element.getAnimations({ subtree: true }).length)).toBe(0);
  });

  test('starts in About without Portrait slot label, switches previews, and keeps desktop geometry stable', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const panel = page.locator('#system-overview-panel');
    await expect(page.getByRole('link', { name: 'Explore rating history' })).toHaveAttribute('href', '/coding/');
    await expect(page.getByRole('link', { name: 'View LeetCode profile' }))
      .toHaveAttribute('href', 'https://leetcode.com/u/mohamed_hashin_s/');
    await expect(panel).not.toContainText('Portrait slot');
    await expect(page.locator('#overview-about-view')).toBeVisible();
    await expect(page.locator('.brand-avatar')).toHaveJSProperty('complete', true);
    await expect(page.locator('.portrait-img')).toHaveJSProperty('complete', true);
    const portraitNatWidth = await page.locator('.portrait-img').evaluate((img: HTMLImageElement) => img.naturalWidth);
    expect(portraitNatWidth).toBeGreaterThan(0);

    const aboutBox = await panel.boundingBox();
    expect(aboutBox).not.toBeNull();

    const afterDir = path.resolve(process.cwd(), 'test-results/after');
    fs.mkdirSync(afterDir, { recursive: true });
    await page.screenshot({ path: path.join(afterDir, 'home-about-portrait.png') });

    // Activate CompassLink preview via keyboard Space/Enter
    const compassBtn = page.locator('[data-preview-btn="compasslink"]');
    await compassBtn.focus();
    // Tooltip shows promptly on keyboard focus and closes on Escape
    await expect(page.locator('#site-tooltip')).toBeHidden(); // button has text, check icon-btn tooltip
    const githubBtn = page.locator('[data-featured-card="compasslink"] a[data-tooltip]').first();
    await githubBtn.focus();
    await expect(page.locator('#site-tooltip')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#site-tooltip')).toBeHidden();

    await compassBtn.click();
    await expect(compassBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#overview-project-title')).toHaveText('CompassLink');
    await expect(page.locator('#home-compass-canvas')).toBeVisible();

    const compassBox = await panel.boundingBox();
    expect(Math.abs((compassBox?.width ?? 0) - (aboutBox?.width ?? 0))).toBeLessThanOrEqual(2);
    expect(Math.abs((compassBox?.height ?? 0) - (aboutBox?.height ?? 0))).toBeLessThanOrEqual(2);

    // Project preview panel supports internal scroll to view full content
    const overflowY = await page
      .locator('#overview-project-view')
      .evaluate((el) => window.getComputedStyle(el).overflowY);
    expect(['auto', 'scroll']).toContain(overflowY);
    await page.screenshot({ path: path.join(afterDir, 'home-compasslink-scroll.png') });

    // Quick switch to Cursorly and FairScore
    await page.locator('[data-preview-btn="cursorly"]').click();
    await expect(page.locator('#overview-project-title')).toHaveText('Cursorly');
    await page.locator('[data-preview-btn="fairscore"]').click();
    await expect(page.locator('#overview-project-title')).toHaveText('FairScore');

    // Back to About restores default state & focus
    await page.locator('#overview-back-btn').click();
    await expect(page.locator('#overview-about-view')).toBeVisible();
    await expect(page.locator('[data-preview-btn="fairscore"]')).toBeFocused();
  });

  test('mobile Home compacts secondary overview details behind Show details & supports light theme + command palette', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const afterDir = path.resolve(process.cwd(), 'test-results/after');
    fs.mkdirSync(afterDir, { recursive: true });
    await page.screenshot({ path: path.join(afterDir, 'home-mobile-390.png') });

    await page.locator('[data-preview-btn="compasslink"]').click();
    const toggleDetails = page.locator('#overview-details-toggle');
    await expect(toggleDetails).toBeVisible();
    await expect(toggleDetails).toHaveAttribute('aria-expanded', 'false');
    await toggleDetails.click();
    await expect(toggleDetails).toHaveAttribute('aria-expanded', 'true');

    // Theme persistence & light theme capture
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('#theme-toggle').click();
    await page.waitForTimeout(220);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.screenshot({ path: path.join(afterDir, 'home-light.png') });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.locator('#theme-toggle').click();

    // Command palette open/search/close
    const searchBtn = page.locator('#command-palette-trigger');
    await searchBtn.click();
    await expect(page.locator('#command-palette-input')).toBeFocused();
    await page.locator('#command-palette-input').fill('Cursorly');
    await expect(page.locator('#command-palette-results a').first()).toContainText('Cursorly');
    await page.keyboard.press('Escape');
    await expect(searchBtn).toBeFocused();
  });
});

test.describe('Projects, Coding, Lab captures & simulators', () => {
  test('shows a continuous LeetCode rating line after the animation', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/coding/');

    const trace = page.locator('.rating-trace');
    await trace.evaluate((line) => line.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect.poll(() => trace.evaluate((line: SVGPolylineElement) => {
      const transform = line.getScreenCTM();
      if (!transform) throw new Error('The rating line must be rendered.');

      const missingSegments = [];
      for (let index = 1; index < line.points.numberOfItems; index++) {
        const start = line.points.getItem(index - 1);
        const end = line.points.getItem(index);
        const midpoint = new DOMPoint((start.x + end.x) / 2, (start.y + end.y) / 2).matrixTransform(transform);
        if (!document.elementsFromPoint(midpoint.x, midpoint.y).includes(line)) missingSegments.push(index);
      }
      return missingSegments;
    })).toEqual([]);
  });

  test('captures Projects, Coding, Lab index, and running ORBIT Lab screenshots', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const afterDir = path.resolve(process.cwd(), 'test-results/after');
    fs.mkdirSync(afterDir, { recursive: true });

    await page.goto('/projects/', { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(afterDir, 'projects-desktop.png') });

    await page.goto('/projects/cursorly/', { waitUntil: 'networkidle' });
    await expect(page.locator('img[src*="web-trackpad-landscape"]')).toHaveCount(0);
    const cursorlyLead = page.locator('.case-lead-media--mobile');
    await expect(cursorlyLead).toBeVisible();
    const leadBox = await cursorlyLead.boundingBox();
    expect(leadBox?.width ?? 999).toBeLessThanOrEqual(280);
    await page.screenshot({ path: path.join(afterDir, 'cursorly-case-study.png') });

    await page.goto('/journey/', { waitUntil: 'networkidle' });
    const orbitThumb = page.locator('.timeline-spotlight .timeline-media');
    const orbitBox = await orbitThumb.boundingBox();
    expect(orbitBox?.width ?? 999).toBeLessThanOrEqual(280);
    await page.screenshot({ path: path.join(afterDir, 'journey-desktop.png') });

    await page.goto('/coding/', { waitUntil: 'networkidle' });
    await expect(page.getByRole('link', { name: 'View @mohamed_hashin_s on LeetCode' }))
      .toHaveAttribute('href', 'https://leetcode.com/u/mohamed_hashin_s/');
    await expect(page.locator('.coding-rating-value')).toHaveText(/^\d[\d,]+$/);
    const contest = page.getByRole('slider', { name: 'Contest' });
    const latest = await contest.getAttribute('aria-valuetext');
    await contest.press('Home');
    await expect(page.locator('[data-contest-position]')).toHaveText(/^1 \/ \d+$/);
    await expect(contest).not.toHaveAttribute('aria-valuetext', latest ?? '');
    await contest.press('End');
    await expect(contest).toHaveAttribute('aria-valuetext', latest ?? '');
    await page.getByText('View all contest results').click();
    await expect(page.getByRole('table')).toBeVisible();
    await page.getByText('View all contest results').click();
    await page.screenshot({ path: path.join(afterDir, 'coding-desktop.png') });

    await page.goto('/lab/', { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(afterDir, 'lab-desktop.png') });

    // CompassLink Lab
    await page.goto('/lab/compasslink-motion/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Roll 45°' }).click();
    await expect(page.locator('#lab-tile-roll')).toHaveClass(/is-highlighted-tile/);
    await page.locator('#lab-compass-yaw').fill('90');
    await page.locator('#lab-compass-yaw').dispatchEvent('input');
    await expect(page.locator('#lab-tile-yaw')).toHaveClass(/is-highlighted-tile/);
    await page.locator('#lab-compass-reset').click();
    await expect(page.locator('#lab-read-heading')).toHaveText('169.5°');

    // Cursorly Lab
    await page.goto('/lab/cursorly-trackpad/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Stable' }).click();
    await expect(page.locator('#lab-cursorly-cutoff-val')).toHaveText('0.4 Hz');
    await page.locator('[data-lab-transport="ADB Kernel"]').click();
    await expect(page.locator('#lab-cursorly-transport')).toHaveText('ADB Kernel');
    await page.locator('[data-nudge="0.08,0"]').click();
    await page.locator('#lab-cursorly-reset').click();
    await expect(page.locator('#lab-cursorly-transport')).toHaveText('WebSocket');

    // ORBIT Lab + capture running state
    await page.goto('/lab/orbit-migration/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'High WAN delay' }).click();
    await expect(page.locator('#lab-orbit-p95-label')).toHaveText('Modeled p95');
    await expect(page.locator('#lab-orbit-reason')).toContainText('WAN netem latency');
    await page.locator('#lab-orbit-load').fill('750');
    await page.locator('#lab-orbit-load').dispatchEvent('input');
    await expect(page.locator('#lab-orbit-placement')).toHaveText('edge-chennai');
    await page.screenshot({ path: path.join(afterDir, 'lab-orbit-running.png') });
    await page.locator('#lab-orbit-reset').click();
    await expect(page.locator('#lab-orbit-placement')).toHaveText('core-1');
    await page.locator('[data-lab-orbit-step="1"]').click();
    await expect(page.locator('#lab-orbit-p95-label')).toHaveText('Recorded p95');

    // FairScore Lab
    await page.goto('/lab/fairscore-explainability/', { waitUntil: 'networkidle' });
    await page.locator('[data-lab-fs-preset="elevated"]').click();
    await expect(page.locator('#lab-fs-credits')).toHaveValue('3');
    const baselineRisk = await page.locator('#lab-fs-baseline-risk').textContent();
    await expect(page.locator('#lab-fs-mitigated-risk')).not.toHaveText(baselineRisk ?? '');
    const elevatedRisk = await page.locator('#lab-fs-risk-val').textContent();
    await page.locator('#lab-fs-reset').click();
    expect(elevatedRisk).not.toEqual(await page.locator('#lab-fs-risk-val').textContent());

    await page.goto('/lab/engineering-workbench/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'FairScore' }).click();
    await page.getByRole('button', { name: 'Check direction' }).click();
    await expect(page.locator('.wb-code-line.is-highlighted').first()).toContainText('_semantic_impact');
    const codeRows = page.locator('.wb-code-line');
    const firstRow = await codeRows.first().boundingBox();
    const secondRow = await codeRows.nth(1).boundingBox();
    expect(secondRow?.y ?? 0).toBeGreaterThan(firstRow?.y ?? 0);
    await expect(page.locator('#lab-wb-repo')).toHaveAttribute('href', 'https://github.com/mhsatgit/fairscore');

    // Smartwatch Lab
    await page.goto('/lab/smartwatch-replica/', { waitUntil: 'networkidle' });
    await page.locator('#lab-watch-next').click();
    await expect(page.locator('#lab-watch-caption')).toContainText('Drawer');
    await page.locator('#lab-watch-display').press('ArrowRight');
    await expect(page.locator('#lab-watch-name')).toHaveText('Activity');
  });
});

test.describe('Cursorly phone trackpad', () => {
  test('mouse dragging drives the monitor cursor while hover leaves it in place', async ({ page }) => {
    await page.goto('/lab/cursorly-trackpad/');
    const phone = page.locator('#lab-cursorly-surface');
    const display = page.locator('#lab-cursorly-display');
    const pointer = display.locator('#lab-cursorly-pointer');
    await phone.scrollIntoViewIfNeeded();
    const box = await phone.boundingBox();
    if (!box) throw new Error('Phone trackpad is not visible.');
    const getCursorX = () => pointer.evaluate((el) => parseFloat(el.style.left));
    const startX = box.x + box.width / 4;
    const startY = box.y + box.height / 2;

    await phone.hover({ position: { x: 12, y: 12 } });
    expect(await getCursorX()).toBe(50);
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await expect(phone).toHaveClass(/is-dragging/);
    await page.mouse.move(startX + box.width / 3, startY + 12, { steps: 5 });
    await expect.poll(getCursorX).toBeGreaterThan(55);
    await page.mouse.up();
    await expect(phone).not.toHaveClass(/is-dragging/);
    expect(await phone.boundingBox()).toEqual(box);

    await page.locator('#lab-cursorly-reset').click();
    await expect.poll(getCursorX).toBe(50);
  });

  test('touch drag stays captured past the phone edge and does not scroll the page', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    try {
      await page.goto('/lab/cursorly-trackpad/');
      const phone = page.locator('#lab-cursorly-surface');
      const display = page.locator('#lab-cursorly-display');
      const pointer = display.locator('#lab-cursorly-pointer');
      await phone.scrollIntoViewIfNeeded();
      const box = await phone.boundingBox();
      if (!box) throw new Error('Phone trackpad is not visible.');
      const initialScroll = await page.evaluate(() => window.scrollY);
      const touch = await page.context().newCDPSession(page);
      const start = { x: box.x + box.width / 3, y: box.y + box.height / 3 };

      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
      await expect(phone).toHaveClass(/is-dragging/);
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: box.x + box.width + 20, y: start.y + 55 }],
      });

      await expect.poll(() => pointer.evaluate((el) => parseFloat(el.style.left))).toBeGreaterThan(65);
      await expect(phone).toHaveClass(/is-dragging/);
      expect(await page.evaluate(() => window.scrollY)).toBe(initialScroll);
      expect(await phone.boundingBox()).toEqual(box);
      expect(await pointer.evaluate((el) => {
        const cursor = el.getBoundingClientRect();
        const screen = el.closest('#lab-cursorly-display')!.getBoundingClientRect();
        return cursor.left >= screen.left && cursor.right <= screen.right
          && cursor.top >= screen.top && cursor.bottom <= screen.bottom;
      })).toBe(true);

      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect(phone).not.toHaveClass(/is-dragging/);
    } finally {
      await page.close();
    }
  });
});

test.describe('Cursor-following surface glow', () => {
  test('tracks the mouse over coding cards without shifting their layout', async ({ page }) => {
    await page.goto('/coding/');
    const card = page.locator('.coding-stat-card').first();
    const glow = page.locator('#portfolio-hover-glow');
    const original = await card.boundingBox();

    await card.hover({ position: { x: 12, y: 8 } });
    await expect(glow).toHaveClass(/is-visible/);
    await expect.poll(() => glow.evaluate((el) =>
      parseFloat(el.style.getPropertyValue('--glow-x')),
    )).toBeCloseTo(13, 0);

    await card.hover({ position: { x: 70, y: 8 } });
    await expect.poll(() => glow.evaluate((el) =>
      parseFloat(el.style.getPropertyValue('--glow-x')),
    )).toBeCloseTo(71, 0);
    expect(await card.boundingBox()).toEqual(original);
    await page.mouse.move(2, 2);
    await expect(glow).not.toHaveClass(/is-visible/);
  });

  test('lights up the Journey screenshot corner and keeps the image pixels unchanged', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/journey/');
    const frame = page.locator('.timeline-media');
    const picture = frame.locator('img');
    const glow = page.locator('#portfolio-hover-glow');
    await picture.scrollIntoViewIfNeeded();
    await picture.evaluate((image: HTMLImageElement) => image.decode());
    const before = await picture.screenshot();
    const bounds = await frame.boundingBox();
    if (!bounds) throw new Error('Journey screenshot frame is not visible.');
    const clip = { x: Math.round(bounds.x + 10), y: Math.floor(bounds.y - 8), width: 58, height: 8 };
    const unlitEdge = await page.screenshot({ clip });

    await picture.hover({ position: { x: 14, y: 7 } });
    await expect(glow).toHaveClass(/is-visible/);
    await expect(glow).toHaveCSS('opacity', '1');
    expect((await glow.boundingBox())?.width).toBe(bounds.width);
    expect((await page.screenshot({ clip })).equals(unlitEdge)).toBe(false);
    expect((await picture.screenshot()).equals(before)).toBe(true);

    await page.locator('#credentials .stat-tile').first().hover();
    await expect(glow).toHaveClass(/is-visible/);
    await expect.poll(async () => (await glow.boundingBox())?.width).not.toBe(bounds.width);
  });

  test('does not leave a hover glow after a tap on a touch-only screen', async ({ browser }) => {
    const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    try {
      await page.goto('/coding/');
      await page.locator('.coding-stat-card').first().tap();
      await expect(page.locator('#portfolio-hover-glow')).not.toHaveClass(/is-visible/);
    } finally {
      await page.close();
    }
  });
});

test.describe('Shared control feedback', () => {
  test('header links show a red press and still work as links', async ({ page }) => {
    await page.goto('/');
    const socials = page.getByRole('group', { name: 'Social profiles and portfolio source' });
    const github = socials.getByRole('link', { name: 'Open GitHub profile' });
    const linkedin = socials.getByRole('link', { name: 'Open LinkedIn profile' });
    await expect(github).toHaveAttribute('href', 'https://github.com/mhsatgit');
    await expect(linkedin).toHaveAttribute('href', 'https://linkedin.com/in/mohamed-hashin-s-569151384');
    await expect(github).toHaveAttribute('target', '_blank');
    await expect(linkedin).toHaveAttribute('target', '_blank');

    await github.hover();
    await expect(github).not.toHaveCSS('box-shadow', 'none');
    await page.mouse.down();
    await expect(github).toHaveCSS('background-color', 'rgb(185, 28, 28)');
    await page.mouse.move(1, 100);
    await page.mouse.up();

    const projects = page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Projects' });
    await projects.hover();
    await page.mouse.down();
    await expect(projects).toHaveCSS('background-color', 'rgb(185, 28, 28)');
    await page.mouse.up();
    await expect(page).toHaveURL(/\/projects\/$/);
  });

  test('light-mode header keeps hover, press and release visually distinct', async ({ page }) => {
    await page.goto('/');
    await page.locator('#theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    const nav = page.getByRole('navigation', { name: 'Primary navigation' });

    for (const name of ['Home', 'Projects']) {
      const link = nav.getByRole('link', { name, exact: true });
      await link.hover();
      const restingBackground = await link.evaluate((element) => getComputedStyle(element).backgroundColor);
      await page.mouse.down();
      await expect(link).toHaveCSS('background-color', 'rgb(185, 28, 28)');
      await expect(link).toHaveCSS('color', 'rgb(255, 255, 255)');
      // Keep this document open so the post-click flash and its cleanup can be observed.
      await page.evaluate(() => window.addEventListener('click', (event) => event.preventDefault(), { capture: true, once: true }));
      await page.mouse.up();
      await expect(link).toHaveClass(/is-press-flashing/);
      await expect(link).toHaveCSS('background-color', 'rgb(185, 28, 28)');
      await expect(link).not.toHaveClass(/is-press-flashing/);
      expect(await link.evaluate((element) => ({
        background: getComputedStyle(element).backgroundColor,
        shadow: getComputedStyle(element).boxShadow,
      }))).toEqual({ background: restingBackground, shadow: 'none' });
    }
  });

  test('filter hover waits briefly while a press gives immediate red feedback', async ({ page }) => {
    await page.goto('/projects/');
    const systems = page.getByRole('button', { name: 'Systems', exact: true });
    await systems.hover();
    await expect(systems).toHaveCSS('transition-delay', '0.08s');
    await page.mouse.down();
    await expect(systems).toHaveCSS('transition-delay', '0s');
    await expect(systems).toHaveCSS('background-color', 'rgb(185, 28, 28)');
    await expect(systems).toHaveCSS('box-shadow', /rgb\(239, 68, 68\)/);
    await page.mouse.up();
    await expect(systems).toHaveAttribute('aria-pressed', 'true');
    await expect(systems).not.toHaveClass(/is-press-flashing/);
    await expect(systems).not.toHaveCSS('background-color', 'rgb(185, 28, 28)');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(systems).toHaveCSS('transition-delay', /^(0s, )*0s$/);
  });

  test('System Overview badges glow green in dark and light themes', async ({ page }) => {
    await page.goto('/');
    const badges = page.locator('#system-overview-panel .about-meta-chip');
    await expect(badges).toHaveText([
      'B.E. Computer Science and Engineering', 'CGPA 9.03', 'VIT Parallax Runner-Up',
    ]);
    for (const badge of await badges.all()) {
      await expect(badge).toHaveCSS('color', 'rgb(34, 197, 94)');
      await expect(badge).not.toHaveCSS('box-shadow', 'none');
    }
    await page.locator('#theme-toggle').click();
    for (const badge of await badges.all()) {
      await expect(badge).toHaveCSS('color', 'rgb(22, 101, 52)');
      await expect(badge).not.toHaveCSS('box-shadow', 'none');
    }
  });
});

test.describe('Accessibility audit (WCAG 2.2 AA)', () => {
  const auditRoutes = ROUTES.filter((route) => !route.startsWith('/projects/') || route === '/projects/');
  for (const route of auditRoutes) {
    test(`axe-core passes on ${route} in dark and light themes`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' });
      const darkResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(darkResults.violations).toEqual([]);

      await page.locator('#theme-toggle').click();
      await page.waitForTimeout(220);
      const lightResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(lightResults.violations).toEqual([]);
    });
  }
});
