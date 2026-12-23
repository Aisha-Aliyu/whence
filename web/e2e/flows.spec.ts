import { expect, type Page, test } from "@playwright/test";

const HANDBOOK = [
  "# Paid leave",
  "Full-time staff get 25 days of paid leave each year.",
  "",
  "# Sick leave",
  "From the fourth sick day in a row, you need a doctor's note.",
  "",
].join("\n");

async function signUp(page: Page): Promise<void> {
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill(`e2e-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Password").fill("correct horse battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/workspaces$/);
}

async function createWorkspace(page: Page, name = "E2E team"): Promise<string> {
  await page.getByLabel("New workspace name").fill(name);
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Workspace created" })).toBeVisible();
  return page.url().replace(/\/documents$/, "");
}

async function uploadHandbook(page: Page): Promise<void> {
  await page.getByLabel("Add a document").setInputFiles({
    name: "handbook.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(HANDBOOK),
  });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByText("handbook.md is uploaded")).toBeVisible();
  // The list refreshes itself until the document is ready.
  await expect(page.getByText("Ready", { exact: true })).toBeVisible({ timeout: 20_000 });
}

test("anyone can wake the API, signed in or not", async ({ request }) => {
  const response = await request.get("/api/wake");
  expect(response.status()).toBe(204);
  expect(response.headers()["cache-control"]).toBe("no-store");
});

test("signed-out visitors are sent to sign in", async ({ page }) => {
  await page.goto("/workspaces");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fworkspaces$/);
});

test("a new user uploads a document, asks, reads the source and signs out", async ({ page }) => {
  await signUp(page);
  const workspace = await createWorkspace(page);
  await uploadHandbook(page);

  await page.getByRole("link", { name: "Ask", exact: true }).click();
  await page.getByLabel("Your question").fill("How many days of paid leave do full-time staff get?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  // The answer appears while it streams, before its sources arrive.
  await page.waitForFunction(() => {
    const answer = document.querySelector(".answer");
    return Boolean(answer?.textContent) && !answer?.querySelector("button");
  });
  const chip = page.getByRole("button", { name: /^Source 1, handbook\.md, Paid leave$/ });
  await expect(chip).toBeVisible();
  await expect(page.locator(".answer")).toContainText("25 days");

  await chip.click();
  const viewer = page.getByRole("dialog");
  await expect(viewer).toContainText("Full-time staff get 25 days of paid leave each year.");
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(chip).toBeFocused();

  await page.getByLabel("Your question").fill("What is the office Wi-Fi password?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  // Each question gets its own turn in the conversation.
  const second = page.getByRole("article", { name: "Question 2" });
  await expect(second.getByText("The documents do not cover this.")).toBeVisible();
  await expect(second.getByRole("button", { name: /^Source 1, handbook\.md/ })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/localhost:3100\/$/);
  await page.goto(workspace);
  await expect(page).toHaveURL(/\/sign-in/);
});

test("nobody can open another team's workspace", async ({ page, browser }) => {
  await signUp(page);
  const workspace = await createWorkspace(page);
  await uploadHandbook(page);

  const other = await browser.newContext();
  const intruder = await other.newPage();
  await signUp(intruder);
  for (const path of [workspace, `${workspace}/documents`]) {
    await intruder.goto(path);
    await expect(intruder.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(intruder.getByText("handbook.md")).toHaveCount(0);
  }
  await other.close();
});

test("on a phone, the menu lists the workspaces and closes after a choice", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signUp(page);
  const workspace = new URL(await createWorkspace(page)).pathname;
  await page.goto("/workspaces");
  const menu = page.locator("#menu");
  await expect(menu).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "E2E team" }).click();
  await expect(page).toHaveURL(new RegExp(`${workspace}$`));
  await expect(menu).toBeHidden();
  // Choosing the page that is already open changes no URL, and still closes the menu.
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "E2E team" }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`${workspace}$`));
});

test("a file of the wrong type gets a clear error", async ({ page }) => {
  await signUp(page);
  await createWorkspace(page);
  await page.getByLabel("Add a document").setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Upload a PDF, Markdown or text file." })).toBeVisible();
});

test("the keyboard starts at the skip link, with a visible focus ring", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  const ring = await skip.evaluate((el) => `${getComputedStyle(el).outlineStyle} ${getComputedStyle(el).outlineWidth}`);
  expect(ring).toBe("solid 2px");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

async function checkLayout(page: Page, paths: string[]): Promise<void> {
  for (const [scheme, background] of [
    ["light", "rgb(237, 237, 237)"],
    ["dark", "rgb(17, 20, 27)"],
  ] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const width of [280, 390, 768, 1280, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of paths) {
        await page.goto(path);
        // A redirect would measure some other page instead.
        expect(new URL(page.url()).pathname, `${path} was redirected`).toBe(path);
        const sideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        expect(sideways, `${path} at ${width}px in ${scheme} mode`).toBe(false);
        // Nor any panel inside it, such as the sidebar.
        const panels = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>("body *")]
            .filter((el) => el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX))
            .map((el) => el.className || el.tagName),
        );
        expect(panels, `panels on ${path} at ${width}px in ${scheme} mode`).toEqual([]);
      }
    }
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(background);
  }
}

test("no page scrolls sideways from 280 to 2560 px, in light and dark mode", async ({ page }) => {
  await checkLayout(page, ["/", "/sign-in", "/sign-up", "/privacy", "/terms", "/nope"]);
  await signUp(page);
  // A name near the 100-character limit, to show that long names end in "..." in the sidebar.
  const name = "Finance, operations and people team for the northern region offices and warehouses";
  const workspace = new URL(await createWorkspace(page, name)).pathname;
  await uploadHandbook(page);
  await checkLayout(page, ["/workspaces", workspace, `${workspace}/documents`]);
});
