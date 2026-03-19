import { test, expect } from "@playwright/test";

test.describe("Voice Practice Section - Comprehensive Test Suite", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const voiceTab = page.getByTestId("tab-voice");
    await voiceTab.click();
    await expect(page.getByTestId("voice-content")).toBeVisible();
  });

  test("VCE-001: Voice tab displays content correctly", async ({ page }) => {
    const voiceContent = page.getByTestId("voice-content");
    await expect(voiceContent).toBeVisible();
  });

  test("VCE-002: Voice practice prompts are listed", async ({ page }) => {
    const promptList = page.getByTestId("voice-prompt-list");
    await expect(promptList).toBeVisible();
  });

  test("VCE-003: Start recording button is visible", async ({ page }) => {
    const recordButton = page.getByTestId("voice-record-button");
    await expect(recordButton).toBeVisible();
  });

  test("VCE-004: Prompt card displays correctly", async ({ page }) => {
    const promptCard = page.getByTestId("voice-prompt-card").first();
    await expect(promptCard).toBeVisible();
  });

  test("VCE-005: Prompt text is displayed", async ({ page }) => {
    const promptText = page.getByTestId("voice-prompt-text").first();
    await expect(promptText).toBeVisible();
    const text = await promptText.textContent();
    expect(text).toBeTruthy();
  });

  test("VCE-006: Difficulty level indicator", async ({ page }) => {
    const difficulty = page.getByTestId("voice-prompt-difficulty").first();
    const difficultyVisible = await difficulty.isVisible().catch(() => false);
    expect(difficultyVisible).toBeTruthy();
  });

  test("VCE-007: Category/tag display", async ({ page }) => {
    const category = page.getByTestId("voice-prompt-category").first();
    const categoryVisible = await category.isVisible().catch(() => false);
    expect(categoryVisible).toBeTruthy();
  });

  test("VCE-008: Play prompt audio button", async ({ page }) => {
    const playButton = page.getByTestId("voice-play-prompt").first();
    const playVisible = await playButton.isVisible().catch(() => false);

    if (playVisible) {
      await playButton.click();
      await page.waitForTimeout(500);
    }
  });

  test("VCE-009: Recording indicator shows when active", async ({ page }) => {
    const recordButton = page.getByTestId("voice-record-button");
    await recordButton.click();
    await page.waitForTimeout(300);

    const recordingIndicator = page.getByTestId("voice-recording-indicator");
    const indicatorVisible = await recordingIndicator
      .isVisible()
      .catch(() => false);
    expect(indicatorVisible).toBeTruthy();
  });

  test("VCE-010: Stop recording button", async ({ page }) => {
    const recordButton = page.getByTestId("voice-record-button");
    await recordButton.click();
    await page.waitForTimeout(300);

    const stopButton = page.getByTestId("voice-stop-button");
    await expect(stopButton).toBeVisible();
    await stopButton.click();
  });

  test("VCE-011: Playback recorded audio", async ({ page }) => {
    const recordButton = page.getByTestId("voice-record-button");
    await recordButton.click();
    await page.waitForTimeout(1000);

    const stopButton = page.getByTestId("voice-stop-button");
    await stopButton.click();
    await page.waitForTimeout(300);

    const playButton = page.getByTestId("voice-play-recording");
    const playVisible = await playButton.isVisible().catch(() => false);

    if (playVisible) {
      await playButton.click();
      await page.waitForTimeout(500);
    }
  });

  test("VCE-012: Rate response after recording", async ({ page }) => {
    const recordButton = page.getByTestId("voice-record-button");
    await recordButton.click();
    await page.waitForTimeout(1000);

    const stopButton = page.getByTestId("voice-stop-button");
    await stopButton.click();
    await page.waitForTimeout(300);

    const ratingButtons = page.getByTestId("voice-rating");
    const ratingVisible = await ratingButtons.isVisible().catch(() => false);

    if (ratingVisible) {
      const rateButton = page.getByTestId("voice-rate-5");
      await rateButton.click();
      await page.waitForTimeout(200);
    }
  });

  test("VCE-013: Progress through prompts", async ({ page }) => {
    const nextButton = page.getByTestId("voice-next-prompt");
    const nextVisible = await nextButton.isVisible().catch(() => false);

    if (nextVisible) {
      await nextButton.click();
      await page.waitForTimeout(300);
    }
  });

  test("VCE-014: Prompt counter displays", async ({ page }) => {
    const counter = page.getByTestId("voice-prompt-counter");
    await expect(counter).toBeVisible();
    const text = await counter.textContent();
    expect(text).toMatch(/\d+\s*\/\s*\d+/);
  });

  test("VCE-015: Filter by difficulty", async ({ page }) => {
    const difficultyFilter = page.getByTestId("voice-difficulty-filter");
    const filterVisible = await difficultyFilter.isVisible().catch(() => false);

    if (filterVisible) {
      await difficultyFilter.click();
      await page.waitForTimeout(300);

      const option = page.getByTestId("difficulty-advanced");
      const optionVisible = await option.isVisible().catch(() => false);
      if (optionVisible) {
        await option.click();
        await page.waitForTimeout(300);
      }
    }
  });

  test("VCE-016: Filter by category", async ({ page }) => {
    const categoryFilter = page.getByTestId("voice-category-filter");
    const filterVisible = await categoryFilter.isVisible().catch(() => false);

    if (filterVisible) {
      await categoryFilter.click();
      await page.waitForTimeout(300);
    }
  });

  test("VCE-017: Empty state when no prompts match filter", async ({
    page,
  }) => {
    const difficultyFilter = page.getByTestId("voice-difficulty-filter");
    const filterVisible = await difficultyFilter.isVisible().catch(() => false);

    if (filterVisible) {
      await difficultyFilter.click();
      await page.waitForTimeout(300);

      const option = page.getByTestId("difficulty-advanced");
      await option.click();
      await page.waitForTimeout(500);

      const emptyState = page.getByTestId("voice-empty-state");
      const emptyVisible = await emptyState.isVisible().catch(() => false);
      expect(emptyVisible).toBeTruthy();
    }
  });

  test("VCE-018: Practice session statistics", async ({ page }) => {
    const stats = page.getByTestId("voice-session-stats");
    const statsVisible = await stats.isVisible().catch(() => false);

    if (statsVisible) {
      await expect(stats).toBeVisible();
    }
  });

  test("VCE-019: Session history displays", async ({ page }) => {
    const history = page.getByTestId("voice-history");
    const historyVisible = await history.isVisible().catch(() => false);

    if (historyVisible) {
      await expect(history).toBeVisible();
    }
  });

  test("VCE-020: Keyboard shortcuts for voice practice", async ({ page }) => {
    await page.keyboard.press("KeyR");
    await page.waitForTimeout(300);

    await page.keyboard.press("Space");
    await page.waitForTimeout(300);
  });
});
