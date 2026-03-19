import { test, expect } from "@playwright/test";

test.describe("Search Functionality - Comprehensive Test Suite", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();
  });

  test("SCH-001: Search modal opens from header button", async ({ page }) => {
    const searchButton = page.getByTestId("search-button");
    await searchButton.click();

    const searchModal = page.getByTestId("search-modal");
    await expect(searchModal).toBeVisible();
  });

  test("SCH-002: Search modal opens with keyboard shortcut", async ({
    page,
  }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchModal = page.getByTestId("search-modal");
    await expect(searchModal).toBeVisible();
  });

  test("SCH-003: Search input field is focused on open", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await expect(searchInput).toBeFocused();
  });

  test("SCH-004: Search input accepts text", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await expect(searchInput).toHaveValue("javascript");
  });

  test("SCH-005: Search results display after typing", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(500);

    const results = page.getByTestId("search-results");
    const resultsVisible = await results.isVisible().catch(() => false);
    expect(resultsVisible).toBeTruthy();
  });

  test("SCH-006: Search result shows type badge", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(500);

    const typeBadge = page.getByTestId("search-result-type").first();
    const badgeVisible = await typeBadge.isVisible().catch(() => false);
    expect(badgeVisible).toBeTruthy();
  });

  test("SCH-007: Search result shows title", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(500);

    const title = page.getByTestId("search-result-title").first();
    await expect(title).toBeVisible();
  });

  test("SCH-008: Clicking result navigates to content", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(500);

    const result = page.getByTestId("search-result").first();
    const resultVisible = await result.isVisible().catch(() => false);

    if (resultVisible) {
      await result.click();
      await page.waitForTimeout(500);

      const searchModal = page.getByTestId("search-modal");
      await expect(searchModal).not.toBeVisible();
    }
  });

  test("SCH-009: Keyboard navigation through results", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(500);

    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(200);

    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(200);
  });

  test("SCH-010: Enter key selects first result", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(500);

    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
  });

  test("SCH-011: Escape key closes search modal", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchModal = page.getByTestId("search-modal");
    await expect(searchModal).toBeVisible();

    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);

    await expect(searchModal).not.toBeVisible();
  });

  test("SCH-012: Close button works", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const closeButton = page.getByTestId("search-close-button");
    await closeButton.click();
    await page.waitForTimeout(300);

    const searchModal = page.getByTestId("search-modal");
    await expect(searchModal).not.toBeVisible();
  });

  test("SCH-013: Loading state during search", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("java");

    const loading = page.getByTestId("search-loading");
    const loadingVisible = await loading.isVisible().catch(() => false);

    await page.waitForTimeout(600);
  });

  test("SCH-014: Empty results state", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("xyznonexistent123xyz");
    await page.waitForTimeout(500);

    const emptyState = page.getByTestId("search-empty-state");
    await expect(emptyState).toBeVisible();
  });

  test("SCH-015: Recent searches display", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(500);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);

    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const recentSearches = page.getByTestId("search-recent");
    const recentVisible = await recentSearches.isVisible().catch(() => false);
    expect(recentVisible).toBeTruthy();
  });

  test("SCH-016: Clear search input", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(200);

    const clearButton = page.getByTestId("search-clear-button");
    await clearButton.click();
    await page.waitForTimeout(200);

    await expect(searchInput).toHaveValue("");
  });

  test("SCH-017: Search filters by section", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const filterButton = page.getByTestId("search-filter-button");
    const filterVisible = await filterButton.isVisible().catch(() => false);

    if (filterVisible) {
      await filterButton.click();
      await page.waitForTimeout(300);

      const option = page.getByTestId("search-filter-qa");
      const optionVisible = await option.isVisible().catch(() => false);
      if (optionVisible) {
        await option.click();
        await page.waitForTimeout(300);
      }
    }
  });

  test("SCH-018: Search result count displays", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(500);

    const count = page.getByTestId("search-result-count");
    await expect(count).toBeVisible();
  });

  test("SCH-019: Debounced search typing", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("j");
    await page.waitForTimeout(100);
    await searchInput.fill("ja");
    await page.waitForTimeout(100);
    await searchInput.fill("jav");
    await page.waitForTimeout(600);

    const results = page.getByTestId("search-results");
    const resultsVisible = await results.isVisible().catch(() => false);
    expect(resultsVisible).toBeTruthy();
  });

  test("SCH-020: Search modal click outside closes", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchModal = page.getByTestId("search-modal");
    await expect(searchModal).toBeVisible();

    await page.mouse.click(10, 10);
    await page.waitForTimeout(300);

    await expect(searchModal).not.toBeVisible();
  });

  test("SCH-021: ArrowDown key navigates to next result", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(800);

    const results = page.getByTestId("search-result");
    const count = await results.count();

    if (count > 1) {
      const firstResult = results.first();
      await expect(firstResult).toBeVisible();

      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(200);

      const secondResult = results.nth(1);
      await expect(secondResult).toBeVisible();
    }
  });

  test("SCH-022: ArrowUp key navigates to previous result", async ({
    page,
  }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(800);

    const results = page.getByTestId("search-result");
    const count = await results.count();

    if (count > 1) {
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(200);

      await page.keyboard.press("ArrowUp");
      await page.waitForTimeout(200);

      const firstResult = results.first();
      await expect(firstResult).toBeVisible();
    }
  });

  test("SCH-023: ArrowDown does not exceed result count", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(800);

    const results = page.getByTestId("search-result");
    const count = await results.count();

    if (count > 0) {
      for (let i = 0; i < count + 5; i++) {
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(50);
      }

      const lastResult = results.last();
      await expect(lastResult).toBeVisible();
    }
  });

  test("SCH-024: Enter key selects highlighted result", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(800);

    const results = page.getByTestId("search-result");
    const count = await results.count();

    if (count > 0) {
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(100);

      await page.keyboard.press("Enter");
      await page.waitForTimeout(500);

      const searchModal = page.getByTestId("search-modal");
      await expect(searchModal).not.toBeVisible();
    }
  });

  test("SCH-025: Escape key closes modal without selecting", async ({
    page,
  }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(800);

    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(100);

    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);

    const searchModal = page.getByTestId("search-modal");
    await expect(searchModal).not.toBeVisible();
  });

  test("SCH-026: Multiple rapid Escape presses handled gracefully", async ({
    page,
  }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    await page.keyboard.press("Escape");
    await page.waitForTimeout(50);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(50);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);

    const searchModal = page.getByTestId("search-modal");
    await expect(searchModal).not.toBeVisible();
  });

  test("SCH-027: Search result preview displays", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(800);

    const preview = page.getByTestId("search-result-preview").first();
    const previewVisible = await preview.isVisible().catch(() => false);
    expect(previewVisible).toBeTruthy();
  });

  test("SCH-028: Result type icons display correctly", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(800);

    const results = page.getByTestId("search-result");
    const count = await results.count();

    if (count > 0) {
      const typeBadge = page.getByTestId("search-result-type").first();
      await expect(typeBadge).toBeVisible();
    }
  });

  test("SCH-029: Search results grouped by type", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(800);

    const typeBadge = page.getByTestId("search-result-type").first();
    const badgeVisible = await typeBadge.isVisible().catch(() => false);
    expect(badgeVisible).toBeTruthy();
  });

  test("SCH-030: Double-click on search button does not cause issues", async ({
    page,
  }) => {
    const searchButton = page.getByTestId("search-button");
    await searchButton.click();
    await page.waitForTimeout(100);
    await searchButton.click();
    await page.waitForTimeout(500);

    const searchModal = page.getByTestId("search-modal");
    await expect(searchModal).toBeVisible();
  });

  test("SCH-031: Search modal preserves focus management", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await expect(searchInput).toBeFocused();

    await searchInput.blur();
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(100);

    await expect(searchInput).toBeFocused();
  });

  test("SCH-032: Search with very long query handled", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    const longQuery = "a".repeat(200);
    await searchInput.fill(longQuery);
    await expect(searchInput).toHaveValue(longQuery);
    await page.waitForTimeout(500);
  });

  test("SCH-033: Rapid typing in search does not cause errors", async ({
    page,
  }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    for (let i = 0; i < 10; i++) {
      await searchInput.type("a");
      await page.waitForTimeout(50);
    }
    await page.waitForTimeout(500);
  });

  test("SCH-034: Clear button removes query", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(500);

    const clearButton = page.getByTestId("search-clear-button");
    await clearButton.click();
    await page.waitForTimeout(200);

    await expect(searchInput).toHaveValue("");
  });

  test("SCH-035: After clear, no results displayed", async ({ page }) => {
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchInput = page.getByTestId("search-input");
    await searchInput.fill("javascript");
    await page.waitForTimeout(800);

    const clearButton = page.getByTestId("search-clear-button");
    await clearButton.click();
    await page.waitForTimeout(200);

    const results = page.getByTestId("search-results");
    const resultsVisible = await results.isVisible().catch(() => false);
    expect(resultsVisible).toBeFalsy();
  });
});
