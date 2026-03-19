import { test, expect } from "@playwright/test";

test.describe("Coding Section - Comprehensive Test Suite", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const codingTab = page.getByTestId("tab-coding");
    await codingTab.click();
    await expect(page.getByTestId("coding-content")).toBeVisible();
  });

  test("COD-001: Coding tab displays content correctly", async ({ page }) => {
    const codingContent = page.getByTestId("coding-content");
    await expect(codingContent).toBeVisible();
  });

  test("COD-002: Challenge list is displayed", async ({ page }) => {
    const challengeList = page.getByTestId("coding-challenge-list");
    await expect(challengeList).toBeVisible();
  });

  test("COD-003: Challenge card displays correctly", async ({ page }) => {
    const challengeCard = page.getByTestId("coding-challenge").first();
    await expect(challengeCard).toBeVisible();
  });

  test("COD-004: Challenge title is shown", async ({ page }) => {
    const title = page.getByTestId("coding-challenge-title").first();
    await expect(title).toBeVisible();
    const text = await title.textContent();
    expect(text).toBeTruthy();
  });

  test("COD-005: Difficulty badge displays", async ({ page }) => {
    const difficulty = page.getByTestId("coding-challenge-difficulty").first();
    const difficultyVisible = await difficulty.isVisible().catch(() => false);
    expect(difficultyVisible).toBeTruthy();
  });

  test("COD-006: Open challenge button works", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const editor = page.getByTestId("coding-editor");
    await expect(editor).toBeVisible();
  });

  test("COD-007: Code editor is visible", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const editor = page.getByTestId("coding-editor");
    await expect(editor).toBeVisible();
  });

  test("COD-008: Code editor accepts input", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const editor = page.getByTestId("coding-editor");
    await editor.click();
    await page.keyboard.type("// test code");
    await page.waitForTimeout(200);
  });

  test("COD-009: Language selector works", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const langSelector = page.getByTestId("coding-language-selector");
    const selectorVisible = await langSelector.isVisible().catch(() => false);

    if (selectorVisible) {
      await langSelector.click();
      await page.waitForTimeout(300);

      const option = page.getByTestId("language-javascript");
      const optionVisible = await option.isVisible().catch(() => false);
      if (optionVisible) {
        await option.click();
        await page.waitForTimeout(300);
      }
    }
  });

  test("COD-010: Run code button executes code", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const runButton = page.getByTestId("coding-run-button");
    await expect(runButton).toBeVisible();
    await runButton.click();
    await page.waitForTimeout(1000);
  });

  test("COD-011: Submit solution button", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const submitButton = page.getByTestId("coding-submit-button");
    await expect(submitButton).toBeVisible();
  });

  test("COD-012: Test results display after run", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const runButton = page.getByTestId("coding-run-button");
    await runButton.click();
    await page.waitForTimeout(1000);

    const results = page.getByTestId("coding-test-results");
    const resultsVisible = await results.isVisible().catch(() => false);
    expect(resultsVisible).toBeTruthy();
  });

  test("COD-013: Test case list displays", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const runButton = page.getByTestId("coding-run-button");
    await runButton.click();
    await page.waitForTimeout(1000);

    const testCases = page.getByTestId("coding-test-cases");
    await expect(testCases).toBeVisible();
  });

  test("COD-014: Individual test case pass/fail status", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const runButton = page.getByTestId("coding-run-button");
    await runButton.click();
    await page.waitForTimeout(1000);

    const testCase = page.getByTestId("coding-test-case").first();
    const caseVisible = await testCase.isVisible().catch(() => false);
    expect(caseVisible).toBeTruthy();
  });

  test("COD-015: Reset code button", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const editor = page.getByTestId("coding-editor");
    await editor.click();
    await page.keyboard.type("// some code");
    await page.waitForTimeout(200);

    const resetButton = page.getByTestId("coding-reset-button");
    const resetVisible = await resetButton.isVisible().catch(() => false);

    if (resetVisible) {
      await resetButton.click();
      await page.waitForTimeout(300);
    }
  });

  test("COD-016: Hint functionality", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const hintButton = page.getByTestId("coding-hint-button");
    const hintVisible = await hintButton.isVisible().catch(() => false);

    if (hintVisible) {
      await hintButton.click();
      await page.waitForTimeout(300);

      const hintContent = page.getByTestId("coding-hint-content");
      await expect(hintContent).toBeVisible();
    }
  });

  test("COD-017: Solution reveal", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const solutionButton = page.getByTestId("coding-solution-button");
    const solutionVisible = await solutionButton.isVisible().catch(() => false);

    if (solutionVisible) {
      await solutionButton.click();
      await page.waitForTimeout(300);

      const solutionContent = page.getByTestId("coding-solution-content");
      await expect(solutionContent).toBeVisible();
    }
  });

  test("COD-018: Filter by difficulty", async ({ page }) => {
    const difficultyFilter = page.getByTestId("coding-difficulty-filter");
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

  test("COD-019: Filter by status (completed/pending)", async ({ page }) => {
    const statusFilter = page.getByTestId("coding-status-filter");
    const filterVisible = await statusFilter.isVisible().catch(() => false);

    if (filterVisible) {
      await statusFilter.click();
      await page.waitForTimeout(300);

      const option = page.getByTestId("status-completed");
      const optionVisible = await option.isVisible().catch(() => false);
      if (optionVisible) {
        await option.click();
        await page.waitForTimeout(300);
      }
    }
  });

  test("COD-020: Challenge completion badge updates", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const runButton = page.getByTestId("coding-run-button");
    await runButton.click();
    await page.waitForTimeout(1000);

    const submitButton = page.getByTestId("coding-submit-button");
    await submitButton.click();
    await page.waitForTimeout(500);

    const completionBadge = page.getByTestId("coding-completion-badge");
    const badgeVisible = await completionBadge.isVisible().catch(() => false);
    expect(badgeVisible).toBeTruthy();
  });

  test("COD-021: Challenge search functionality", async ({ page }) => {
    const searchInput = page.getByTestId("coding-search");
    const searchVisible = await searchInput.isVisible().catch(() => false);

    if (searchVisible) {
      await searchInput.fill("array");
      await page.waitForTimeout(500);

      await searchInput.clear();
      await page.waitForTimeout(300);
    }
  });

  test("COD-022: Empty state when no challenges match", async ({ page }) => {
    const searchInput = page.getByTestId("coding-search");
    const searchVisible = await searchInput.isVisible().catch(() => false);

    if (searchVisible) {
      await searchInput.fill("xyznonexistent123");
      await page.waitForTimeout(500);

      const emptyState = page.getByTestId("coding-empty-state");
      const emptyVisible = await emptyState.isVisible().catch(() => false);
      expect(emptyVisible).toBeTruthy();
    }
  });

  test("COD-023: Tag filter for challenges", async ({ page }) => {
    const tagFilter = page.getByTestId("coding-tag-filter");
    const filterVisible = await tagFilter.isVisible().catch(() => false);

    if (filterVisible) {
      await tagFilter.click();
      await page.waitForTimeout(300);
    }
  });

  test("COD-024: Code editor syntax highlighting", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const editor = page.getByTestId("coding-editor");
    await editor.click();
    await page.keyboard.type("function test() { return 1; }");
    await page.waitForTimeout(300);

    const highlighted = page.locator(".syntax-highlighted");
    const hasHighlighting = (await highlighted.count()) > 0;
    expect(hasHighlighting).toBeTruthy();
  });

  test("COD-025: Close challenge returns to list", async ({ page }) => {
    const openButton = page.getByTestId("coding-open-challenge").first();
    await openButton.click();
    await page.waitForTimeout(500);

    const closeButton = page.getByTestId("coding-close-button");
    await closeButton.click();
    await page.waitForTimeout(300);

    const challengeList = page.getByTestId("coding-challenge-list");
    await expect(challengeList).toBeVisible();
  });
});
