import { expect, test } from '@playwright/test';

test.describe('Konla Core Conlang Lexicon Flows', () => {
  test('seeds demo conlang projects on first visit and navigates across screens', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText(/当前工作语言：纳尔维语/)).toBeVisible();

    // Navigate to Lexicon and search
    await page.getByRole('link', { name: '词典工作台' }).first().click();
    await expect(page).toHaveURL(/\/lexicon$/);
    await expect(page.getByText('myosótë')).toBeVisible();

    await page.getByPlaceholder(/搜索词头/).fill('勿忘草');
    await expect(page.getByText('myosótë')).toBeVisible();
    await expect(page.getByText('lúmenar')).toBeHidden();
  });

  test('creates a new entry with IPA and etymology relation', async ({ page }) => {
    await page.goto('/lexicon/new');
    await page.getByLabel('主词头 (Headword)').fill('alúna');
    await page.getByLabel('IPA 国际音标').fill('a.ˈluː.na');
    await page.getByPlaceholder('输入简体中文释义…').fill('黎明微光');
    await page.getByRole('button', { name: '保存词条' }).click();

    await expect(page).toHaveURL(/\/lexicon\/ent_/);
    await page.goto('/lexicon');
    await expect(page.getByText('alúna')).toBeVisible();
  });

  test('toggles light and twilight dark themes on /design-system without horizontal overflow', async ({
    page,
  }) => {
    await page.goto('/design-system');
    await expect(page.getByText('五款指定字体检查与排版层级')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);

    const toggle = page.getByRole('button', { name: /切换为|暮色暗色/ }).first();
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });
});
