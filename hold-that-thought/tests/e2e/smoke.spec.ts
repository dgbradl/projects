import { expect, test, type Page } from '@playwright/test';

// Full-loop smoke test over Expo web. Impatient mode is switched on through
// the settings UI so the mock partner answers in seconds.

const SHOTS = 'tests/e2e/__screenshots__';

async function ready(page: Page, path = '/') {
  await page.goto(path);
  await page.getByTestId('app-ready').waitFor({ timeout: 30_000 });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      // Fresh app state once per test (not per navigation — the init script
      // reruns on every goto, and wiping mid-test would erase exchanges).
      // Impatient mode is pre-set so the mock partner answers in seconds, and a
      // guest session is pre-seeded so tests start past the sign-in gate.
      if (!window.sessionStorage.getItem('e2e-init')) {
        window.localStorage.clear();
        window.localStorage.setItem(
          'htt:settings',
          JSON.stringify({ partnerName: 'Alex', impatientMode: true })
        );
        window.localStorage.setItem(
          'htt:auth:session',
          JSON.stringify({
            user: {
              id: 'guest-e2e',
              provider: 'guest',
              email: null,
              name: 'Guest',
              photoUrl: null,
              createdAt: 0,
              lastSignInAt: 0,
            },
            signedInAt: 0,
          })
        );
        window.sessionStorage.setItem('e2e-init', '1');
      }
    } catch {}
  });
});

// Drop the pre-seeded session to simulate a signed-out first launch.
async function signOutAndReload(page: Page, path = '/') {
  await page.evaluate(() => window.localStorage.removeItem('htt:auth:session'));
  await page.goto(path);
  await page.getByTestId('app-ready').waitFor({ timeout: 30_000 });
}

test('first launch shows the sign-in gate', async ({ page }) => {
  await ready(page);
  await signOutAndReload(page);
  await expect(page.getByTestId('welcome-screen')).toBeVisible();
  await expect(page.getByTestId('google-sign-in')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/00-welcome.png`, fullPage: true });

  // No OAuth client ID is configured in CI, so Google is offered but inert and
  // the guest door is what gets you in.
  await expect(page.getByTestId('google-not-configured')).toBeVisible();
  await page.getByTestId('continue-as-guest').click();
  await expect(page.getByTestId('home-screen')).toBeVisible();
});

test('the sign-in gate guards deep links, not just the home route', async ({ page }) => {
  await ready(page);
  await signOutAndReload(page, '/timeline');
  await expect(page.getByTestId('welcome-screen')).toBeVisible();
  await expect(page.getByTestId('timeline-screen')).toBeHidden();
});

test('a signed-in session survives a reload', async ({ page }) => {
  await ready(page);
  await signOutAndReload(page);
  await page.getByTestId('continue-as-guest').click();
  await expect(page.getByTestId('home-screen')).toBeVisible();

  await page.reload();
  await page.getByTestId('app-ready').waitFor({ timeout: 30_000 });
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await expect(page.getByTestId('welcome-screen')).toBeHidden();
});

test('settings shows the account and can sign out', async ({ page }) => {
  await ready(page, '/settings');
  await expect(page.getByTestId('account-section')).toBeVisible();
  await expect(page.getByTestId('account-detail')).toContainText('Guest account');

  page.on('dialog', (d) => void d.accept());
  await page.getByTestId('sign-out').click();
  await expect(page.getByTestId('welcome-screen')).toBeVisible();
});

test('home renders the lovebirds dashboard', async ({ page }) => {
  await ready(page);
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await expect(page.getByText('Lovebirds.')).toBeVisible();
  await expect(page.getByTestId('row-your-turn')).toBeVisible();
  await expect(page.getByTestId('row-in-progress')).toBeVisible();
  await expect(page.getByTestId('row-revealed')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/01-home.png`, fullPage: true });
});

test('browse decks and open a category', async ({ page }) => {
  await ready(page, '/browse');
  await expect(page.getByTestId('browse-screen')).toBeVisible();
  await expect(page.getByTestId('surprise-me')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/02-browse.png`, fullPage: true });

  await page.getByTestId('category-spicy').click();
  await expect(page.getByTestId('deck-screen')).toBeVisible();
  await expect(page.getByTestId('deck-card')).toBeVisible();
  await page.getByTestId('next-question').click();
  await page.screenshot({ path: `${SHOTS}/03-deck-spicy.png`, fullPage: true });
});

test('surprise me opens the ask flow with a drawn question', async ({ page }) => {
  await ready(page, '/browse');
  await page.getByTestId('surprise-me').click();
  await expect(page.getByTestId('ask-screen')).toBeVisible();
  await expect(page.getByTestId('seal-send')).toBeVisible();
});

test('full loop: ask → answer → partner answers → instant reveal → timeline', async ({ page }) => {
  await ready(page, '/browse/relationship');
  await page.getByTestId('ask-this').click();

  // ask flow: keep Instant policy, seal & send
  await expect(page.getByTestId('ask-screen')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/04-ask.png`, fullPage: true });
  await page.getByTestId('seal-send').click();

  // answer screen
  await expect(page.getByTestId('answer-screen')).toBeVisible();
  await page.getByTestId('answer-input').fill('My honest answer, sealed with wax.');
  await page.screenshot({ path: `${SHOTS}/05-answer.png`, fullPage: true });
  await page.getByTestId('seal-answer').click();

  // waiting or straight to reveal, depending on Alex's speed
  await expect(page.getByTestId('open-cards')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${SHOTS}/06-ready.png`, fullPage: true });
  await page.getByTestId('open-cards').click();

  await expect(page.getByTestId('revealed-cards')).toBeVisible();
  await expect(page.getByText('My honest answer, sealed with wax.')).toBeVisible();
  await expect(page.getByTestId('reveal-note-warm')).toBeVisible(); // a Light card gets the heart
  await page.waitForTimeout(1800); // let the flip ceremony finish
  await page.screenshot({ path: `${SHOTS}/07-revealed.png`, fullPage: true });

  // the revealed exchange shows in the timeline with both answers
  await ready(page, '/timeline');
  await expect(page.getByTestId('timeline-screen')).toBeVisible();
  await expect(page.getByText('My honest answer, sealed with wax.')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/08-timeline.png`, fullPage: true });
});

test('a Deep card can be passed on, and offers a gentler exit after the reveal', async ({ page }) => {
  // Addressed by question id so the card is deterministically a Deep one —
  // "When did you last feel unseen by me?" from By Candlelight.
  await ready(page, '/ask?questionId=starter-intimate-q30');
  await expect(page.getByTestId('ask-screen')).toBeVisible();
  await page.getByTestId('seal-send').click();

  // decline, via the confirm step
  await expect(page.getByTestId('answer-screen')).toBeVisible();
  await page.getByTestId('pass-link').click();
  await expect(page.getByTestId('pass-confirm')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/11-pass-confirm.png`, fullPage: true });
  await page.getByTestId('confirm-pass').click();

  // the pass counted: the exchange reaches its reveal like any other
  await expect(page.getByTestId('open-cards')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('open-cards').click();
  await expect(page.getByTestId('revealed-cards')).toBeVisible();
  await expect(page.getByText('Passed on this one.')).toBeVisible();
  // no cheering over a Deep card someone declined
  await expect(page.getByTestId('reveal-note-quiet')).toBeVisible();
  await expect(page.getByTestId('reveal-note-warm')).toHaveCount(0);

  // a Deep card offers three next actions instead of "Next Question"
  await expect(page.getByTestId('after-deep')).toBeVisible();
  await expect(page.getByTestId('next-question-link')).toHaveCount(0);
  await page.waitForTimeout(1800); // let the flip ceremony finish
  await page.screenshot({ path: `${SHOTS}/12-after-deep.png`, fullPage: true });

  // "Stay here" closes the offer and hands back ordinary navigation
  await page.getByTestId('stay-here').click();
  await expect(page.getByTestId('after-deep')).toHaveCount(0);
  await expect(page.getByTestId('next-question-link')).toBeVisible();
});

test('custom question with scheduled reveal shows sealed countdown', async ({ page }) => {
  await ready(page, '/');
  await page.getByTestId('ask-own-button').click();
  await page.getByTestId('custom-question-input').fill('What should we cook on Sunday?');
  await page.getByTestId('pick-cat-mundane').click();
  await page.getByTestId('policy-tonight').click();
  await page.getByTestId('seal-send').click();

  await page.getByTestId('answer-input').fill('Something with too much garlic.');
  await page.getByTestId('seal-answer').click();

  // both answers arrive but the exchange stays sealed until tonight
  await expect(page.getByTestId('sealed-state')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('countdown')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/09-sealed.png`, fullPage: true });
});

test('simultaneous reveal requires holding together', async ({ page }) => {
  await ready(page, '/');
  await page.getByTestId('ask-own-button').click();
  await page.getByTestId('custom-question-input').fill('Say it at the same time?');
  await page.getByTestId('policy-together').click();
  await page.getByTestId('seal-send').click();

  await page.getByTestId('answer-input').fill('On the count of three.');
  await page.getByTestId('seal-answer').click();

  // wait until Alex has answered and the hold ritual appears
  await expect(page.getByTestId('hold-ritual')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${SHOTS}/10-hold-ritual.png`, fullPage: true });

  const button = page.getByTestId('hold-button');
  const box = await button.boundingBox();
  if (!box) throw new Error('hold button has no bounding box');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  // impatient presence (~0.6s) + 3s joint hold
  await expect(page.getByTestId('revealed-cards')).toBeVisible({ timeout: 15_000 });
  await page.mouse.up();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${SHOTS}/11-together-revealed.png`, fullPage: true });
});

test('settings can reset all data', async ({ page }) => {
  await ready(page, '/settings');
  await expect(page.getByTestId('settings-screen')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/12-settings.png`, fullPage: true });
  page.on('dialog', (d) => void d.accept());
  await page.getByTestId('reset-data').click();
  await ready(page, '/timeline');
  await expect(page.getByText('Nothing here yet', { exact: false })).toBeVisible();
});
