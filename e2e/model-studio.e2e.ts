import { expect, test } from '@playwright/test';

const viewports = [
  { width: 1440, height: 900 },
  { width: 1024, height: 900 },
  { width: 768, height: 900 },
  { width: 480, height: 900 },
];

test('optimizer and scheduler fields remain separated at supported widths', async ({ page }) => {
  await page.goto('/?e2e=model-studio');
  await page.getByRole('button', { name: /Load customer churn sample/i }).click();
  await page.getByRole('button', { name: /Model Studio/i }).click();

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.getByLabel('Optimizer').selectOption('rmsprop');
    const optimizerPanel = page.locator('.config-panel').filter({ hasText: 'Update rule' });
    await expect(optimizerPanel.getByLabel('Alpha')).toBeVisible();
    await expect(optimizerPanel.getByLabel('Momentum')).toBeVisible();
    await expect(optimizerPanel.getByLabel('Epsilon')).toBeVisible();
    await expect(optimizerPanel.getByLabel('Beta 1')).toHaveCount(0);
    await expect(optimizerPanel.getByLabel('Beta 2')).toHaveCount(0);

    const boxes = await optimizerPanel.locator('.field').evaluateAll((fields) => fields.map((field) => {
      const rect = field.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
    }));
    for (let index = 0; index < boxes.length; index += 1) {
      for (let next = index + 1; next < boxes.length; next += 1) {
        const overlaps = boxes[index].left < boxes[next].right && boxes[index].right > boxes[next].left && boxes[index].top < boxes[next].bottom && boxes[index].bottom > boxes[next].top;
        expect(overlaps, `fields ${index} and ${next} overlap at ${viewport.width}px`).toBe(false);
      }
    }

    await page.getByLabel('Scheduler').selectOption('step_lr');
    await expect(page.getByLabel('Step size')).toBeVisible();
    await expect(page.getByLabel('Gamma')).toBeVisible();
    await page.screenshot({ path: `test-results/model-studio-${viewport.width}.png`, fullPage: true });
  }
});
