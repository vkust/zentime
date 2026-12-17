import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const seriousViolations = async (page: Page) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();

  return results.violations
    .filter((violation) => violation.impact === 'critical' || violation.impact === 'serious')
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target.join(' ')),
    }));
};

const timerDisplay = (page: Page) =>
  page.locator('button[aria-label^="Изменить время таймера"]');

const scanAllStates = async (page: Page) => {
  const report: Record<string, unknown[]> = {};

  report.clock = await seriousViolations(page);

  await page.getByRole('button', { name: 'Таймер', exact: true }).click();
  report.timer = await seriousViolations(page);

  await timerDisplay(page).click();
  report.editing = await seriousViolations(page);
  await page.keyboard.press('Escape');

  await timerDisplay(page).click();
  const minutesInput = page.getByRole('textbox', { name: 'Минуты' });
  if (await minutesInput.count()) {
    await minutesInput.fill('0');
    await page.getByRole('textbox', { name: 'Секунды' }).fill('02');
  } else {
    const minutesWheel = page.getByRole('listbox', { name: 'Минуты' });
    await minutesWheel.focus();
    await page.keyboard.press('Home');
    const secondsWheel = page.getByRole('listbox', { name: 'Секунды' });
    await secondsWheel.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
  }
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
  await page.getByRole('button', { name: 'Запустить', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Время вышло', { timeout: 10_000 });
  report.finished = await seriousViolations(page);

  return report;
};

test('axe: десктоп — нет критичных и серьёзных нарушений', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  expect(await scanAllStates(page)).toEqual({ clock: [], timer: [], editing: [], finished: [] });
});

test.describe('мобильный (390×844)', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('axe: мобильный — нет критичных и серьёзных нарушений', async ({ page }) => {
    await page.goto('/');
    expect(await scanAllStates(page)).toEqual({ clock: [], timer: [], editing: [], finished: [] });
  });

  test('доступные имена и тап-таргеты не меньше 44×44', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('button', { name: 'Часы', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Таймер', exact: true })).toBeVisible();

    const checkTargets = async () => {
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('button')]
          .filter((button) => button.offsetWidth > 0 && button.offsetHeight > 0 && !button.disabled)
          .map((button) => {
            const rect = button.getBoundingClientRect();
            return {
              name: button.getAttribute('aria-label') || button.textContent?.trim() || '',
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            };
          })
          .filter((button) => button.width < 44 || button.height < 44),
      );
      expect(small).toEqual([]);
    };

    await checkTargets();

    await page.getByRole('button', { name: 'Таймер', exact: true }).click();
    await expect(timerDisplay(page)).toBeVisible();
    await checkTargets();

    await timerDisplay(page).click();
    await expect(page.getByRole('button', { name: 'Сохранить', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Отмена', exact: true })).toBeVisible();
    await checkTargets();

    const smallWheelItems = await page.evaluate(() =>
      [...document.querySelectorAll('[role="option"]')]
        .map((option) => {
          const rect = option.getBoundingClientRect();
          return { text: option.textContent?.trim() || '', width: Math.round(rect.width), height: Math.round(rect.height) };
        })
        .filter((option) => option.width < 44 || option.height < 44),
    );
    expect(smallWheelItems).toEqual([]);
  });

  test('сенсорный выбор времени: колесо прокрутки минут и секунд', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Таймер', exact: true }).click();
    await timerDisplay(page).click();

    const minutesWheel = page.getByRole('listbox', { name: 'Минуты' });
    const secondsWheel = page.getByRole('listbox', { name: 'Секунды' });
    await expect(minutesWheel).toBeVisible();
    await expect(secondsWheel).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveCount(0);

    const snap = await minutesWheel.evaluate((el) => getComputedStyle(el).scrollSnapType);
    expect(snap).toContain('y');

    const selectedOf = (wheel: typeof minutesWheel) =>
      wheel.locator('[role="option"][aria-selected="true"]');
    await expect(selectedOf(minutesWheel)).toHaveText('05');
    await expect(selectedOf(secondsWheel)).toHaveText('00');
    expect(await minutesWheel.evaluate((el) => Math.round(el.scrollTop))).toBe(5 * 48);

    // Прокрутка секундной колонки пальцем (touch-свайп через CDP)
    const box = await secondsWheel.boundingBox();
    expect(box).not.toBeNull();
    const client = await page.context().newCDPSession(page);
    const centerX = Math.round(box!.x + box!.width / 2);
    const centerY = Math.round(box!.y + box!.height / 2);
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: centerX, y: centerY, id: 1 }],
    });
    for (let step = 1; step <= 6; step += 1) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: centerX, y: centerY - step * 15, id: 1 }],
      });
      await page.waitForTimeout(16);
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    await expect(selectedOf(secondsWheel)).not.toHaveText('00');
    const afterGesture = await secondsWheel.evaluate((el) => ({
      selected: el.querySelector('[aria-selected="true"]')?.textContent?.trim(),
      scrollTop: el.scrollTop,
    }));
    // Снап остановил колонку ровно на элементе
    expect(Math.abs(afterGesture.scrollTop - Number(afterGesture.selected) * 48)).toBeLessThan(1);

    // Точный выбор с клавиатуры: 01:07
    await minutesWheel.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowDown');
    await secondsWheel.focus();
    await page.keyboard.press('Home');
    for (let i = 0; i < 7; i += 1) await page.keyboard.press('ArrowDown');
    await expect(selectedOf(minutesWheel)).toHaveText('01');
    await expect(selectedOf(secondsWheel)).toHaveText('07');

    await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await expect(timerDisplay(page)).toHaveText('01:07');

    // Повторное открытие показывает сохранённые значения и прокручивает к ним
    await timerDisplay(page).click();
    await expect(selectedOf(minutesWheel)).toHaveText('01');
    await expect(selectedOf(secondsWheel)).toHaveText('07');
    expect(await minutesWheel.evaluate((el) => Math.round(el.scrollTop))).toBe(1 * 48);
    expect(await secondsWheel.evaluate((el) => Math.round(el.scrollTop))).toBe(7 * 48);
  });
});

test.describe('узкий экран (320×568)', () => {
  test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });

  test('ряд корректировок помещается во viewport, нет горизонтальной прокрутки', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Таймер', exact: true }).click();

    const boxes = await page.evaluate(() =>
      [...document.querySelectorAll('button')]
        .filter((button) => button.offsetWidth > 0 && button.offsetHeight > 0)
        .map((button) => {
          const rect = button.getBoundingClientRect();
          return {
            name: button.getAttribute('aria-label') || button.textContent?.trim() || '',
            left: Math.round(rect.left),
            right: Math.round(rect.right),
          };
        }),
    );

    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) {
      expect(box.left, `${box.name} слева за экраном`).toBeGreaterThanOrEqual(0);
      expect(box.right, `${box.name} справа за экраном`).toBeLessThanOrEqual(320);
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
  });
});
