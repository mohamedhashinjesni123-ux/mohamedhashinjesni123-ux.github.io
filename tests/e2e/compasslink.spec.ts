import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const route = '/lab/compasslink-motion/';

test('phone drag and each slider rotate both models together until reset', async ({ page }) => {
  await page.goto(route);
  const models = page.locator('.cl-model');
  // Perspective differs by screen size, but the 3x3 rotation matrices must match.
  const rotations = () => models.evaluateAll((elements) => elements.map((el) => {
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return [m.m11, m.m12, m.m13, m.m21, m.m22, m.m23, m.m31, m.m32, m.m33];
  }));
  const initial = await rotations();
  expect(initial).toHaveLength(2);
  expect(initial[0]).toEqual(initial[1]);
  await page.getByRole('button', { name: 'Reset' }).click();
  const phone = page.locator('.cl-drag');
  await phone.scrollIntoViewIfNeeded();
  const box = (await phone.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 70, y - 40, { steps: 6 });
  await page.mouse.up();
  let [mobile, pc] = await rotations();
  expect(mobile).not.toEqual(initial[0]);
  expect(pc).toEqual(mobile);
  for (const axis of ['pitch', 'roll', 'yaw']) {
    const before = mobile;
    const input = page.locator('#lab-compass-' + axis);
    await input.press('ArrowRight');
    await expect(page.locator('#lab-read-' + axis)).toHaveText(await input.inputValue() + '°');
    [mobile, pc] = await rotations();
    expect(mobile).not.toEqual(before);
    expect(pc).toEqual(mobile);
  }
  await page.getByRole('button', { name: 'Reset' }).click();
  expect(await rotations()).toEqual(initial);
});

test('controller moves, dashes, centers and releases held directions on mode change', async ({ page }) => {
  await page.goto(route);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('Controller').click();
  const ship = page.getByRole('img', { name: 'Spacecraft' });
  const status = page.locator('.cl-readback');
  const initial = (await ship.boundingBox())!;
  await button('Move right').click();
  await expect.poll(async () => (await ship.boundingBox())!.x).toBeGreaterThan(initial.x);
  await button('A · Dash').click();
  await expect(status).toContainText('Dash · X 75');
  await button('B · Center').click();
  await expect(status).toContainText('Center · X 50 Y 50');
  await page.keyboard.down('ArrowUp');
  await expect.poll(async () => parseFloat(await ship.evaluate(el => el.style.top))).toBeLessThan(45);
  await button('Orientation').click();
  await page.keyboard.up('ArrowUp');
  const stopped = await status.textContent();
  await button('Controller').click();
  await expect(button('Move up')).not.toHaveClass(/is-held/);
  await expect(status).toHaveText(stopped!);
  await button('Reset').click();
  await expect(status).toContainText('Ready · X 50 Y 50');
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') await page.locator('#theme-toggle').click();
    const audit = await new AxeBuilder({ page }).include('.compass-lab')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(audit.violations).toEqual([]);
  }
});

test.describe('narrow phone layout', () => {
  test.use({ viewport: { width: 320, height: 820 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  test('both devices fit and touch controls send one command per tap', async ({ page }) => {
    await page.goto(route);
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(await fits()).toBe(true);
    const phone = page.locator('.cl-drag');
    await page.locator('.compass-lab').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const bounds = (await phone.boundingBox())!;
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    const scroll = await page.evaluate(() => window.scrollY);
    const touch = await page.context().newCDPSession(page);
    const yaw = page.locator('#lab-read-yaw');
    const initialYaw = await yaw.innerText();
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 10; i++) {
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{ x: x + 6 * i, y: y - 4 * i }],
      });
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.detach();
    await expect(yaw).not.toHaveText(initialYaw);
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
    const controller = page.getByRole('button', { name: 'Controller', exact: true });
    await controller.tap();
    await expect(controller).toHaveAttribute('aria-pressed', 'true');
    const box = (await page.locator('.cl-pad').boundingBox())!;
    expect(box.width).toBeGreaterThan(box.height);
    expect(await fits()).toBe(true);
    await page.getByRole('button', { name: 'Move left' }).tap();
    await expect(page.locator('.cl-readback')).toHaveText('Left · X 45 Y 50');
    await page.getByRole('button', { name: 'A · Dash' }).tap();
    await expect(page.locator('.cl-readback')).toHaveText('Dash · X 25 Y 50');
  });
});
