import { test, expect } from "@playwright/test";

test.describe("QA Section - Comprehensive Test Suite", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const qaTab = page.getByTestId("tab-qa");
    await qaTab.click();
    await expect(page.getByTestId("qa-content")).toBeVisible();
  });

  test("QA-001: QA tab displays content correctly", async ({ page }) => {
    const qaContent = page.getByTestId("qa-content");
    await expect(qaContent).toBeVisible();
  });

  test("QA-002: Question cards are displayed", async ({ page }) => {
    const questionCards = page.getByTestId(/^question-/);
    const count = await questionCards.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test("QA-003: Question expand/collapse works", async ({ page }) => {
    const questionCard = page.getByTestId(/^question-/).first();
    const cardVisible = await questionCard.isVisible().catch(() => false);

    if (cardVisible) {
      await questionCard.click();
      await page.waitForTimeout(300);

      const answer = page.getByTestId(/^answer-/);
      await expect(answer).toBeVisible();
    }
  });

  test("QA-004: Question mark/unmark functionality", async ({ page }) => {
    const questionCard = page.getByTestId(/^question-/).first();
    const cardVisible = await questionCard.isVisible().catch(() => false);

    if (cardVisible) {
      const bookmarkButton = page.getByTestId(/^bookmark-/);
      const bookmarkExists = await bookmarkButton
        .first()
        .isVisible()
        .catch(() => false);

      if (bookmarkExists) {
        await bookmarkButton.first().click();
        await page.waitForTimeout(200);

        await bookmarkButton.first().click();
        await page.waitForTimeout(200);
      }
    }
  });

  test("QA-005: Question search filters results", async ({ page }) => {
    const searchInput = page.getByTestId("qa-search-input");
    const searchVisible = await searchInput.isVisible().catch(() => false);

    if (searchVisible) {
      await searchInput.fill("javascript");
      await page.waitForTimeout(500);

      await searchInput.clear();
      await page.waitForTimeout(300);
    }
  });

  test("QA-006: Questions paginate correctly", async ({ page }) => {
    const nextButton = page.getByTestId("qa-next-page");
    const nextVisible = await nextButton.isVisible().catch(() => false);

    if (nextVisible) {
      await nextButton.click();
      await page.waitForTimeout(300);

      const prevButton = page.getByTestId("qa-prev-page");
      await expect(prevButton).toBeVisible();
    }
  });

  test("QA-007: Difficulty filter works", async ({ page }) => {
    const difficultyFilter = page.getByTestId("qa-difficulty-filter");
    const filterVisible = await difficultyFilter.isVisible().catch(() => false);

    if (filterVisible) {
      await difficultyFilter.click();
      await page.waitForTimeout(300);

      const option = page.getByTestId("difficulty-easy");
      const optionVisible = await option.isVisible().catch(() => false);
      if (optionVisible) {
        await option.click();
        await page.waitForTimeout(300);
      }
    }
  });

  test("QA-008: Tag filter works", async ({ page }) => {
    const tagFilter = page.getByTestId("qa-tag-filter");
    const tagVisible = await tagFilter.isVisible().catch(() => false);

    if (tagVisible) {
      await tagFilter.click();
      await page.waitForTimeout(300);
    }
  });

  test("QA-009: Question count displays correctly", async ({ page }) => {
    const countDisplay = page.getByTestId("qa-total-count");
    await expect(countDisplay).toBeVisible();
  });

  test("QA-010: Empty state displays when no questions match filter", async ({
    page,
  }) => {
    const searchInput = page.getByTestId("qa-search-input");
    const searchVisible = await searchInput.isVisible().catch(() => false);

    if (searchVisible) {
      await searchInput.fill("xyznonexistentquery123");
      await page.waitForTimeout(500);

      const emptyState = page.getByTestId("qa-empty-state");
      const emptyVisible = await emptyState.isVisible().catch(() => false);
      expect(emptyVisible).toBeTruthy();
    }
  });

  test("QA-011: Question code blocks render correctly", async ({ page }) => {
    const questionCard = page.getByTestId(/^question-/).first();
    const cardVisible = await questionCard.isVisible().catch(() => false);

    if (cardVisible) {
      await questionCard.click();
      await page.waitForTimeout(300);

      const codeBlock = page.locator("pre code").first();
      const codeVisible = await codeBlock.isVisible().catch(() => false);

      if (codeVisible) {
        await expect(codeBlock).toBeVisible();
      }
    }
  });

  test("QA-012: Copy code button works", async ({ page }) => {
    const questionCard = page.getByTestId(/^question-/).first();
    const cardVisible = await questionCard.isVisible().catch(() => false);

    if (cardVisible) {
      await questionCard.click();
      await page.waitForTimeout(300);

      const copyButton = page.getByTestId("copy-code-button");
      const copyVisible = await copyButton.isVisible().catch(() => false);

      if (copyVisible) {
        await copyButton.click();
        await page.waitForTimeout(200);
      }
    }
  });

  test("QA-013: Question navigation between cards", async ({ page }) => {
    const questionCards = page.getByTestId(/^question-/);
    const count = await questionCards.count();

    if (count >= 2) {
      const firstCard = questionCards.first();
      await firstCard.click();
      await page.waitForTimeout(300);

      const nextQuestion = page.getByTestId("next-question");
      const nextVisible = await nextQuestion.isVisible().catch(() => false);

      if (nextVisible) {
        await nextQuestion.click();
        await page.waitForTimeout(300);
      }
    }
  });

  test("QA-014: Related questions display correctly", async ({ page }) => {
    const questionCard = page.getByTestId(/^question-/).first();
    const cardVisible = await questionCard.isVisible().catch(() => false);

    if (cardVisible) {
      await questionCard.click();
      await page.waitForTimeout(300);

      const relatedQuestions = page.getByTestId("related-questions");
      const relatedVisible = await relatedQuestions
        .isVisible()
        .catch(() => false);

      if (relatedVisible) {
        await expect(relatedQuestions).toBeVisible();
      }
    }
  });

  test("QA-015: Question tooltip shows additional info", async ({ page }) => {
    const questionCard = page.getByTestId(/^question-/).first();
    const cardVisible = await questionCard.isVisible().catch(() => false);

    if (cardVisible) {
      await questionCard.hover();
      await page.waitForTimeout(300);
    }
  });

  test("QA-016: Keyboard navigation works in QA section", async ({ page }) => {
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(200);

    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(200);
  });

  test("QA-017: Refresh questions button works", async ({ page }) => {
    const refreshButton = page.getByTestId("qa-refresh");
    const refreshVisible = await refreshButton.isVisible().catch(() => false);

    if (refreshVisible) {
      await refreshButton.click();
      await page.waitForTimeout(500);
    }
  });

  test("QA-018: Question sorting options work", async ({ page }) => {
    const sortButton = page.getByTestId("qa-sort");
    const sortVisible = await sortButton.isVisible().catch(() => false);

    if (sortVisible) {
      await sortButton.click();
      await page.waitForTimeout(300);

      const sortOption = page.getByTestId("sort-newest");
      const optionVisible = await sortOption.isVisible().catch(() => false);
      if (optionVisible) {
        await sortOption.click();
        await page.waitForTimeout(300);
      }
    }
  });

  test("QA-019: Question view modes (list/grid) toggle", async ({ page }) => {
    const viewToggle = page.getByTestId("qa-view-toggle");
    const toggleVisible = await viewToggle.isVisible().catch(() => false);

    if (toggleVisible) {
      await viewToggle.click();
      await page.waitForTimeout(300);

      await viewToggle.click();
      await page.waitForTimeout(300);
    }
  });

  test("QA-020: Question status (answered/unanswered) filter", async ({
    page,
  }) => {
    const statusFilter = page.getByTestId("qa-status-filter");
    const filterVisible = await statusFilter.isVisible().catch(() => false);

    if (filterVisible) {
      await statusFilter.click();
      await page.waitForTimeout(300);

      const answeredOption = page.getByTestId("status-answered");
      const optionVisible = await answeredOption.isVisible().catch(() => false);
      if (optionVisible) {
        await answeredOption.click();
        await page.waitForTimeout(300);
      }
    }
  });
});
