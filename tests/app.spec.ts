import { test, expect, type Page } from '@playwright/test';

const timerDisplay = (page: Page) =>
  page.locator('button[aria-label^="Изменить время таймера"]');

const openTimer = async (page: Page) => {
  await page.getByRole('button', { name: 'Таймер', exact: true }).click();
};

const openClock = async (page: Page) => {
  await page.getByRole('button', { name: 'Часы', exact: true }).click();
};

const selectedOption = (page: Page, label: 'Минуты' | 'Секунды') =>
  page.getByRole('listbox', { name: label }).locator('[role="option"][aria-selected="true"]');

const setWheelValue = async (page: Page, label: 'Минуты' | 'Секунды', value: number) => {
  const wheel = page.getByRole('listbox', { name: label });
  await wheel.focus();
  await page.keyboard.press('Home');
  for (let i = 0; i < Math.floor(value / 10); i += 1) {
    await page.keyboard.press('PageDown');
  }
  for (let i = 0; i < value % 10; i += 1) {
    await page.keyboard.press('ArrowDown');
  }
};

const setTime = async (page: Page, minutes: number, seconds: number) => {
  await timerDisplay(page).click();
  await setWheelValue(page, 'Минуты', minutes);
  await setWheelValue(page, 'Секунды', seconds);
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
};

test.describe('ZenTime', () => {
  test('часы: время, тема и отсутствие внешних запросов', async ({ page }) => {
    const errors: string[] = [];
    const external: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('request', (request) => {
      const url = request.url();
      if (!url.startsWith('http://127.0.0.1:4179') && !url.startsWith('data:') && !url.startsWith('blob:')) {
        external.push(url);
      }
    });

    await page.goto('/');
    const heading = page.locator('h1').first();
    await expect(heading).toHaveText(/^\d{2}:\d{2}:\d{2}$/);
    const before = await heading.textContent();
    await page.waitForTimeout(1150);
    await expect(heading).not.toHaveText(before ?? '');

    await expect(page.locator('p').filter({ hasText: String(new Date().getFullYear()) })).toBeVisible();
    await expect(page).toHaveTitle('ZenTime — Часы');

    const themeButton = page.getByRole('button', { name: /^Сменить тему часов/ });
    await expect(themeButton).toHaveAttribute('title', 'Тема: Aurora');
    for (const expected of ['Тема: Neon', 'Тема: Sunset', 'Тема: Zen', 'Тема: Aurora']) {
      await themeButton.click();
      await expect(themeButton).toHaveAttribute('title', expected);
    }

    await themeButton.click(); // Neon
    await themeButton.click(); // Sunset
    await expect(themeButton).toHaveAttribute('title', 'Тема: Sunset');
    await page.reload();
    await expect(page.getByRole('button', { name: /^Сменить тему часов/ })).toHaveAttribute(
      'title',
      'Тема: Sunset',
    );

    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });

  test('таймер: корректировки, колесо, запуск, пауза и сброс', async ({ page }) => {
    await page.goto('/');
    await openTimer(page);
    await expect(timerDisplay(page)).toHaveText('05:00');
    await expect(page).toHaveTitle('ZenTime — Таймер');

    await page.getByRole('button', { name: 'Минус одна минута' }).click();
    await expect(timerDisplay(page)).toHaveText('04:00');
    await page.getByRole('button', { name: 'Минус десять секунд' }).click();
    await expect(timerDisplay(page)).toHaveText('03:50');
    await page.getByRole('button', { name: 'Плюс десять секунд' }).click();
    await expect(timerDisplay(page)).toHaveText('04:00');
    await page.getByRole('button', { name: 'Плюс одна минута' }).click();
    await expect(timerDisplay(page)).toHaveText('05:00');

    // Редактирование колесом: границы и сохранение по Enter
    await timerDisplay(page).click();
    await expect(page.getByRole('listbox', { name: 'Минуты' })).toBeFocused();
    await setWheelValue(page, 'Минуты', 99);
    await setWheelValue(page, 'Секунды', 59);
    await expect(selectedOption(page, 'Секунды')).toHaveText('59');
    await page.keyboard.press('Enter');
    await expect(timerDisplay(page)).toHaveText('99:59');

    // Escape отменяет изменения
    await timerDisplay(page).click();
    await page.getByRole('listbox', { name: 'Минуты' }).focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Escape');
    await expect(timerDisplay(page)).toHaveText('99:59');
    await expect(page.getByRole('listbox')).toHaveCount(0);

    // Запуск, пауза, сброс
    await setTime(page, 0, 30);
    await page.getByRole('button', { name: 'Запустить', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Поставить на паузу' })).toBeVisible();
    await page.waitForTimeout(1250);
    const afterWait = (await timerDisplay(page).textContent()) ?? '';
    const [minutes, seconds] = afterWait.split(':').map(Number);
    const remainingSeconds = minutes * 60 + seconds;
    expect(remainingSeconds).toBeGreaterThan(0);
    expect(remainingSeconds).toBeLessThan(30);

    await page.getByRole('button', { name: 'Поставить на паузу' }).click();
    const paused = await timerDisplay(page).textContent();
    await page.waitForTimeout(1200);
    await expect(timerDisplay(page)).toHaveText(paused ?? '');

    await page.getByRole('button', { name: 'Сбросить таймер' }).click();
    await expect(timerDisplay(page)).toHaveText('00:30');

    // Сброс во время работы останавливает таймер
    await page.getByRole('button', { name: 'Запустить', exact: true }).click();
    await page.waitForTimeout(200);
    await page.getByRole('button', { name: 'Сбросить таймер' }).click();
    await expect(page.getByRole('button', { name: 'Запустить', exact: true })).toBeVisible();
    await expect(timerDisplay(page)).toHaveText('00:30');
  });

  test('десктоп: выбор времени колесом мыши', async ({ page }) => {
    await page.goto('/');
    await openTimer(page);
    await timerDisplay(page).click();

    const minutesWheel = page.getByRole('listbox', { name: 'Минуты' });
    const secondsWheel = page.getByRole('listbox', { name: 'Секунды' });
    await expect(minutesWheel).toBeVisible();
    await expect(secondsWheel).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(selectedOption(page, 'Минуты')).toHaveText('05');
    await expect(selectedOption(page, 'Секунды')).toHaveText('00');

    const secondsBox = await secondsWheel.boundingBox();
    expect(secondsBox).not.toBeNull();
    await page.mouse.move(
      secondsBox!.x + secondsBox!.width / 2,
      secondsBox!.y + secondsBox!.height / 2,
    );

    // Один щелчок колеса — ровно один шаг
    await page.mouse.wheel(0, 100);
    await expect(selectedOption(page, 'Секунды')).toHaveText('01');
    await page.mouse.wheel(0, 100);
    await expect(selectedOption(page, 'Секунды')).toHaveText('02');

    // Прокрутка вверх уменьшает значение, ниже нуля не уходит
    await page.mouse.wheel(0, -100);
    await expect(selectedOption(page, 'Секунды')).toHaveText('01');
    await page.mouse.wheel(0, -100);
    await expect(selectedOption(page, 'Секунды')).toHaveText('00');
    await page.mouse.wheel(0, -100);
    await expect(selectedOption(page, 'Секунды')).toHaveText('00');

    // Минуты листаются колесом и снапаются на выбранном элементе
    const minutesBox = await minutesWheel.boundingBox();
    expect(minutesBox).not.toBeNull();
    await page.mouse.move(
      minutesBox!.x + minutesBox!.width / 2,
      minutesBox!.y + minutesBox!.height / 2,
    );
    await page.mouse.wheel(0, 100);
    await expect(selectedOption(page, 'Минуты')).toHaveText('06');
    await page.mouse.wheel(0, 100);
    await expect(selectedOption(page, 'Минуты')).toHaveText('07');
    const scrollTop = await minutesWheel.evaluate((el) => el.scrollTop);
    expect(Math.abs(scrollTop - 7 * 48)).toBeLessThan(1);

    // Трекпад присылает маленькие дельты — они накапливаются до шага
    const secondsSmall = await secondsWheel.evaluate((el) => el.scrollTop);
    expect(secondsSmall).toBeLessThan(1);
    for (let i = 0; i < 3; i += 1) {
      await page.mouse.move(
        secondsBox!.x + secondsBox!.width / 2,
        secondsBox!.y + secondsBox!.height / 2,
      );
      await page.mouse.wheel(0, 15);
    }
    await expect(selectedOption(page, 'Секунды')).toHaveText('01');

    await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await expect(timerDisplay(page)).toHaveText('07:01');
  });

  test('таймер продолжает идти при переключении вкладок, показывает индикатор', async ({ page }) => {
    await page.goto('/');
    await openTimer(page);
    await setTime(page, 0, 30);
    await page.getByRole('button', { name: 'Запустить', exact: true }).click();
    await expect(page).toHaveTitle(/^\d{2}:\d{2} — ZenTime — Таймер$/);

    await openClock(page);
    const badge = page.getByRole('button', { name: /^Таймер: осталось \d{2}:\d{2}\. Открыть таймер$/ });
    await expect(badge).toBeVisible();
    await page.waitForTimeout(1100);
    await expect(badge).toBeVisible();
    await badge.click();
    await expect(page.getByRole('button', { name: 'Поставить на паузу' })).toBeVisible();
    await expect(timerDisplay(page)).not.toHaveText('00:30');
  });

  test('завершение таймера: статус, заголовок, перезапуск и сброс', async ({ page }) => {
    await page.goto('/');
    await openTimer(page);
    await setTime(page, 0, 2);
    await page.getByRole('button', { name: 'Запустить', exact: true }).click();

    await expect(page.getByRole('status')).toHaveText('Время вышло', { timeout: 10_000 });
    await expect(page).toHaveTitle('Время вышло — ZenTime');
    await expect(page.getByRole('button', { name: 'Запустить заново' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Сбросить таймер' })).toBeEnabled();

    await page.getByRole('button', { name: 'Сбросить таймер' }).click();
    await expect(timerDisplay(page)).toHaveText('00:02');
    await expect(page.getByRole('status')).toHaveText('');
    await expect(page).toHaveTitle('ZenTime — Таймер');

    await page.getByRole('button', { name: 'Запустить', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Запустить заново' })).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: 'Запустить заново' }).click();
    await expect(page.getByRole('button', { name: 'Поставить на паузу' })).toBeVisible();
  });

  test('нулевое состояние: кнопка «Задать время» открывает редактор', async ({ page }) => {
    await page.goto('/');
    await openTimer(page);
    for (let i = 0; i < 5; i += 1) {
      await page.getByRole('button', { name: 'Минус одна минута' }).click();
    }
    await expect(timerDisplay(page)).toHaveText('00:00');
    await expect(page.getByRole('button', { name: 'Задать время' })).toBeVisible();

    await page.getByRole('button', { name: 'Задать время' }).click();
    await expect(page.getByRole('listbox', { name: 'Минуты' })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Сохранить', exact: true })).toBeDisabled();

    await setWheelValue(page, 'Секунды', 7);
    await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
    await expect(timerDisplay(page)).toHaveText('00:07');
  });

  test('таймер переживает перезагрузку страницы', async ({ page }) => {
    await page.goto('/');
    await openTimer(page);
    await setTime(page, 0, 50);
    await page.getByRole('button', { name: 'Запустить', exact: true }).click();
    await page.waitForTimeout(400);

    await page.reload();
    // После перезагрузки открывается вкладка «Часы», но таймер продолжает идти
    const badge = page.getByRole('button', {
      name: /^Таймер: осталось \d{2}:\d{2}\. Открыть таймер$/,
    });
    await expect(badge).toBeVisible();
    await expect(page).toHaveTitle(/^\d{2}:\d{2} — ZenTime — Часы$/);

    await badge.click();
    await expect(page.getByRole('button', { name: 'Поставить на паузу' })).toBeVisible();
    await expect(page).toHaveTitle(/\d{2}:\d{2} — ZenTime — Таймер/);
    const first = await timerDisplay(page).textContent();
    await page.waitForTimeout(1200);
    const second = await timerDisplay(page).textContent();
    expect(first).not.toBe('00:00');
    expect(second).not.toBe(first);
  });

  test('горячие клавиши: 1/2, Space, R, E', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('2');
    await expect(timerDisplay(page)).toBeVisible();
    await expect(timerDisplay(page)).toHaveText('05:00');

    await page.keyboard.press('e');
    await expect(page.getByRole('listbox', { name: 'Минуты' })).toBeVisible();
    await expect(page.getByRole('listbox', { name: 'Минуты' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);

    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Поставить на паузу' })).toBeVisible();
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Запустить', exact: true })).toBeVisible();

    await page.keyboard.press('r');
    await expect(timerDisplay(page)).toHaveText('05:00');

    await page.keyboard.press('1');
    await expect(page.locator('h1').filter({ hasText: /\d{2}:\d{2}:\d{2}/ })).toBeVisible();
  });

  test('полноэкранный режим: шапка скрывается, появляется и выходит', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Полноэкранный режим' }).click();
    await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);

    const header = page.locator('header');
    await expect(header).toHaveAttribute('aria-hidden', 'true');
    await expect.poll(() => header.evaluate((el) => (el as HTMLElement).inert)).toBe(true);

    await page.mouse.move(200, 300);
    await page.mouse.move(230, 320);
    await expect(header).not.toHaveAttribute('aria-hidden', 'true');
    await expect(page.getByRole('button', { name: 'Выйти из полноэкранного режима' })).toBeVisible();

    await page.waitForTimeout(2900);
    await expect(header).toHaveAttribute('aria-hidden', 'true');

    await page.keyboard.press('Shift');
    await expect(header).not.toHaveAttribute('aria-hidden', 'true');
    await page.getByRole('button', { name: 'Выйти из полноэкранного режима' }).click();
    await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  });

  test('учитывается prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const duration = await page
      .locator('.animate-in')
      .first()
      .evaluate((el) => getComputedStyle(el).animationDuration);
    expect(parseFloat(duration)).toBeLessThan(0.01);
  });
});
