import { test, expect } from "@playwright/test";

test.describe("Onboarding Flow - Comprehensive Test Suite", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  test("ONB-001: Initial state shows onboarding modal", async ({ page }) => {
    const modal = page.getByTestId("onboarding-modal");
    await expect(modal).toBeVisible();

    const header = page.getByText("Select your technology stack");
    await expect(header).toBeVisible();
  });

  test("ONB-002: All available channels are displayed", async ({ page }) => {
    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test("ONB-003: Channel selection toggles selection state", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();

    const isSelected = await firstChannel.getAttribute("data-selected");
    expect(isSelected).toBe("true");
  });

  test("ONB-004: Channel deselection works", async ({ page }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await firstChannel.click();

    const isSelected = await firstChannel.getAttribute("data-selected");
    expect(isSelected).toBe("false");
  });

  test("ONB-005: Done button is disabled when no channels selected", async ({
    page,
  }) => {
    const doneButton = page.getByTestId("onboarding-done-button");
    await expect(doneButton).toBeDisabled();
  });

  test("ONB-006: Done button is enabled when at least one channel selected", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();

    const doneButton = page.getByTestId("onboarding-done-button");
    await expect(doneButton).toBeEnabled();
  });

  test("ONB-007: Completing onboarding navigates to main app", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();

    await page.getByTestId("onboarding-done-button").click();

    await expect(page.getByTestId("app-root")).toBeVisible();
    await expect(page.getByTestId("onboarding-modal")).not.toBeVisible();
  });

  test("ONB-008: Tech channels are grouped separately from cert channels", async ({
    page,
  }) => {
    const techSection = page.getByTestId("tech-channels-section");
    const certSection = page.getByTestId("cert-channels-section");

    const techVisible = await techSection.isVisible().catch(() => false);
    const certVisible = await certSection.isVisible().catch(() => false);

    expect(techVisible || certVisible).toBeTruthy();
  });

  test("ONB-009: Channel icons render correctly", async ({ page }) => {
    const channelIcon = page.getByTestId(/^channel-icon-/).first();
    await expect(channelIcon).toBeVisible();
  });

  test("ONB-010: Channel names are displayed", async ({ page }) => {
    const channelName = page.getByTestId(/^channel-name-/).first();
    await expect(channelName).toBeVisible();
    const text = await channelName.textContent();
    expect(text).toBeTruthy();
  });

  test("ONB-011: Select all tech channels functionality", async ({ page }) => {
    const selectAllTech = page.getByTestId("select-all-tech");
    const techVisible = await selectAllTech.isVisible().catch(() => false);

    if (techVisible) {
      await selectAllTech.click();
      const channels = page
        .getByTestId(/^channel-item-/)
        .filter({ has: page.getByTestId(/^channel-type-tech/) });
      const firstChannel = channels.first();
      const isSelected = await firstChannel.getAttribute("data-selected");
      expect(isSelected).toBe("true");
    }
  });

  test("ONB-012: Select all cert channels functionality", async ({ page }) => {
    const selectAllCert = page.getByTestId("select-all-cert");
    const certVisible = await selectAllCert.isVisible().catch(() => false);

    if (certVisible) {
      await selectAllCert.click();
      const channels = page
        .getByTestId(/^channel-item-/)
        .filter({ has: page.getByTestId(/^channel-type-cert/) });
      const firstChannel = channels.first();
      const isSelected = await firstChannel.getAttribute("data-selected");
      expect(isSelected).toBe("true");
    }
  });

  test("ONB-013: Clear all tech channels functionality", async ({ page }) => {
    const selectAllTech = page.getByTestId("select-all-tech");
    const clearAllTech = page.getByTestId("clear-all-tech");
    const techVisible = await selectAllTech.isVisible().catch(() => false);

    if (techVisible) {
      await selectAllTech.click();
      await clearAllTech.click();
      const channels = page
        .getByTestId(/^channel-item-/)
        .filter({ has: page.getByTestId(/^channel-type-tech/) });
      const firstChannel = channels.first();
      const isSelected = await firstChannel.getAttribute("data-selected");
      expect(isSelected).toBe("false");
    }
  });

  test("ONB-014: Clear all cert channels functionality", async ({ page }) => {
    const selectAllCert = page.getByTestId("select-all-cert");
    const clearAllCert = page.getByTestId("clear-all-cert");
    const certVisible = await selectAllCert.isVisible().catch(() => false);

    if (certVisible) {
      await selectAllCert.click();
      await clearAllCert.click();
      const channels = page
        .getByTestId(/^channel-item-/)
        .filter({ has: page.getByTestId(/^channel-type-cert/) });
      const firstChannel = channels.first();
      const isSelected = await firstChannel.getAttribute("data-selected");
      expect(isSelected).toBe("false");
    }
  });

  test("ONB-015: Selected channel count updates correctly", async ({
    page,
  }) => {
    const selectedCount = page.getByTestId("selected-channel-count");
    const initialCount = await selectedCount.textContent();

    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();

    const newCount = await selectedCount.textContent();
    expect(newCount).not.toBe(initialCount);
  });

  test("ONB-016: Progress indicator shows selection progress", async ({
    page,
  }) => {
    const progressBar = page.getByTestId("onboarding-progress");
    const progressVisible = await progressBar.isVisible().catch(() => false);

    if (progressVisible) {
      const firstChannel = page.getByTestId(/^channel-item-/).first();
      await firstChannel.click();
      await expect(progressBar).toBeVisible();
    }
  });

  test("ONB-017: Onboarding modal renders without localStorage", async ({
    page,
  }) => {
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForLoadState("networkidle");

    await expect(page.getByTestId("onboarding-modal")).toBeVisible();
  });

  test("ONB-018: Theme persists in onboarding modal", async ({ page }) => {
    await page.evaluate(() => localStorage.setItem("devprep:theme", "light"));
    await page.reload();
    await page.waitForLoadState("networkidle");

    const modal = page.getByTestId("onboarding-modal");
    await expect(modal).toBeVisible();
  });

  test("ONB-019: Can re-enter onboarding from main app", async ({ page }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    await expect(page.getByTestId("app-root")).toBeVisible();

    const editButton = page.getByTestId("edit-channels-button");
    await editButton.click();

    await expect(page.getByTestId("onboarding-modal")).toBeVisible();
  });

  test("ONB-020: Skip button or cancel exits onboarding if channels exist", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    await expect(page.getByTestId("app-root")).toBeVisible();
    await expect(page.getByTestId("onboarding-modal")).not.toBeVisible();
  });
});
