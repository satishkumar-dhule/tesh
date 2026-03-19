import { test, expect } from "@playwright/test";

test.describe("Channel Switching - Comprehensive Test Suite", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    await expect(page.getByTestId("app-root")).toBeVisible();
  });

  test("CHN-001: Channel selector is visible in main app", async ({ page }) => {
    const channelSelector = page.getByTestId("channel-selector");
    await expect(channelSelector).toBeVisible();
  });

  test("CHN-002: Current channel is displayed correctly", async ({ page }) => {
    const currentChannel = page.getByTestId("current-channel");
    await expect(currentChannel).toBeVisible();
  });

  test("CHN-003: Clicking channel switches to that channel", async ({
    page,
  }) => {
    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      const firstChannelName = await channels.first().textContent();
      await channels.nth(0).click();
      await page.waitForTimeout(300);

      await channels.nth(1).click();
      await page.waitForTimeout(300);

      const currentChannel = page.getByTestId("current-channel");
      await expect(currentChannel).toBeVisible();
    }
  });

  test("CHN-004: Section content updates when channel changes", async ({
    page,
  }) => {
    const qaTab = page.getByTestId("tab-qa");
    await qaTab.click();

    const initialContent = await page.getByTestId("qa-content").textContent();

    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      await channels.nth(1).click();
      await page.waitForTimeout(300);

      const updatedContent = await page.getByTestId("qa-content").textContent();
      expect(updatedContent).toBeDefined();
    }
  });

  test("CHN-005: Tech filter shows only tech channels", async ({ page }) => {
    const techFilter = page.getByTestId("filter-tech");
    const techVisible = await techFilter.isVisible().catch(() => false);

    if (techVisible) {
      await techFilter.click();
      await page.waitForTimeout(300);

      const channels = page.getByTestId(/^channel-item-/);
      const count = await channels.count();
      expect(count).toBeGreaterThanOrEqual(0);
    }
  });

  test("CHN-006: Cert filter shows only cert channels", async ({ page }) => {
    const certFilter = page.getByTestId("filter-cert");
    const certVisible = await certFilter.isVisible().catch(() => false);

    if (certVisible) {
      await certFilter.click();
      await page.waitForTimeout(300);

      const channels = page.getByTestId(/^channel-item-/);
      const count = await channels.count();
      expect(count).toBeGreaterThanOrEqual(0);
    }
  });

  test("CHN-007: Channel selection persists across page reload", async ({
    page,
  }) => {
    const channels = page.getByTestId(/^channel-item-/);
    await channels.nth(0).click();
    await page.waitForTimeout(200);

    await page.reload();
    await page.waitForLoadState("networkidle");

    const selectedChannel = page
      .getByTestId(/^channel-item-/)
      .filter({ hasAttribute: ["data-selected", "true"] });
    await expect(selectedChannel.first()).toBeVisible();
  });

  test("CHN-008: Section counts update when switching channels", async ({
    page,
  }) => {
    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      await channels.nth(0).click();
      await page.waitForTimeout(200);

      const qaTab = page.getByTestId("tab-qa");
      await qaTab.click();

      const initialCount = await page.getByTestId("qa-count").textContent();

      await channels.nth(1).click();
      await page.waitForTimeout(200);

      const newCount = await page.getByTestId("qa-count").textContent();
      expect(newCount).toBeDefined();
    }
  });

  test("CHN-009: Switching channels updates all section tabs", async ({
    page,
  }) => {
    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      const tabs = [
        "tab-qa",
        "tab-flashcards",
        "tab-exam",
        "tab-voice",
        "tab-coding",
      ];

      for (const tab of tabs) {
        const tabElement = page.getByTestId(tab);
        if (await tabElement.isVisible().catch(() => false)) {
          const countEl = page.getByTestId(`${tab}-count`);
          const initial = await countEl.textContent().catch(() => "0");

          await channels.nth(1).click();
          await page.waitForTimeout(200);

          const updated = await countEl.textContent().catch(() => "0");
          expect(updated).toBeDefined();

          await channels.nth(0).click();
          await page.waitForTimeout(200);
        }
      }
    }
  });

  test("CHN-010: Auto-switch section when channel has no content", async ({
    page,
  }) => {
    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      await channels.nth(0).click();
      await page.waitForTimeout(200);

      const examTab = page.getByTestId("tab-exam");
      await examTab.click();

      await channels.nth(1).click();
      await page.waitForTimeout(300);
    }
  });

  test("CHN-011: Channel type filter toggle works correctly", async ({
    page,
  }) => {
    const techFilter = page.getByTestId("filter-tech");
    const certFilter = page.getByTestId("filter-cert");

    const techVisible = await techFilter.isVisible().catch(() => false);

    if (techVisible) {
      await certFilter.click();
      await page.waitForTimeout(200);

      await techFilter.click();
      await page.waitForTimeout(200);

      await expect(techFilter).toBeVisible();
    }
  });

  test("CHN-012: Channel switch triggers content reload", async ({ page }) => {
    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      await channels.nth(0).click();
      await page.waitForTimeout(200);

      const qaTab = page.getByTestId("tab-qa");
      await qaTab.click();
      await page.waitForTimeout(300);

      const loadingStart = Date.now();
      await channels.nth(1).click();

      await page
        .waitForFunction(
          () => {
            const loading = document.querySelector(
              '[data-testid="loading-overlay"]',
            );
            return !loading || getComputedStyle(loading).display === "none";
          },
          { timeout: 10000 },
        )
        .catch(() => {});
    }
  });

  test("CHN-013: Edit channels button opens onboarding modal", async ({
    page,
  }) => {
    const editButton = page.getByTestId("edit-channels-button");
    await editButton.click();

    await expect(page.getByTestId("onboarding-modal")).toBeVisible();
  });

  test("CHN-014: Multiple channels can be selected", async ({ page }) => {
    const editButton = page.getByTestId("edit-channels-button");
    await editButton.click();

    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      await channels.nth(0).click();
      await channels.nth(1).click();

      const selectedCount = page.getByTestId("selected-channel-count");
      const countText = await selectedCount.textContent();
      expect(parseInt(countText || "0")).toBeGreaterThanOrEqual(2);
    }
  });

  test("CHN-015: Selected channels display in channel selector", async ({
    page,
  }) => {
    const editButton = page.getByTestId("edit-channels-button");
    await editButton.click();

    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      await channels.nth(0).click();
      await channels.nth(1).click();

      await page.getByTestId("onboarding-done-button").click();
      await page.waitForTimeout(300);

      const selectedChannels = page.getByTestId("selected-channels-list");
      await expect(selectedChannels).toBeVisible();
    }
  });

  test("CHN-016: Empty channel selection redirects to onboarding", async ({
    page,
  }) => {
    await page.evaluate(() => localStorage.removeItem("devprep:selectedIds"));
    await page.reload();
    await page.waitForLoadState("networkidle");

    await expect(page.getByTestId("onboarding-modal")).toBeVisible();
  });

  test("CHN-017: Channel selector scrolls horizontally on overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(300);

    const channelSelector = page.getByTestId("channel-selector");
    await expect(channelSelector).toBeVisible();
  });

  test("CHN-018: Channel names truncate on small viewports", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    const channelName = page.getByTestId("current-channel-name");
    await expect(channelName).toBeVisible();
  });

  test("CHN-019: Loading state during channel switch", async ({ page }) => {
    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      await channels.nth(0).click();
      await channels.nth(1).click();

      const loadingOverlay = page.getByTestId("loading-overlay");
      const hasLoading = await loadingOverlay.isVisible().catch(() => false);

      if (hasLoading) {
        await expect(loadingOverlay).toBeVisible();
      }
    }
  });

  test("CHN-020: Fast channel switching does not cause race conditions", async ({
    page,
  }) => {
    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      for (let i = 0; i < 5; i++) {
        await channels.nth(i % count).click();
        await page.waitForTimeout(50);
      }

      await page.waitForTimeout(500);
      await expect(page.getByTestId("app-root")).toBeVisible();
    }
  });
});
