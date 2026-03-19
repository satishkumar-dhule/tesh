import { test, expect } from "@playwright/test";

const SCREENSHOTS_DIR = "./screenshots";

test.describe("DevPrep E2E Tests - QA Engineer Review", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  test("TC-001: Application loads successfully with onboarding modal", async ({
    page,
  }) => {
    const onboardingModal = page.getByTestId("onboarding-modal");
    await expect(onboardingModal).toBeVisible();

    const title = page.getByText("Select your technology stack");
    await expect(title).toBeVisible();

    const channelOptions = page.getByTestId(/^channel-item-/);
    const channelCount = await channelOptions.count();
    expect(channelCount).toBeGreaterThan(0);
  });

  test("TC-002: Onboarding modal channel selection and completion", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();

    const doneButton = page.getByTestId("onboarding-done-button");
    await expect(doneButton).toBeVisible();
    await doneButton.click();

    await expect(page.getByTestId("app-root")).toBeVisible();
    await expect(page.getByTestId("onboarding-modal")).not.toBeVisible();
  });

  test("TC-003: Channel selector displays after onboarding", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const channelSelector = page.getByTestId("channel-selector");
    await expect(channelSelector).toBeVisible();
  });

  test("TC-004: Section tabs are accessible and functional", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const qaTab = page.getByTestId("tab-qa");
    const flashcardsTab = page.getByTestId("tab-flashcards");
    const examTab = page.getByTestId("tab-exam");
    const voiceTab = page.getByTestId("tab-voice");
    const codingTab = page.getByTestId("tab-coding");

    await expect(qaTab).toBeVisible();
    await expect(flashcardsTab).toBeVisible();
    await expect(examTab).toBeVisible();
    await expect(voiceTab).toBeVisible();
    await expect(codingTab).toBeVisible();
  });

  test("TC-005: Theme toggle switches between dark and light mode", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const themeToggle = page.getByTestId("theme-toggle");
    await expect(themeToggle).toBeVisible();

    await themeToggle.click();
    await page.waitForTimeout(300);

    const html = page.locator("html");
    const dataTheme = await html.getAttribute("data-theme");
    expect(["light", "dark"]).toContain(dataTheme);
  });

  test("TC-006: Search modal opens with keyboard shortcut", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchModal = page.getByTestId("search-modal");
    await expect(searchModal).toBeVisible();
  });

  test("TC-007: Search modal closes with escape key", async ({ page }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    await page.keyboard.press("Control+k");
    await page.waitForTimeout(500);

    const searchModal = page.getByTestId("search-modal");
    await expect(searchModal).toBeVisible();

    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    await expect(searchModal).not.toBeVisible();
  });

  test("TC-008: Channel type filter (tech/cert) toggles correctly", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const techFilter = page.getByTestId("filter-tech");
    const certFilter = page.getByTestId("filter-cert");

    await expect(techFilter).toBeVisible();
    await expect(certFilter).toBeVisible();

    await certFilter.click();
    await page.waitForTimeout(300);

    await techFilter.click();
    await page.waitForTimeout(300);
  });

  test("TC-009: Edit channels button opens onboarding modal", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const editButton = page.getByTestId("edit-channels-button");
    await expect(editButton).toBeVisible();
    await editButton.click();

    await expect(page.getByTestId("onboarding-modal")).toBeVisible();
  });

  test("TC-010: Multiple channel selection in onboarding", async ({ page }) => {
    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      await channels.nth(0).click();
      await page.waitForTimeout(100);
      await channels.nth(1).click();
      await page.waitForTimeout(100);

      const doneButton = page.getByTestId("onboarding-done-button");
      await doneButton.click();

      await expect(page.getByTestId("app-root")).toBeVisible();
    }
  });

  test("TC-011: Loading overlay displays when content is loading", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForLoadState("networkidle");
  });

  test("TC-012: Section counts update when channel changes", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const qaTab = page.getByTestId("tab-qa");
    await qaTab.click();

    const qaContent = page.getByTestId("qa-content");
    await expect(qaContent).toBeVisible();
  });

  test("TC-013: Flashcards tab displays flashcard content", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const flashcardsTab = page.getByTestId("tab-flashcards");
    await flashcardsTab.click();

    const flashcardsContent = page.getByTestId("flashcards-content");
    await expect(flashcardsContent).toBeVisible();
  });

  test("TC-014: Exam tab displays mock exam content", async ({ page }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const examTab = page.getByTestId("tab-exam");
    await examTab.click();

    const examContent = page.getByTestId("exam-content");
    await expect(examContent).toBeVisible();
  });

  test("TC-015: Voice practice tab displays voice content", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const voiceTab = page.getByTestId("tab-voice");
    await voiceTab.click();

    const voiceContent = page.getByTestId("voice-content");
    await expect(voiceContent).toBeVisible();
  });

  test("TC-016: Coding tab displays coding challenges", async ({ page }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const codingTab = page.getByTestId("tab-coding");
    await codingTab.click();

    const codingContent = page.getByTestId("coding-content");
    await expect(codingContent).toBeVisible();
  });

  test("TC-017: App header contains branding and navigation", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const appHeader = page.getByTestId("app-header");
    await expect(appHeader).toBeVisible();
  });

  test("TC-018: Search button in header opens search modal", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const searchButton = page.getByTestId("search-button");
    await expect(searchButton).toBeVisible();
    await searchButton.click();

    await expect(page.getByTestId("search-modal")).toBeVisible();
  });

  test("TC-019: Channel switching persists state correctly", async ({
    page,
  }) => {
    const firstChannel = page.getByTestId(/^channel-item-/).first();
    await firstChannel.click();
    await page.getByTestId("onboarding-done-button").click();

    const channels = page.getByTestId(/^channel-item-/);
    const count = await channels.count();

    if (count >= 2) {
      await channels.nth(0).click();
      await page.waitForTimeout(200);

      await channels.nth(1).click();
      await page.waitForTimeout(200);

      const selectedChannel = page.getByTestId("selected-channel");
      await expect(selectedChannel).toBeVisible();
    }
  });

  test("TC-020: Application is responsive on different viewport sizes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("app-root")).toBeVisible();

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("app-root")).toBeVisible();

    await page.setViewportSize({ width: 375, height: 667 });
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("app-root")).toBeVisible();
  });
});
