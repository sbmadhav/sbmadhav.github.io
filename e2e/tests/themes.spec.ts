import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';

/* /themes/: one small app on the headless core (ds- classes). Picking a theme changes two attributes on it and
   nothing else, which is the claim the page makes, so it is the claim tested here. */

const stage = (page: Page) => page.locator('#stage');
const pick = (page: Page, value: string) => page.locator(`.pick[value="${value}"]`);
const look = (page: Page) => stage(page).locator('.ds-btn--primary').first().evaluate(el => {
  const c = getComputedStyle(el); return [c.backgroundColor, c.borderRadius, c.fontFamily].join(' | ');
});

test.describe('Themes page', () => {
  test.beforeEach(async ({ page }) => { await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' }); });

  test('loads cleanly, with every stylesheet passing its integrity check', async ({ page, issues }) => {
    await page.goto('/themes/', { waitUntil: 'load' });
    await expect(page).toHaveTitle('Themes · Madhav');
    await expect(page.locator('h1 .pro')).toHaveText('One design system, three looks');
    await expect(page.locator('.pick')).toHaveCount(4);
    await expect(page.locator('.world')).toHaveCount(3);
    expect(issues.console).toEqual([]);
    expect(issues.failed).toEqual([]);
  });

  test('a theme changes the look and leaves the markup alone', async ({ page }) => {
    await page.goto('/themes/');
    const html = await stage(page).innerHTML();
    const looks = new Set([await look(page)]);
    for (const [value, scheme] of [['kalvettu', 'day'], ['santa', 'night']]) {
      await pick(page, value).click();
      await expect(pick(page, value)).toHaveAttribute('aria-pressed', 'true');
      await expect(stage(page)).toHaveAttribute('data-ds-theme', value);
      await expect(stage(page)).toHaveAttribute('data-theme', scheme);
      await expect(page.locator('#code')).toHaveText(`<div class="ds-root" data-ds-theme="${value}" data-theme="${scheme}">`);
      await expect(page).toHaveURL(new RegExp(`theme=${value}`));
      expect(await stage(page).innerHTML()).toBe(html);
      looks.add(await look(page));
    }
    await pick(page, 'none').click();
    await expect(stage(page)).not.toHaveAttribute('data-ds-theme', /./);
    looks.add(await look(page));
    expect(looks.size).toBe(4);
  });

  test('schemes: each theme uses its own words, Call Santa has one, and the sun and moon button drives them all', async ({ page }) => {
    await page.goto('/themes/?theme=kalvettu');
    const scheme = page.locator('#scheme');
    await expect(scheme.getByRole('button')).toHaveText(['Day', 'Night']);
    await scheme.getByRole('button', { name: 'Night' }).click();
    await expect(stage(page)).toHaveAttribute('data-theme', 'night');
    await expect(page.locator('#kalvettu')).toHaveAttribute('data-theme', 'day');

    await pick(page, 'santa').click();
    await expect(scheme).toBeHidden();
    await expect(page.locator('#schemeNote')).toHaveText('Always night at the North Pole.');

    await pick(page, 'harbor').click();
    await scheme.getByRole('button', { name: 'Daybreak' }).click();
    await page.locator('#themeBtn').click();
    await expect(stage(page)).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#harbor')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('#kalvettu')).toHaveAttribute('data-theme', 'night');
    await expect(page.locator('#santa')).toHaveAttribute('data-theme', 'night');
  });

  test('the app works: dialog, switch, chips and progress', async ({ page }) => {
    await page.goto('/themes/?theme=santa');
    await page.getByRole('button', { name: 'Start reading' }).click();
    await expect(page.locator('#story')).toBeVisible();
    await page.getByRole('button', { name: 'Good night' }).click();
    await expect(page.locator('#story')).toBeHidden();
    const sound = page.getByRole('switch', { name: 'Read aloud' });
    await sound.click();
    await expect(sound).toHaveAttribute('aria-checked', 'false');
    await page.locator('#night').click();
    await expect(page.locator('#bar')).toHaveAttribute('aria-valuenow', '4');
    await expect(page.locator('#count')).toHaveText('4 of 7 nights');
  });

  test('an unknown theme in the address falls back to Harbor', async ({ page }) => {
    await page.goto('/themes/?theme=nope');
    await expect(pick(page, 'harbor')).toHaveAttribute('aria-pressed', 'true');
    await expect(stage(page)).toHaveAttribute('data-ds-theme', 'harbor');
  });
});
