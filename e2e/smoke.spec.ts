import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('онбординг, задача, автоплан и сохранение после перезагрузки', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Планируйте день' })).toBeVisible();
  await page.getByRole('button', { name: 'Далее' }).click();
  await expect(page.getByRole('heading', { name: 'Собирайте тайм-блоки' })).toBeVisible();
  await page.getByRole('button', { name: 'Далее' }).click();
  await expect(page.getByRole('heading', { name: 'Работайте в фокусе' })).toBeVisible();
  await page.getByRole('button', { name: 'Начать' }).click();
  await expect(page.getByRole('heading', { name: 'Сегодня', level: 1 })).toBeVisible();

  const input = page.getByPlaceholder('Быстрая задача…');
  await input.fill('E2E задача');
  await input.press('Enter');
  await expect(page.getByText('E2E задача').first()).toBeVisible();

  await page.getByRole('button', { name: 'Разложить автоматически' }).click();
  await expect(page.getByText('Разложено задач: 1.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Блок E2E задача/ })).toBeVisible();

  await page.reload();
  await expect(page.getByText('E2E задача').first()).toBeVisible();
});

test('фокус-таймер запускается и ставится на паузу', async ({ page }) => {
  await page.getByRole('button', { name: 'Пропустить' }).click();
  await page.getByRole('link', { name: 'Фокус' }).click();
  await expect(page.getByRole('heading', { name: 'Фокус', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Старт' }).click();
  await expect(page.getByRole('button', { name: 'Пауза' })).toBeVisible();
  await page.getByRole('button', { name: 'Пауза' }).click();
  await expect(page.getByRole('button', { name: 'Продолжить' })).toBeVisible();
});

test('навигация по всем экранам', async ({ page }) => {
  await page.getByRole('button', { name: 'Пропустить' }).click();
  const screens = [
    ['Планер', 'Планер'],
    ['Фокус', 'Фокус'],
    ['Дневник', 'Дневник'],
    ['Статистика', 'Статистика'],
    ['Итоги недели', 'Итоги недели'],
    ['Рекорды', 'Рекорды'],
    ['ЕНТ', 'ЕНТ'],
    ['Настройки', 'Настройки'],
    ['Сегодня', 'Сегодня'],
  ] as const;
  for (const [link, heading] of screens) {
    const direct = page.getByRole('link', { name: link });
    if ((await direct.count()) > 0) {
      await direct.first().click();
    } else {
      await page.getByRole('link', { name: 'Ещё' }).click();
      await page.getByRole('link', { name: link }).click();
    }
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
  }
});

test('рекорд сохраняется и показывается в списке', async ({ page }) => {
  await page.getByRole('button', { name: 'Пропустить' }).click();
  const direct = page.getByRole('link', { name: 'Рекорды' });
  if ((await direct.count()) > 0) {
    await direct.first().click();
  } else {
    await page.getByRole('link', { name: 'Ещё' }).click();
    await page.getByRole('link', { name: 'Рекорды' }).click();
  }
  await page.getByRole('button', { name: 'Рекорд', exact: true }).click();
  await page.getByLabel('Сфера').fill('Учёба');
  await page.getByLabel('Что за рекорд').fill('ЕНТ пробник');
  await page.getByLabel('Результат').fill('95');
  await page.getByRole('button', { name: 'Сохранить' }).click();
  await expect(page.getByText('ЕНТ пробник')).toBeVisible();
});
