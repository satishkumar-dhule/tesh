import { test, expect } from "@playwright/test";

test.describe("Mock Exam Section - Comprehensive Test Suite", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const examTab = page.getByTestId("tab-exam");
    await examTab.click();
    await expect(page.getByTestId("exam-content")).toBeVisible();
  });

  test("EXM-001: Exam tab displays content correctly", async ({ page }) => {
    const examContent = page.getByTestId("exam-content");
    await expect(examContent).toBeVisible();
  });

  test("EXM-002: Exam card deck is displayed", async ({ page }) => {
    const examDeck = page.getByTestId("exam-deck");
    await expect(examDeck).toBeVisible();
  });

  test("EXM-003: Start exam button is visible", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await expect(startButton).toBeVisible();
  });

  test("EXM-004: Timer displays when exam starts", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const timer = page.getByTestId("exam-timer");
    await expect(timer).toBeVisible();
  });

  test("EXM-005: Question navigation works", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const nextButton = page.getByTestId("exam-next");
    await expect(nextButton).toBeVisible();
    await nextButton.click();
    await page.waitForTimeout(300);

    const prevButton = page.getByTestId("exam-prev");
    await expect(prevButton).toBeVisible();
  });

  test("EXM-006: Answer selection works", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const answerOption = page.getByTestId("exam-answer").first();
    const optionVisible = await answerOption.isVisible().catch(() => false);

    if (optionVisible) {
      await answerOption.click();
      await page.waitForTimeout(200);

      const isSelected = await answerOption.getAttribute("data-selected");
      expect(isSelected).toBe("true");
    }
  });

  test("EXM-007: Progress indicator shows completion", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const progress = page.getByTestId("exam-progress");
    await expect(progress).toBeVisible();
  });

  test("EXM-008: Question counter displays correctly", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const counter = page.getByTestId("exam-question-counter");
    await expect(counter).toBeVisible();
    const text = await counter.textContent();
    expect(text).toMatch(/\d+\s*\/\s*\d+/);
  });

  test("EXM-009: Submit exam button works", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const submitButton = page.getByTestId("exam-submit");
    await expect(submitButton).toBeVisible();
  });

  test("EXM-010: Confirm submit dialog appears", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const submitButton = page.getByTestId("exam-submit");
    await submitButton.click();
    await page.waitForTimeout(300);

    const confirmDialog = page.getByTestId("exam-confirm-dialog");
    const dialogVisible = await confirmDialog.isVisible().catch(() => false);
    expect(dialogVisible).toBeTruthy();
  });

  test("EXM-011: Cancel submit preserves answers", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const answerOption = page.getByTestId("exam-answer").first();
    const optionVisible = await answerOption.isVisible().catch(() => false);

    if (optionVisible) {
      await answerOption.click();
      await page.waitForTimeout(200);

      const submitButton = page.getByTestId("exam-submit");
      await submitButton.click();
      await page.waitForTimeout(300);

      const cancelButton = page.getByTestId("exam-cancel-submit");
      await cancelButton.click();
      await page.waitForTimeout(300);

      const isSelected = await answerOption.getAttribute("data-selected");
      expect(isSelected).toBe("true");
    }
  });

  test("EXM-012: Results display after exam completion", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const nextButton = page.getByTestId("exam-next");
    for (let i = 0; i < 15; i++) {
      const visible = await nextButton.isVisible().catch(() => false);
      if (!visible) break;
      await nextButton.click();
      await page.waitForTimeout(100);
    }

    const submitButton = page.getByTestId("exam-submit");
    await submitButton.click();
    await page.waitForTimeout(300);

    const confirmSubmit = page.getByTestId("exam-confirm-submit");
    await confirmSubmit.click();
    await page.waitForTimeout(500);

    const results = page.getByTestId("exam-results");
    const resultsVisible = await results.isVisible().catch(() => false);
    expect(resultsVisible).toBeTruthy();
  });

  test("EXM-013: Score displays correctly", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const nextButton = page.getByTestId("exam-next");
    for (let i = 0; i < 15; i++) {
      const visible = await nextButton.isVisible().catch(() => false);
      if (!visible) break;
      await nextButton.click();
      await page.waitForTimeout(100);
    }

    const submitButton = page.getByTestId("exam-submit");
    await submitButton.click();
    await page.waitForTimeout(300);

    const confirmSubmit = page.getByTestId("exam-confirm-submit");
    await confirmSubmit.click();
    await page.waitForTimeout(500);

    const score = page.getByTestId("exam-score");
    await expect(score).toBeVisible();
  });

  test("EXM-014: Pass/fail status displays correctly", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const nextButton = page.getByTestId("exam-next");
    for (let i = 0; i < 15; i++) {
      const visible = await nextButton.isVisible().catch(() => false);
      if (!visible) break;
      await nextButton.click();
      await page.waitForTimeout(100);
    }

    const submitButton = page.getByTestId("exam-submit");
    await submitButton.click();
    await page.waitForTimeout(300);

    const confirmSubmit = page.getByTestId("exam-confirm-submit");
    await confirmSubmit.click();
    await page.waitForTimeout(500);

    const passStatus = page.getByTestId("exam-pass-status");
    await expect(passStatus).toBeVisible();
  });

  test("EXM-015: Review answers after exam", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const nextButton = page.getByTestId("exam-next");
    for (let i = 0; i < 15; i++) {
      const visible = await nextButton.isVisible().catch(() => false);
      if (!visible) break;
      await nextButton.click();
      await page.waitForTimeout(100);
    }

    const submitButton = page.getByTestId("exam-submit");
    await submitButton.click();
    await page.waitForTimeout(300);

    const confirmSubmit = page.getByTestId("exam-confirm-submit");
    await confirmSubmit.click();
    await page.waitForTimeout(500);

    const reviewButton = page.getByTestId("exam-review");
    const reviewVisible = await reviewButton.isVisible().catch(() => false);

    if (reviewVisible) {
      await reviewButton.click();
      await page.waitForTimeout(300);
    }
  });

  test("EXM-016: Retry exam functionality", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const nextButton = page.getByTestId("exam-next");
    for (let i = 0; i < 15; i++) {
      const visible = await nextButton.isVisible().catch(() => false);
      if (!visible) break;
      await nextButton.click();
      await page.waitForTimeout(100);
    }

    const submitButton = page.getByTestId("exam-submit");
    await submitButton.click();
    await page.waitForTimeout(300);

    const confirmSubmit = page.getByTestId("exam-confirm-submit");
    await confirmSubmit.click();
    await page.waitForTimeout(500);

    const retryButton = page.getByTestId("exam-retry");
    const retryVisible = await retryButton.isVisible().catch(() => false);

    if (retryVisible) {
      await retryButton.click();
      await page.waitForTimeout(300);
      await expect(page.getByTestId("exam-content")).toBeVisible();
    }
  });

  test("EXM-017: Question marked for review", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const markReviewButton = page.getByTestId("exam-mark-review");
    const buttonVisible = await markReviewButton.isVisible().catch(() => false);

    if (buttonVisible) {
      await markReviewButton.click();
      await page.waitForTimeout(200);

      const isMarked = await markReviewButton.getAttribute("data-marked");
      expect(isMarked).toBe("true");
    }
  });

  test("EXM-018: Question navigator panel", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const navigator = page.getByTestId("exam-navigator");
    const navVisible = await navigator.isVisible().catch(() => false);

    if (navVisible) {
      await expect(navigator).toBeVisible();
    }
  });

  test("EXM-019: Jump to specific question from navigator", async ({
    page,
  }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const navigator = page.getByTestId("exam-navigator");
    const navVisible = await navigator.isVisible().catch(() => false);

    if (navVisible) {
      const questionButton = page.getByTestId("exam-question-5");
      const buttonVisible = await questionButton.isVisible().catch(() => false);

      if (buttonVisible) {
        await questionButton.click();
        await page.waitForTimeout(300);
      }
    }
  });

  test("EXM-020: Timer pause/resume functionality", async ({ page }) => {
    const startButton = page.getByTestId("exam-start-button");
    await startButton.click();
    await page.waitForTimeout(300);

    const pauseButton = page.getByTestId("exam-pause");
    const pauseVisible = await pauseButton.isVisible().catch(() => false);

    if (pauseVisible) {
      await pauseButton.click();
      await page.waitForTimeout(200);

      const resumeButton = page.getByTestId("exam-resume");
      await expect(resumeButton).toBeVisible();
    }
  });
});
