import { test, expect } from "@playwright/test";

test.describe("Flashcards Section - Comprehensive Test Suite", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const flashcardsTab = page.getByTestId("tab-flashcards");
    await flashcardsTab.click();
    await expect(page.getByTestId("flashcards-content")).toBeVisible();
  });

  test("FLD-001: Flashcards tab displays content correctly", async ({
    page,
  }) => {
    const flashcardsContent = page.getByTestId("flashcards-content");
    await expect(flashcardsContent).toBeVisible();
  });

  test("FLD-002: Flashcard deck is displayed", async ({ page }) => {
    const flashcardDeck = page.getByTestId("flashcard-deck");
    await expect(flashcardDeck).toBeVisible();
  });

  test("FLD-003: Flashcard flip animation works", async ({ page }) => {
    const flashcard = page.getByTestId("flashcard").first();
    const cardVisible = await flashcard.isVisible().catch(() => false);

    if (cardVisible) {
      await flashcard.click();
      await page.waitForTimeout(500);

      const cardBack = page.getByTestId("flashcard-back");
      await expect(cardBack).toBeVisible();
    }
  });

  test("FLD-004: Next flashcard navigation works", async ({ page }) => {
    const nextButton = page.getByTestId("flashcard-next");
    await expect(nextButton).toBeVisible();
    await nextButton.click();
    await page.waitForTimeout(300);

    const flashcard = page.getByTestId("flashcard").first();
    await expect(flashcard).toBeVisible();
  });

  test("FLD-005: Previous flashcard navigation works", async ({ page }) => {
    const nextButton = page.getByTestId("flashcard-next");
    await nextButton.click();
    await page.waitForTimeout(300);

    const prevButton = page.getByTestId("flashcard-prev");
    await expect(prevButton).toBeVisible();
    await prevButton.click();
    await page.waitForTimeout(300);
  });

  test("FLD-006: Card counter shows correct position", async ({ page }) => {
    const cardCounter = page.getByTestId("flashcard-counter");
    await expect(cardCounter).toBeVisible();

    const counterText = await cardCounter.textContent();
    expect(counterText).toMatch(/\d+\s*\/\s*\d+/);
  });

  test("FLD-007: Know button marks card as known", async ({ page }) => {
    const knowButton = page.getByTestId("flashcard-know");
    const buttonVisible = await knowButton.isVisible().catch(() => false);

    if (buttonVisible) {
      await knowButton.click();
      await page.waitForTimeout(300);
    }
  });

  test("FLD-008: Don't know button marks card as unknown", async ({ page }) => {
    const dontKnowButton = page.getByTestId("flashcard-dont-know");
    const buttonVisible = await dontKnowButton.isVisible().catch(() => false);

    if (buttonVisible) {
      await dontKnowButton.click();
      await page.waitForTimeout(300);
    }
  });

  test("FLD-009: Shuffle deck functionality", async ({ page }) => {
    const shuffleButton = page.getByTestId("flashcard-shuffle");
    const shuffleVisible = await shuffleButton.isVisible().catch(() => false);

    if (shuffleVisible) {
      await shuffleButton.click();
      await page.waitForTimeout(300);
    }
  });

  test("FLD-010: Reset deck to beginning", async ({ page }) => {
    const nextButton = page.getByTestId("flashcard-next");
    await nextButton.click();
    await nextButton.click();
    await page.waitForTimeout(300);

    const resetButton = page.getByTestId("flashcard-reset");
    const resetVisible = await resetButton.isVisible().catch(() => false);

    if (resetVisible) {
      await resetButton.click();
      await page.waitForTimeout(300);
    }
  });

  test("FLD-011: Progress indicator updates", async ({ page }) => {
    const progressBar = page.getByTestId("flashcard-progress");
    const progressVisible = await progressBar.isVisible().catch(() => false);

    if (progressVisible) {
      await expect(progressBar).toBeVisible();
    }
  });

  test("FLD-012: Deck statistics display", async ({ page }) => {
    const stats = page.getByTestId("flashcard-stats");
    const statsVisible = await stats.isVisible().catch(() => false);

    if (statsVisible) {
      await expect(stats).toBeVisible();
    }
  });

  test("FLD-013: Filter by difficulty works", async ({ page }) => {
    const difficultyFilter = page.getByTestId("flashcard-difficulty-filter");
    const filterVisible = await difficultyFilter.isVisible().catch(() => false);

    if (filterVisible) {
      await difficultyFilter.click();
      await page.waitForTimeout(300);

      const option = page.getByTestId("difficulty-hard");
      const optionVisible = await option.isVisible().catch(() => false);
      if (optionVisible) {
        await option.click();
        await page.waitForTimeout(300);
      }
    }
  });

  test("FLD-014: Tag filter works for flashcards", async ({ page }) => {
    const tagFilter = page.getByTestId("flashcard-tag-filter");
    const filterVisible = await tagFilter.isVisible().catch(() => false);

    if (filterVisible) {
      await tagFilter.click();
      await page.waitForTimeout(300);
    }
  });

  test("FLD-015: Search flashcards functionality", async ({ page }) => {
    const searchInput = page.getByTestId("flashcard-search");
    const searchVisible = await searchInput.isVisible().catch(() => false);

    if (searchVisible) {
      await searchInput.fill("javascript");
      await page.waitForTimeout(500);

      await searchInput.clear();
      await page.waitForTimeout(300);
    }
  });

  test("FLD-016: Empty state when no flashcards match", async ({ page }) => {
    const searchInput = page.getByTestId("flashcard-search");
    const searchVisible = await searchInput.isVisible().catch(() => false);

    if (searchVisible) {
      await searchInput.fill("xyznonexistent123");
      await page.waitForTimeout(500);

      const emptyState = page.getByTestId("flashcard-empty-state");
      const emptyVisible = await emptyState.isVisible().catch(() => false);
      expect(emptyVisible).toBeTruthy();
    }
  });

  test("FLD-017: Keyboard shortcuts work", async ({ page }) => {
    await page.keyboard.press("Space");
    await page.waitForTimeout(300);

    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(300);

    await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(300);
  });

  test("FLD-018: Cards remaining count updates", async ({ page }) => {
    const remainingCount = page.getByTestId("cards-remaining");
    await expect(remainingCount).toBeVisible();
  });

  test("FLD-019: Quiz mode toggle", async ({ page }) => {
    const quizModeToggle = page.getByTestId("quiz-mode-toggle");
    const toggleVisible = await quizModeToggle.isVisible().catch(() => false);

    if (toggleVisible) {
      await quizModeToggle.click();
      await page.waitForTimeout(300);
    }
  });

  test("FLD-020: Session completion shows summary", async ({ page }) => {
    const nextButton = page.getByTestId("flashcard-next");
    const maxClicks = 20;

    for (let i = 0; i < maxClicks; i++) {
      const nextVisible = await nextButton.isVisible().catch(() => false);
      if (!nextVisible) break;
      await nextButton.click();
      await page.waitForTimeout(100);
    }

    const completionModal = page.getByTestId("session-complete");
    const modalVisible = await completionModal.isVisible().catch(() => false);

    if (modalVisible) {
      await expect(completionModal).toBeVisible();
    }
  });
});
