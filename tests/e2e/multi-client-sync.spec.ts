import { test, expect } from '@playwright/test';

test.describe('Multi-Client Video Synchronization', () => {
  test('User A and User B synchronize video playback and presence in real-time', async ({
    browser,
  }) => {
    // 1. Create two isolated browser contexts for Context A (Alice) and Context B (Bob)
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();

    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    const timestamp = Date.now();
    const userA = {
      username: `alice_${timestamp}`,
      email: `alice_${timestamp}@example.com`,
      password: 'Password123!',
    };
    const userB = {
      username: `bob_${timestamp}`,
      email: `bob_${timestamp}@example.com`,
      password: 'Password123!',
    };

    // 2. Register User A
    await pageA.goto('/register');
    await pageA.fill('input[name="username"]', userA.username);
    await pageA.fill('input[name="email"]', userA.email);
    await pageA.fill('input[name="password"]', userA.password);
    await pageA.fill('input[name="confirmPassword"]', userA.password);
    await pageA.click('button[type="submit"]');
    await pageA.waitForURL('/dashboard');

    // 3. User A creates a new watch room
    await pageA.click('button:has-text("Create Room")');
    await pageA.fill('input[placeholder*="Movie Night"]', `Sync Room ${timestamp}`);
    await pageA.click('button:has-text("Create & Enter")');
    await pageA.waitForURL(/\/room\/[a-f0-9-]+/);

    const roomUrl = pageA.url();
    const roomId = roomUrl.split('/').pop()!;

    // 4. Register User B in Context B
    await pageB.goto('/register');
    await pageB.fill('input[name="username"]', userB.username);
    await pageB.fill('input[name="email"]', userB.email);
    await pageB.fill('input[name="password"]', userB.password);
    await pageB.fill('input[name="confirmPassword"]', userB.password);
    await pageB.click('button[type="submit"]');
    await pageB.waitForURL('/dashboard');

    // 5. User B joins the room using invitation link
    await pageB.goto(roomUrl);
    await pageB.waitForSelector(`text=Connected as ${userB.username}`);

    // Verify presence: Both Alice and Bob appear in participants list on both screens
    await expect(pageA.locator(`text=${userB.username}`)).toBeVisible();
    await expect(pageB.locator(`text=${userA.username}`)).toBeVisible();

    // 6. User A loads a sample MP4 video
    const videoUrl =
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
    await pageA.fill('input[placeholder*="YouTube or MP4"]', videoUrl);
    await pageA.fill('input[placeholder*="Optional custom title"]', 'Big Buck Bunny Test');
    await pageA.click('button:has-text("Add to Queue")');

    // Assert video appears in queue on both contexts
    await expect(pageA.locator('text=Big Buck Bunny Test')).toBeVisible();
    await expect(pageB.locator('text=Big Buck Bunny Test')).toBeVisible();

    // 7. User A plays the video
    const playButtonA = pageA.locator('button[aria-label="Play"], button:has-text("Play")');
    await playButtonA.click();

    // 8. Assert Context B automatically transitions to playing
    const pauseButtonB = pageB.locator('button[aria-label="Pause"], button:has-text("Pause")');
    await expect(pauseButtonB).toBeVisible({ timeout: 5000 });

    // 9. User B pauses the video
    await pauseButtonB.click();

    // 10. Assert Context A automatically pauses
    const playButtonAfterPauseA = pageA.locator('button[aria-label="Play"], button:has-text("Play")');
    await expect(playButtonAfterPauseA).toBeVisible({ timeout: 5000 });

    // 11. User B sends a chat message
    await pageB.fill('input[placeholder*="Type a message"]', 'Hey Alice, watching in sync!');
    await pageB.press('input[placeholder*="Type a message"]', 'Enter');

    // Assert Context A receives the message
    await expect(pageA.locator('text=Hey Alice, watching in sync!')).toBeVisible();

    // Teardown contexts
    await contextA.close();
    await contextB.close();
  });
});
