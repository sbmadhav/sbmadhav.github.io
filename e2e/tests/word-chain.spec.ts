import { test, expect } from './fixtures';

/* /word-chain/: the promo page for Word Chain (the app itself is in a private repo and not released).
   The "Try it" board is a typed chain against Bolt: right first letter, no repeats, Bolt answers. */

test.describe('Word Chain page', () => {
  test('loads with no console errors, says it is in development, and has the shared page parts', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/word-chain/');
    await expect(page).toHaveTitle('Word Chain · Madhav');
    await expect(page.locator('h1')).toHaveText('Word Chain');
    await expect(page.locator('.wc-hero .md-tag .pro')).toHaveText('In development');
    await expect(page.locator('a.md-skip')).toHaveAttribute('href', '#main');
    await expect(page.locator('main#main')).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('#exploreBtn')).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://sbmadhav.com/word-chain/');
    await expect(page.locator('#how .md-card')).toHaveCount(4);
    expect(errors).toEqual([]);
  });

  test('try it: a good word gets an answer from Bolt, a wrong letter and a repeat get the red flash', async ({ page }) => {
    await page.goto('/word-chain/#try');
    const input = page.locator('#tryWord');
    const say = page.locator('#say .pro');
    await expect(page.locator('#needText')).toHaveText('A');

    await input.fill('Apple');
    await input.press('Enter');
    // apple ends in e: Bolt answers with his first E word, which ends in e, so the player needs E again
    await expect(page.locator('#chain li')).toHaveCount(2);
    await expect(page.locator('#chain li').nth(0)).toHaveAttribute('aria-label', 'You: apple');
    await expect(page.locator('#chain li').nth(1)).toHaveAttribute('aria-label', 'Bolt: eagle');
    await expect(say).toContainText('Bolt says "eagle"');
    await expect(page.locator('#needText')).toHaveText('E');
    await expect(page.locator('#len')).toHaveText('2');

    await input.fill('tiger');
    await input.press('Enter');
    await expect(say).toContainText('This one needs E');
    await expect(page.locator('#board')).toHaveClass(/missed/);
    await expect(page.locator('#chain li')).toHaveCount(2);

    await input.fill('eagle');
    await input.press('Enter');
    await expect(say).toContainText('already in the chain');
    await expect(page.locator('#chain li')).toHaveCount(2);

    await page.locator('#restart').click();
    await expect(page.locator('#chain li')).toHaveCount(0);
    await expect(page.locator('#needText')).toHaveText('A');
  });

  test('try it: Bolt runs out of words and the player wins', async ({ page }) => {
    await page.goto('/word-chain/');
    const input = page.locator('#tryWord');
    // Bolt has one X word. "apex" -> xylophone (needs E) ... then "ex" -> Bolt has no X word left.
    for (const w of ['apex', 'ex']) { await input.fill(w); await input.press('Enter'); }
    await expect(page.locator('#say .pro')).toContainText('You win this chain');
    await expect(input).toBeDisabled();
  });

  test('kid mode swaps the copy', async ({ page }) => {
    await page.goto('/word-chain/?kid');
    await expect(page.locator('body')).toHaveClass(/kidmode/);
    await expect(page.locator('.wc-hero .md-tag .kid')).toHaveText('Coming soon');
    await expect(page.locator('.wc-hero .md-tag .pro')).toBeHidden();
  });
});
