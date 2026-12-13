// End-to-end smoke: the built game boots, draws, takes input, and gets
// through a whole night into the next morning without a console error.
import { test, expect } from '@playwright/test';

test('opens a bar, survives a night, wakes up to day two', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // Title screen: pick a seed, open the bar.
  await page.fill('.seedrow input', 'smoke-test');
  await page.click('[data-act="new"]');
  await page.click('#modal [data-act="close"]');
  await expect(page.locator('#modal')).toBeHidden();
  await expect(page.locator('#hud')).toContainText('$');

  // The scene is actually painted (not one flat colour).
  const colours = await page.evaluate(() => {
    const cv = document.getElementById('scene');
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    x.drawImage(cv, 0, 0, 64, 64);
    const d = x.getImageData(0, 0, 64, 64).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4));
    return seen.size;
  });
  expect(colours).toBeGreaterThan(40);

  // By default everything is pixel art: the bar's shell and furniture, the
  // street, its props, the buildings and the far skyline all come from the
  // sprite cache.
  await expect.poll(() => page.evaluate(() => {
    const ids = [...window.__game.app.R.world.map].filter(([, e]) => e.px).map(([id]) => id);
    const has = (re) => ids.some((id) => re.test(id));
    return ids.includes('shell') && has(/^i\d/) && has(/^street:/) && has(/^bd\d+@d$/) && has(/^far\d:/) && has(/^p:lamp$/);
  })).toBe(true);
  // ...and the night versions of the buildings are made ready while it is still day
  await expect.poll(() => page.evaluate(() => {
    const scene = String(window.__game.app.g._scene._id);   // (the title screen's block had buildings too)
    return [...window.__game.app.R.world.map].some(([id, e]) => e.px && e.sig === scene && /^bd\d+@n$/.test(id));
  }), { timeout: 15000 }).toBe(true);

  // Day: buy some stock, flip through the tabs, toggle the lighting.
  await page.click('.tabs [data-id="drinks"]');
  const cashBefore = await page.evaluate(() => window.__game.app.g.cash);
  await page.locator('[data-act="buy"]').first().click();
  expect(await page.evaluate(() => window.__game.app.g.cash)).toBeLessThan(cashBefore);
  for (const tab of ['staff', 'build', 'reno', 'goals', 'tonight']) await page.click(`.tabs [data-id="${tab}"]`);
  const fx = await page.evaluate(() => window.__game.app.R.fx);
  await page.click('[data-act="fx"]');
  expect(await page.evaluate(() => window.__game.app.R.fx)).toBe(!fx);

  // Night: open the doors and run the clock fast, answering whatever happens.
  await page.click('[data-act="open"]');
  const anyway = page.locator('#modal [data-act="open-anyway"]');
  if (await anyway.count()) await anyway.click();
  await expect.poll(() => page.evaluate(() => window.__game.app.g.phase)).toBe('night');
  await page.evaluate(() => { window.__game.app.state.speed = 40; });

  let sawPatrons = false;
  await expect(async () => {
    sawPatrons ||= await page.evaluate(() => { const n = window.__game.app.g.night; return !!n && n.patrons.some((p) => p.inside); });
    const choice = page.locator('#modal [data-act="ev"]:not(:disabled)').first();
    if (await choice.count()) await choice.click();
    const ok = page.locator('#modal [data-act="ev-ok"]');
    if (await ok.count()) await ok.click();
    await expect(page.locator('#modal [data-act="next"]')).toBeVisible({ timeout: 250 });
  }).toPass({ timeout: 50_000, intervals: [200] });
  expect(sawPatrons).toBe(true);
  await expect(page.locator('#modal')).toContainText('Night 1');

  // Morning.
  await page.click('#modal [data-act="next"]');
  await expect.poll(() => page.evaluate(() => window.__game.app.g.day)).toBe(2);
  expect(await page.evaluate(() => Number.isFinite(window.__game.app.g.cash))).toBe(true);

  // The save survives a reload.
  await page.reload();
  await expect(page.locator('[data-act="continue"]')).toBeVisible();

  expect(errors).toEqual([]);
});
