import { test, expect } from "@playwright/test";
test("pause, inspect, return and share an exact step", async ({ page }) => {
  await page.goto("/preview/#lang=en");
  await page.locator(".hero .play").click();
  await page.locator(".path button").nth(1).click();
  const url = page.url();
  const caption = await page.locator(".caption").innerText();
  await page.locator(".controls .play").click();
  await expect
    .poll(() =>
      page
        .locator("progress")
        .first()
        .evaluate((x) => (x as HTMLProgressElement).value),
    )
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await page.locator("[data-view=sun]").click();
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.locator("aside button").first().click();
  expect(page.url()).toBe(url);
  await expect(page.locator(".controls .play")).toHaveAccessibleName("Play");
  await page.reload();
  await expect(page.locator(".caption")).toHaveText(caption);
  await expect(page.locator(".caption")).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
test("filter by actor and query, then open the network", async ({ page }) => {
  await page.goto("/preview/#lang=en&view=map");
  await page.locator("[data-view=people]").click();
  await page.locator(".people .account:visible").first().click();
  await expect(page.locator("[aria-label=Collaborators]")).not.toHaveValue("");
  await page.locator("input[type=search]").fill("no-matches-test");
  await expect(page.locator(".entry")).toHaveCount(0);
  await page.locator("button").filter({ hasText: "Clear" }).click();
  await page.locator("[data-view=map]").click();
  await expect(page.locator("canvas").first()).toBeVisible();
});
test("editing cancels prior approval and private draft can be restored", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Add case", { exact: false }).click();
  const box = page.getByRole("checkbox", { name: /I checked the text/ });
  await box.check();
  await page.locator(".texts textarea").first().fill("A changed claim");
  await expect(box).not.toBeChecked();
  await page.reload();
  await page
    .getByRole("button", { name: "Restore browser draft", exact: true })
    .click();
  await expect(page.locator(".texts textarea").first()).toHaveValue(
    "A changed claim",
  );
  await expect(page.getByText("Export approved tours")).toBeDisabled();
});

test("presentation mode preserves the playhead while exploring evidence", async ({
  page,
}) => {
  await page.goto(
    "/preview/#lang=en&view=path&tour=pr101&version=1&step=change",
  );
  await page.getByRole("button", { name: /Present/ }).click();
  const slider = page.getByLabel("Seek step");
  await slider.fill("3500");
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await page.locator("[data-view=sun]").click();
  await page.locator("aside button").first().click();
  await expect(slider).toHaveValue("3500");
  await expect(page.locator(".path button[aria-current=true]")).toContainText(
    "Change",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("header")).toBeVisible();
});
test("timeline reorder, undo, redo, preview and reviewed export", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Add case", { exact: false }).click();
  await page.locator(".texts textarea").first().fill("First proof");
  await page.getByRole("button", { name: "Move down", exact: true }).click();
  await expect(page.locator(".clips button").nth(1)).toContainText(
    "First proof",
  );
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.locator(".clips button").first()).toContainText(
    "First proof",
  );
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expect(page.locator(".clips button").nth(1)).toContainText(
    "First proof",
  );
  await expect(page.locator(".subtitles")).toHaveText("First proof");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("checkbox", { name: /I checked the text/ }).check();
  const download = page.waitForEvent("download");
  await page.getByText("Export approved tours").click();
  expect((await download).suggestedFilename()).toBe("tours.json");
});
test("assistant adds a cited draft for review without automatically publishing", async ({
  page,
}) => {
  await page.route("**/data.json", async (route) => {
    const res = await route.fetch();
    await route.fulfill({
      json: { ...(await res.json()), localModel: { model: "fixture" } },
    });
  });
  await page.route("**/ask", (route) =>
    route.fulfill({
      json: { answer: "A scoped example", ids: ["pr101"], action: "none" },
    }),
  );
  await page.goto("/");
  await page.locator("form input").fill("Explain this");
  await page.locator("form button").click();
  await page.getByText(/Add AI draft/).click();
  await expect(page.locator(".texts textarea").first()).toHaveValue(
    "A scoped example",
  );
  await expect(page.getByText("Export approved tours")).toBeDisabled();
});
test("Studio withdraws the previous suggestion after rejected citations", async ({
  page,
}) => {
  await page.route("**/data.json", async (route) => {
    const res = await route.fetch();
    await route.fulfill({
      json: { ...(await res.json()), localModel: { model: "fixture" } },
    });
  });
  await page.route("**/ask", (route) =>
    route.fulfill({
      json: { answer: "A scoped example", ids: ["pr101"], action: "none" },
    }),
  );
  await page.goto("/");
  await page.locator("form input").fill("Explain this");
  await page.locator("form button").click();
  await expect(page.getByText(/Add AI draft/)).toBeVisible();
  await page.route("**/ask", (route) =>
    route.fulfill({
      json: {
        answer: "Record facts only",
        ids: ["pr101"],
        action: "none",
        fallback: true,
      },
    }),
  );
  await page.locator("form input").fill("/verify Released?");
  await page.locator("form button").click();
  await expect(page.getByText("Record facts only")).toBeVisible();
  await expect(page.getByText(/Add AI draft/)).toHaveCount(0);
});
test("Studio tracks the active tour source and respects a manual library pick", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".saved").nth(1).click();
  const select = page.getByLabel("Evidence", { exact: true });
  await expect(select).toHaveValue("pr111");
  await select.selectOption("pr101");
  await expect(select).toHaveValue("pr101");
  await page.getByText(/Use step evidence/).click();
  await expect(select).toHaveValue("pr111");
  await page.locator("input[type=search]").fill("relay/river");
  await page.locator(".saved").nth(2).click();
  await expect(select).toHaveValue("pr121");
});
test("portable Studio round trips a local draft without writing browser storage or sending prompts", async ({
  page,
}) => {
  const posts: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") posts.push(r.url());
  });
  await page.goto("/preview/studio/");
  await expect(page.getByText(/Browser only/)).toBeVisible();
  await page.locator("input[type=file]").setInputFiles({
    name: "draft.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        id: "example",
        title: "Portable",
        version: 1,
        tracks: ["PRIVATE"],
        steps: [
          { ref: "pr101", id: "a", seconds: 7, text: "First", camera: "pan" },
          { ref: "pr111", id: "b", seconds: 5, text: "Second" },
        ],
      }),
    ),
  });
  await page.locator(".texts textarea").first().fill("Portable edit");
  await page.getByRole("button", { name: "Move down", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  const file = await (await download).path();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await expect(page.locator("form")).toHaveCount(0);
  expect(posts).toEqual([]);
  await page.goto("/");
  await page.locator("input[type=file]").setInputFiles(file);
  await page.locator(".clips button").nth(1).click();
  await expect(page.locator(".texts textarea").first()).toHaveValue(
    "Portable edit",
  );
  const read = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("draft:alex")!),
  );
  expect(read.steps[1].camera).toBe("pan");
  expect(read.tracks).toEqual(["PRIVATE"]);
});
test("review queue jumps to changed step and disallows unsupported approval", async ({
  page,
}) => {
  await page.route("**/data.json", async (r) => {
    const resp = await r.fetch(),
      d = await resp.json();
    Object.assign(d.tours[0].steps[1], { expectation: "checksPassed" });
    await r.fulfill({ json: d });
  });
  await page.goto("/");
  await page
    .getByText(/Step 2$/)
    .first()
    .click();
  await expect(page.locator(".clips [aria-current=true]")).toContainText("02");
  await page.getByRole("checkbox", { name: /I checked the text/ }).check();
  await expect(page.getByText("Export approved tours")).toBeDisabled();
});
test("timeline seek and camera survive branch creation", async ({ page }) => {
  await page.goto("/");
  await page.getByText(/Add case/).click();
  await page.getByLabel("Camera zoom").fill("1.2");
  await page.getByLabel("Branch", { exact: true }).selectOption({ index: 1 });
  await page.getByText("Preview branch").click();
  await expect(page.locator(".clips button").nth(1)).toHaveAttribute(
    "aria-current",
    "true",
  );
  await page.getByLabel("Timeline position").fill("500");
  await expect(page.getByLabel("Camera zoom")).toHaveValue("1.2");
});
test("visitor returns from an authored branch to the same time", async ({
  page,
}) => {
  await page.route("**/data.json", async (r) => {
    const resp = await r.fetch(),
      d = await resp.json();
    d.tours[0].steps[0].branch = d.tours[0].steps[2].id;
    await r.fulfill({ json: d });
  });
  await page.goto("/preview/#lang=en&view=map");
  await page.getByLabel("Seek step").fill("3300");
  await page.getByText(/Explore branch/).click();
  await expect(page.getByLabel("Chapters", { exact: true })).toHaveValue("2");
  await page.getByText(/Return to step/).click();
  await expect(page.getByLabel("Seek step")).toHaveValue("3300");
});
test("historical slice keeps current status and exports scoped rows", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en&view=map");
  await page.locator(".history > summary").click();
  await page.getByLabel("Activity date").fill("0");
  await expect(page.locator(".stats strong").first()).toHaveText("1");
  await page.reload();
  await expect(page.locator(".stats strong").first()).toHaveText("1");
  await page.locator(".history > summary").click();
  const file = page.waitForEvent("download");
  await page.getByText(/Download report/).click();
  expect((await file).suggestedFilename()).toBe("activity-all.md");
});
test("narration falls back when there is no local voice", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "speechSynthesis", {
      value: { getVoices: () => [], cancel: () => {} },
    }),
  );
  await page.goto("/preview/#lang=en&view=map");
  await page.getByRole("button", { name: "Read step", exact: true }).click();
  await expect(page.getByText("No matching local voice")).toBeVisible();
});
test("visitor can check multiple claims against a selected record", async ({
  page,
}) => {
  await page.route("**/data.json", async (route) => {
    const r = await route.fetch();
    await route.fulfill({ json: { ...(await r.json()), ask: "/ask" } });
  });
  await page.route("**/ask", async (r) => {
    const req = r.request().postDataJSON();
    expect(req.question).toBe("/verify Merged? | Released?");
    expect(req.ids).toEqual(["pr101"]);
    await r.fulfill({
      json: {
        answer: "Merged? — Supported\nReleased? — Not established",
        ids: ["pr101"],
        action: "none",
      },
    });
  });
  await page.goto("/preview/#lang=en&view=map");
  await page.getByText("Ask AI").click();
  await page.getByText("Check claims").click();
  await page.locator("aside form button").click();
  await expect(page.locator("aside [aria-live]")).toContainText(
    "Not established",
  );
});
test("recorded narration follows seek, pause, speed and language", async ({
  page,
}) => {
  const audio = Buffer.alloc(44 + 80000, 128);
  audio.write("RIFF");
  audio.writeUInt32LE(audio.length - 8, 4);
  audio.write("WAVEfmt ", 8);
  audio.writeUInt32LE(16, 16);
  audio.writeUInt16LE(1, 20);
  audio.writeUInt16LE(1, 22);
  audio.writeUInt32LE(8000, 24);
  audio.writeUInt32LE(8000, 28);
  audio.writeUInt16LE(1, 32);
  audio.writeUInt16LE(8, 34);
  audio.write("data", 36);
  audio.writeUInt32LE(80000, 40);
  await page.route("**/audio/*.wav", (r) => {
    const range = r
      .request()
      .headers()
      .range?.match(/bytes=(\d+)-(\d*)/);
    const start = Number(range?.[1] || 0),
      end = Math.min(Number(range?.[2] || audio.length - 1), audio.length - 1);
    return r.fulfill({
      status: range ? 206 : 200,
      headers: {
        "Accept-Ranges": "bytes",
        ...(range
          ? {
              "Content-Range":
                "bytes " + start + "-" + end + "/" + audio.length,
            }
          : {}),
      },
      contentType: "audio/wav",
      body: audio.subarray(start, end + 1),
    });
  });
  await page.route("**/data.json", async (r) => {
    const res = await r.fetch();
    const d = await res.json();
    Object.assign(d.tours[0].steps[0], {
      audioEn: "demo.wav",
      audioZh: "zh.wav",
      music: "back.wav",
      musicGain: 0.25,
      musicStart: 1,
    });
    await r.fulfill({ json: d });
  });
  await page.goto("/preview/#lang=en&view=map");
  const track = page.locator("audio").first();
  const music = page.locator("audio").last();
  await page.getByLabel("Seek step").fill("3000");
  await expect
    .poll(() => track.evaluate((e: HTMLAudioElement) => e.currentTime))
    .toBeCloseTo(3, 1);
  await expect
    .poll(() => music.evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeCloseTo(2, 1);
  await expect
    .poll(() => music.evaluate((el: HTMLAudioElement) => el.volume))
    .toBeCloseTo(0.25, 2);
  await page.getByLabel("Speed").selectOption("1.5");
  await page.locator(".controls .play").click();
  await expect
    .poll(() => track.evaluate((e: HTMLAudioElement) => e.playbackRate))
    .toBe(1.5);
  await page.locator(".controls .play").click();
  await expect
    .poll(() => track.evaluate((e: HTMLAudioElement) => e.paused))
    .toBe(true);
  await page.getByRole("button", { name: "切换至中文", exact: true }).click();
  await expect(track).toHaveAttribute("src", "./audio/zh.wav");
});

test("filtered result keeps its scope across steps, with a working local Studio link", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en&view=map");
  await expect(page.getByRole("link", { name: "Studio" })).toHaveAttribute(
    "href",
    "/",
  );
  const select = page.getByLabel("Repository", { exact: true });
  const repo = await select.locator("option").nth(1).innerText();
  await select.selectOption({ label: repo });
  await page.locator(".list .entry").first().click();
  await page.locator(".chapter-line button").nth(1).click();
  await expect(page).toHaveURL(/repo=/);
  await page.locator(".site-nav button").nth(1).click();
  await expect(select).toHaveValue(repo);
  await expect(page.locator(".list .entry").first()).toContainText(repo);
  await page.locator("input[type=search]").fill("nonexistent-input");
  await expect(page.locator("main > .empty")).toBeVisible();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(select).toHaveValue("");
});
test("changing a filter clears previously scoped evidence", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en&view=map");
  await page.locator(".actions button").nth(1).click();
  await page.locator("aside form input").fill("/facts");
  await page.locator("aside form button").click();
  await expect(page.locator("aside [aria-live]")).toContainText(
    "Record author",
  );
  await page.locator("input[type=search]").fill("new scope");
  await expect(page.locator("aside [aria-live]")).toHaveText("");
});

test("removing a branch target unlinks its source and undo restores both", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText(/Add case/).click();
  const branch = page.getByLabel("Branch", { exact: true });
  await branch.selectOption({ index: 1 });
  const target = await branch.inputValue();
  await page.getByText("Preview branch").click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await page.locator(".clips button").first().click();
  await expect(branch).toHaveValue("");
  await expect(page.locator(".approve [role=alert]")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await page.locator(".clips button").first().click();
  await expect(branch).toHaveValue(target);
});
test("mobile planner, timed code, undo and draft recovery stay usable at 360px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  await page.locator(".start-case").click();
  await page.getByText("Plan a tour", { exact: true }).click();
  await page.getByText("Append for review", { exact: true }).click();
  await expect(page.locator(".frame .counter")).toBeInViewport();
  await page.getByLabel("Timeline position").fill("1500");
  await page.locator(".studio-nav button").nth(2).click();
  await page.getByText(/Timed subtitles/).click();
  await page.locator(".inspector details textarea").fill("a\nb");
  await page.getByText(/Insert at playhead/).click();
  await page
    .locator(".inspector fieldset")
    .first()
    .getByLabel("English")
    .fill("Second line");
  await page.getByLabel(/Highlight line/).fill("2");
  await expect(page.locator(".frame mark")).toContainText("b");
  await expect(page.locator(".subtitles")).toHaveText("Second line");
  await page.getByLabel("Timeline position").fill("0");
  await expect(page.locator(".frame mark")).toHaveCount(0);
  await page.getByLabel("seconds", { exact: true }).fill("1");
  await expect(page.locator(".approve [role=alert]")).toBeVisible();
  await page
    .getByRole("button", { name: "Restore browser draft", exact: true })
    .click();
  await expect(page.locator(".approve [role=alert]")).toHaveCount(0);
  await page.getByLabel("Timeline position").fill("1500");
  await expect(page.locator(".frame mark")).toContainText("b");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("mixer requires a real filename before inserting a track", async ({
  page,
}) => {
  const files: string[] = [];
  await page.route("**/audio/**", async (r) => {
    files.push(r.request().url());
    await r.abort();
  });
  await page.goto("/");
  await page.getByText(/Add case/).click();
  await page.locator(".mixer summary").click();
  const add = page.getByRole("button", { name: "Add track" });
  await expect(add).toBeDisabled();
  await page.getByLabel("New track filename").fill("../private.wav");
  await expect(add).toBeDisabled();
  expect(files).toEqual([]);
  await page.getByLabel("New track filename").fill("intro.wav");
  await add.click();
  await expect(page.getByText(/Audio unavailable/)).toBeVisible();
  await page.getByRole("button", { name: "Remove track" }).click();
  await expect(page.locator(".mixer fieldset")).toHaveCount(0);
});
test("guided research respects selected evidence and can return to the tour", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en&view=map");
  await page.locator(".actions button").nth(1).click();
  await page.getByLabel("Selected item only").uncheck();
  await page.getByText(/Guided research/).click();
  await page.getByText("Find connections").click();
  await page.locator("aside details input[type=checkbox]").first().check();
  await page.getByText("Calculate & inspect").click();
  await page.getByText("Open comparison").click();
  await expect(page.locator(".compareRow")).toHaveCount(2);
  await page.getByText(/Back to tour/).click();
  await expect(page.locator("aside")).toHaveCount(0);
});
test("AI director never imports model prose and only appends on approval", async ({
  page,
}) => {
  await page.route("**/data.json", async (route) => {
    const res = await route.fetch();
    await route.fulfill({
      json: { ...(await res.json()), localModel: { model: "fixture" } },
    });
  });
  await page.route("**/ask", async (route) => {
    const input = route.request().postDataJSON();
    expect(input.ids.length).toBeLessThanOrEqual(5);
    await route.fulfill({
      json: {
        action: "none",
        answer: "UNTRUSTED_MODEL_TEXT",
        ids: [input.ids[0]],
      },
    });
  });
  await page.goto("/");
  await page.getByText("Plan a tour", { exact: true }).click();
  await page.getByText(/AI director/).click();
  await page.getByLabel("Tour goal").fill("Reliability");
  await page.getByText("Suggest order").click();
  const append = page.getByText(/Append proposed order/);
  await expect(append).toBeVisible();
  await expect(page.locator(".clips button")).toHaveCount(0);
  await append.click();
  await expect(page.locator(".clips button").first()).toBeVisible();
  await expect(page.locator(".clips")).not.toContainText(
    "UNTRUSTED_MODEL_TEXT",
  );
  await expect(page.getByText("Export approved tours")).toBeDisabled();
});
test("browser AI remains opt-in and never sends the question to the configured server on failure", async ({
  page,
}) => {
  let sent = 0;
  await page.addInitScript(() =>
    Object.defineProperty(globalThis, "LanguageModel", {
      configurable: true,
      value: {
        create: async () => {
          throw Error("offline");
        },
      },
    }),
  );
  await page.route("**/data.json", async (route) => {
    const res = await route.fetch();
    await route.fulfill({ json: { ...(await res.json()), ask: "/ask" } });
  });
  await page.route("**/ask", async (r) => {
    sent++;
    await r.abort();
  });
  await page.goto("/preview/#lang=en&view=map");
  await page.getByText("Ask AI", { exact: true }).click();
  const opt = page.getByLabel(/Use on-device AI/);
  await expect(opt).not.toBeChecked();
  await opt.check();
  await page.locator("aside form input").fill("Explain");
  await page.locator("aside form button").click();
  await expect(page.locator("aside [aria-live]")).toContainText(
    "On-device answer unavailable",
  );
  expect(sent).toBe(0);
});
test("filtered milestone card downloads a nonempty PNG", async ({ page }) => {
  await page.goto("/preview/#lang=en&view=map");
  await page.locator(".history>summary").click();
  await page.locator(".history details").first().locator("summary").click();
  const file = page.waitForEvent("download");
  await page.getByText(/Download card/).click();
  const download = await file;
  expect(download.suggestedFilename()).toBe("contribtour.png");
  const bytes = await (
    await import("node:fs/promises")
  ).readFile(await download.path());
  expect(bytes.subarray(1, 4).toString()).toBe("PNG");
  expect(bytes.readUInt32BE(16)).toBe(1200);
});

test("icon controls keep accessible names, hints and keyboard transport", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en&view=path");
  const buttons = page.locator(
    "button.icon-btn:visible, a.icon-btn:visible, [data-view]",
  );
  await expect.poll(() => buttons.count()).toBeGreaterThan(10);
  for (const b of await buttons.all())
    await expect(b).toHaveAccessibleName(/.+/);
  await page.locator(".controls .play").hover();
  await expect(page.locator(".key-hint")).toContainText("Space");
  await page.keyboard.press("Escape");
  await expect(page.locator(".key-hint")).toBeHidden();
  await page.keyboard.press("Space");
  await expect(page.locator(".controls .play")).toHaveAccessibleName("Pause");
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".path button").nth(1)).toHaveAttribute(
    "aria-current",
    "true",
  );
  await page.getByRole("button", { name: "切换至中文" }).click();
  await expect(page.locator(".controls .play")).toHaveAccessibleName("播放");
  await expect(page.locator(".cue-heading svg")).toBeVisible();
  expect(
    (await page.locator(".cue-heading svg").boundingBox())!.height,
  ).toBeLessThan(32);
});
test("Studio icon toolbar supports keyboard undo and redo without intercepting text edits", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText(/Add case/).click();
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  const after = await page.locator(".clips button").count();
  await page.keyboard.press("Control+z");
  await expect(page.locator(".clips button")).toHaveCount(after - 1);
  await page.keyboard.press("Control+Shift+z");
  await expect(page.locator(".clips button")).toHaveCount(after);
  await page.locator(".texts textarea").first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".clips button").nth(1)).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(
    page.getByRole("button", { name: "Export approved tours" }),
  ).toBeDisabled();
});

test("view tabs and story labels do not repeat on hover", async ({ page }) => {
  await page.goto("/preview/#lang=zh&view=map");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const tab of await page.locator("[data-view]").all()) {
      await expect(tab).toHaveAccessibleName(/.+/);
      await tab.hover();
      await expect(page.locator(".key-hint")).toBeHidden();
    }
  }
  await page.locator("[data-view=path]").click();
  await expect(page.locator(".storyboard")).toBeVisible();
  await expect(page.locator(".storyboard [title]")).toHaveCount(0);
  await page.locator(".controls .play").hover();
  await expect(page.locator(".key-hint")).toContainText("空格");
});

test("the lens follows the playhead across speed changes, pause, seek and reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/data.json", async (route) => {
    const data = await (await route.fetch()).json();
    data.tours[0].steps[0].seconds = 9;
    data.tours[0].steps[0].cameraKeys = [
      { at: 0, x: 0, y: 0, scale: 1 },
      { at: 9, x: 12, y: 4, scale: 1.1 },
    ];
    await route.fulfill({ json: data });
  });
  await page.goto("/preview/#lang=en&view=path");
  const lens = page.locator(".lens");
  const seek = page.getByLabel("Seek step");
  const frame = () => lens.evaluate((e) => getComputedStyle(e).transform);
  await seek.fill("4200");
  const mid = await frame();
  await seek.fill("800");
  expect(await frame()).not.toBe(mid);
  await seek.fill("4200");
  expect(await frame()).toBe(mid);
  await page.getByLabel("Speed").selectOption("1.5");
  await page.locator(".controls .play").click();
  await expect
    .poll(() => lens.evaluate((el) => el.getAnimations()[0]?.playbackRate))
    .toBe(1.5);
  await expect.poll(frame).not.toBe(mid);
  await page.locator(".controls .play").click();
  await expect
    .poll(() => lens.evaluate((el) => el.getAnimations()[0]?.playState))
    .toBe("paused");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => lens.evaluate((el) => el.getAnimations().length))
    .toBe(0);
  await expect(page.locator(".story-copy")).toBeVisible();
});

test("phone presentation keeps scene, narration and transport together", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/preview/#lang=zh");
  await page.locator(".hero .play").click();
  await expect(page.locator("main")).toHaveClass("theater");
  await expect(page.locator(".scene-art")).toBeInViewport({ ratio: 0.95 });
  await expect(page.locator(".caption")).toBeInViewport({ ratio: 0.95 });
  await expect(page.locator(".controls .play")).toBeInViewport({ ratio: 0.95 });
  await expect(page.locator(".chapter-picker")).toHaveCount(0);
  await page.getByRole("button", { name: "退出演示" }).click();
  await expect(page.locator("header")).toBeVisible();
});
test("a finished case holds its final evidence and replays from the first step", async ({
  page,
}) => {
  await page.goto(
    "/preview/#lang=en&view=path&tour=pr101&version=1&step=result",
  );
  const seek = page.getByLabel("Seek step");
  const end = (await seek.getAttribute("max"))!;
  await seek.fill(String(Number(end) - 300));
  await page.locator(".controls .play").click();
  await expect(page.locator(".controls .play")).toHaveAccessibleName(
    "Replay tour",
  );
  await expect(seek).toHaveValue(end);
  await page.locator(".controls .play").click();
  await expect(page.locator(".scene-art")).toHaveAttribute(
    "data-scene",
    "problem",
  );
});

test("author edits a generated case, anchors a sentence, splits a shot and exports keyframes", async ({
  page,
}) => {
  await page.route("**/data.json", async (route) => {
    const d = await (await route.fetch()).json();
    d.items[0].url = "https://github.com/relay/river/pull/101";
    d.items[0].issues = [];
    d.items[0].evidence = [
      {
        type: "commit",
        label: "Commit abc",
        authors: ["peer"],
        url: "https://github.com/relay/river/commit/abc",
      },
    ];
    await route.fulfill({ json: d });
  });
  await page.goto("/");
  await page.getByText(/Add case/).click();
  await page.locator(".texts textarea").first().fill("I revised this.");
  await page.getByText(/Refresh generated steps/).click();
  await expect(page.locator(".texts textarea").first()).toHaveValue(
    "I revised this.",
  );
  await page.locator(".claims summary").click();
  await page.getByLabel("Sentence source 1").selectOption({ index: 1 });
  await page.getByText(/Camera keyframes/).click();
  await page.getByText(/Keyframe at/).click();
  await page.getByLabel(/Pan ·/).fill("9");
  await page.getByLabel("Timeline position").fill("3000");
  await page.getByText("Split silent shot").click();
  await expect(page.locator(".clips button")).toHaveCount(4);
  await page.getByRole("checkbox", { name: /I checked/ }).check();
  const download = page.waitForEvent("download");
  await page.getByText("Export approved tours").click();
  const file = await (await download).path();
  const data = JSON.parse((await import("node:fs")).readFileSync(file, "utf8"));
  expect(data[0].steps[0].cameraKeys[0].x).toBe(9);
  expect(
    data[0].steps[0].anchors.find((a: { lang: string }) => a.lang === "text")
      .text,
  ).toBe("I revised this.");
  expect(data[0].steps[0].generated).toBeUndefined();
});
test("research runs only on explicit request, focuses the map and restores the previous view", async ({
  page,
}) => {
  await page.route("**/data.json", async (route) => {
    const d = await (await route.fetch()).json();
    d.ask = "/ask";
    await route.fulfill({ json: d });
  });
  await page.route("**/ask", async (route) => {
    const input = route.request().postDataJSON();
    expect(input.agent).toBe(true);
    expect(input.ids).toEqual(["pr101"]);
    await route.fulfill({
      json: {
        ids: input.ids,
        trace: ["roles", "checks"],
        action: "none",
        answer: "Selected only",
      },
    });
  });
  await page.goto("/preview/#lang=en&view=path");
  await page.getByText("Ask AI", { exact: true }).click();
  await page.locator("aside form input").fill("Who changed this?");
  await page.getByText(/Guided research/).click();
  await page.getByText("Find connections").click();
  await page.getByText("Calculate & inspect").click();
  await page.getByText(/Agent research/).click();
  await expect(page.locator("aside [aria-live]")).toContainText(
    "roles → checks",
  );
  await page.getByText(/Map cited records/).click();
  await expect(page.locator("[data-view=map]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByText("Clear graph focus", { exact: false }),
  ).toBeVisible();
  await page.getByText(/Back to tour/).click();
  await expect(page.locator("[data-view=path]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("historical close and reopen are separate from current practice metrics", async ({
  page,
}) => {
  await page.route("**/data.json", async (route) => {
    const d = await (await route.fetch()).json();
    d.items[0].transitions = [
      { at: "2025-01-02T01:01:01Z", state: "CLOSED" },
      { at: "2025-02-03T01:01:01Z", state: "OPEN" },
    ];
    d.items[0].date = "2025-01-01";
    await route.fulfill({ json: d });
  });
  await page.goto("/preview/#lang=en&view=map");
  await page.locator(".history>summary").click();
  await page.getByText("Recorded state transitions").click();
  await page.locator("input[type=date]").fill("2025-01-05");
  await expect(page.locator(".history strong").first()).toContainText(
    "CLOSED 1",
  );
  await page.locator("input[type=date]").fill("2025-02-04");
  await expect(page.locator(".history strong").first()).toContainText("OPEN 1");
  await page.getByText(/Practice evidence/).click();
  await page.getByLabel(/Weighted evidence coverage/).check();
  await expect(page.getByText(/Weighted average/)).toBeVisible();
});

test("36-second interruption restores main selection and paused time with or without Ask", async ({
  page,
}) => {
  for (const enabled of [false, true]) {
    await page.unrouteAll();
    await page.route("**/data.json", async (route) => {
      const d = await (await route.fetch()).json();
      d.ask = enabled ? "/ask" : "";
      d.tours[0].steps[0].seconds = 42;
      d.tours[0].steps[0].branch = d.tours[0].steps[1].id;
      await route.fulfill({ json: d });
    });
    await page.route("**/ask", (r) =>
      r.fulfill({
        json: { answer: "Example", ids: ["pr101"], action: "none" },
      }),
    );
    await page.goto("/preview/?enabled=" + enabled + "#lang=en&view=path");
    const slider = page.getByLabel("Seek step");
    await slider.fill("36000");
    await page.getByText(/Explore branch/).click();
    await page.locator(".actions button").nth(1).click();
    await page.locator("aside form input").fill(enabled ? "Who?" : "/facts");
    await page.locator("aside form button").click();
    await expect(page.locator("aside [aria-live]")).toContainText(
      enabled ? "Example" : "Record author",
    );
    await page.locator("[data-view=sun]").click();
    await page.getByText(/Back to tour/).click();
    await page.getByText(/Return to step/).click();
    await expect(slider).toHaveValue("36000");
    await expect(page.locator(".controls .play")).toHaveAccessibleName("Play");
    await expect(page.locator(".path button").first()).toHaveAttribute(
      "aria-current",
      "true",
    );
  }
});

test("batch voice applies measured timing and never overwrites manually timed text", async ({
  page,
}) => {
  await page.route("**/data.json", async (route) => {
    const d = await (await route.fetch()).json();
    d.offlineVoice = true;
    await route.fulfill({ json: d });
  });
  await page.route("**/voice", async (route) => {
    const q = route.request().postDataJSON();
    expect(q.sync).toBe(true);
    await route.fulfill({
      json: { file: "fixture.wav", duration: 12, starts: [0, 6] },
    });
  });
  await page.route("**/audio/**", (r) => r.abort());
  await page.goto("/");
  await page.getByText(/One step/).click();
  await page.locator(".texts textarea").first().fill("First. Second.");
  await page.getByText(/Sync unvoiced scenes/).click();
  await page.getByText(/Generate and align/).click();
  await expect(page.getByLabel("seconds", { exact: true })).toHaveValue("12.3");
  await page.getByLabel("Timeline position").fill("6500");
  await expect(page.locator(".subtitles")).toHaveText("Second.");
  await page
    .getByText(/Timed subtitles/)
    .first()
    .click();
  await page.getByText(/Insert at playhead/).click();
  await page
    .locator(".inspector fieldset")
    .first()
    .getByLabel("English")
    .fill("Author caption");
  await expect(page.locator(".subtitles")).toHaveText("Author caption");
  await expect(page.getByText(/Generate and align/)).toBeDisabled();
});

test("play opens the active case stage, Back restores the filtered map and playhead", async ({
  page,
}) => {
  await page.goto(
    "/preview/#lang=en&view=map&repo=ink%2Fdeck&tour=pr111&version=1&step=problem",
  );
  const title = await page.locator("article h2").innerText();
  await page.getByLabel("Seek step").fill("2300");
  const url = page.url();
  await page.locator(".controls .play").click();
  await expect(page.locator(".scene-art")).toBeInViewport();
  await expect(page.locator(".controls .play")).toHaveAccessibleName("Pause");
  await expect
    .poll(() =>
      page
        .getByLabel("Seek step")
        .evaluate((el) => +(el as HTMLInputElement).value),
    )
    .toBeGreaterThan(2300);
  await page.locator(".back-nav").click();
  await expect(page).toHaveURL(url);
  await expect(page.locator("article h2")).toHaveText(title);
  await expect(page.getByLabel("Seek step")).toHaveValue("2300");
  await expect(page.locator(".controls .play")).toHaveAccessibleName("Play");
  await page.goForward();
  await expect(page.locator(".scene-art")).toBeVisible();
  await expect(page.locator(".controls .play")).toHaveAccessibleName("Play");
});
test("play from a selected graph record narrates the selection, not the previous case", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en&view=map");
  await page.locator("[data-view=people]").click();
  const row = page.locator(".people .connection:visible").nth(1);
  const name = (await row.getAttribute("aria-label"))!.split(" · ")[0];
  await row.click();
  await expect(page.locator(".selected-record")).toContainText(name);
  await page.getByRole("button", { name: "Play this case" }).click();
  await expect(page.locator(".controls .play")).toHaveAccessibleName("Pause");
  await expect(page.locator("article>.row small").first()).toContainText(
    "#" + name.split("#")[1],
  );
  await page.locator(".back-nav").click();
  await expect(page.locator(".selected-record")).toContainText(name);
  await page.goBack();
  await expect(page.locator("aside")).toHaveCount(0);
  await expect(page.locator("[data-view=people]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("empty Studio previews without creating a draft", async ({ page }) => {
  await page.goto("/");
  const play = page.getByRole("button", { name: "Preview case", exact: true });
  const elapsed = page.locator(".frame .counter span").last();
  await expect(elapsed).toHaveText(/^00:00 \//);
  await play.click();
  // A one-second display can fall between the default poll intervals.
  await expect
    .poll(() => elapsed.innerText(), { intervals: [100] })
    .toMatch(/^00:01 \//);
  await page.locator(".frame .play").click();
  await page.locator(".path button").nth(1).click();
  await expect(page.locator(".clips button")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});
test("a direct deep link always has a route home, Escape steps back from exploration", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en&view=sun&repo=relay%2Friver");
  await page.getByRole("button", { name: "Portfolio home" }).click();
  await expect(page.locator(".identity")).toBeVisible();
  await page.locator(".site-nav button").last().click();
  await page.locator(".chart-links button").first().click();
  await expect(page.locator("[data-view=map]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.locator("[data-view=path]").click();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-view=map]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("Studio preview of another source returns to the original draft time", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText(/Add case/).click();
  await page.getByLabel("Timeline position").fill("2300");
  const original = await page.locator(".subtitles").innerText();
  await page.getByLabel("Evidence", { exact: true }).selectOption("pr111");
  await page.getByText("Preview selection").click();
  await expect(page.locator(".subtitles")).not.toHaveText(original);
  await page.getByText("Back to draft").click();
  await expect(page.getByLabel("Timeline position")).toHaveValue("2300");
  await expect(page.locator(".subtitles")).toHaveText(original);
});

test("charts use the browser fullscreen element and exit without losing the selection", async ({
  page,
  browserName,
}) => {
  await page.goto("/preview/#lang=en&view=map");
  const button = page.locator(".fullscreen-toggle");
  await button.click();
  if (
    browserName !== "chromium" &&
    !(await page.evaluate(() => document.fullscreenEnabled))
  ) {
    await expect(page.locator(".canvas [role=status]")).toBeVisible();
    return;
  }
  await expect
    .poll(() =>
      page.evaluate(
        () => document.fullscreenElement === document.querySelector(".canvas"),
      ),
    )
    .toBe(true);
  await page.locator("[data-view=sun]").click();
  await expect(page.locator(".sun-count")).toBeVisible();
  await button.click();
  await expect
    .poll(() => page.evaluate(() => !document.fullscreenElement))
    .toBe(true);
  await expect(page.locator("[data-view=sun]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("a denied fullscreen request explains the limit, keeping the original chart", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = async () => {
      throw Error("denied");
    };
  });
  await page.goto("/preview/#lang=en&view=map");
  await page.locator(".fullscreen-toggle").click();
  await expect(page.locator(".canvas [role=status]")).toContainText(
    "Fullscreen unavailable",
  );
  await expect(page.locator(".canvas canvas").first()).toBeVisible();
});
test("chapter names replace numeric controls and demo playback compares the change to its test", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en&view=map");
  const menu = page.getByLabel("Chapters", { exact: true });
  await expect(menu.locator("option").first()).toContainText("Problem");
  await menu.selectOption("1");
  await page.locator(".controls .play").click();
  await expect(page.locator(".evidence-rows")).toContainText("Before");
  await expect(page.locator(".evidence-rows")).toContainText(
    "ConnectionClosed",
  );
  await expect(page.locator(".scene-art svg.story-art")).toHaveCount(0);
});

test("local file chapters pause for an explicit revision check and show the patch", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/data.json", async (r) => {
    const resp = await r.fetch(),
      d = await resp.json();
    d.demo = false;
    const row = d.items[0],
      url = "https://github.com/relay/river/pull/101/files#diff-x";
    row.url = "https://github.com/relay/river/pull/101";
    row.evidence = [
      {
        type: "change",
        url,
        path: "stream.ts",
        label: "Diff · stream.ts",
        additions: 1,
        deletions: 1,
      },
    ];
    d.tours[0].steps[1].source = url;
    await r.fulfill({
      response: resp,
      json: d,
      headers: { ...resp.headers(), "x-contribtour-studio": "1" },
    });
  });
  await page.route("**/source", async (r) => {
    calls++;
    await r.fulfill({
      json: { base: "before", head: "after", patch: "-return\n+throw error" },
    });
  });
  await page.goto("/preview/#lang=en&view=map");
  await page.getByLabel("Chapters", { exact: true }).selectOption("1");
  await page.locator(".controls .play").click();
  expect(calls).toBe(0);
  await page.getByText(/View code changes/).click();
  await expect(page.locator(".patch-panel .plus")).toHaveText("+throw error");
  await expect(page.locator(".controls .play")).toHaveAccessibleName("Play");
  expect(calls).toBe(1);
});

test("portfolio changes facts without motion, pauses, seeks and scopes evidence", async ({
  page,
}) => {
  await page.goto("/preview/#lang=zh");
  await page.locator(".hero .play").click();
  await expect(page).toHaveURL(/version=2/);
  const focus = page.locator(".spotlight");
  await expect(focus).toContainText("仓库");
  await expect(focus).toContainText("提交 PR", { timeout: 5000 });
  await page.locator(".controls .play").click();
  await page.locator(".beat-nav button").last().click();
  await expect(focus).toContainText("12 / 18");
  await page.getByRole("button", { name: "核验", exact: true }).click();
  await expect(page.locator("aside .compareRow")).toHaveCount(12);
  await page.locator("aside button").first().click();
  await page.locator(".path button").nth(2).click();
  await page.locator(".scrub").fill("3400");
  await expect(focus.locator("del")).toContainText("正常结束");
  await expect(focus.locator("strong")).toContainText("ConnectionClosed");
  await page.locator(".path button").nth(4).click();
  await expect(focus.locator("[data-skip=true]")).toHaveCount(0);
  await page.locator(".beat-nav button").nth(1).click();
  await expect(focus.locator("[data-skip=true]")).toHaveText("3");
  await page.locator(".path button").last().click();
  await page.locator(".beat-nav button").last().click();
  await page.locator(".beat-nav button").nth(1).click();
  await expect(page.locator(".chapter-line button")).toHaveCount(4);
  await page.locator(".back-nav").click();
  await expect(focus).toContainText("选择一个案例");
});
test("reading a case opens the whole outline, then playback reveals evidence in order", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en");
  await page.locator(".cases .card").first().click();
  await expect(page.locator(".chapter-line button")).toHaveCount(4);
  await expect(page.locator(".controls, #stage, .list")).toHaveCount(0);
  await page.locator(".chapter-line button").nth(1).click();
  await expect(page.locator(".scene-art")).toHaveAttribute(
    "data-scene",
    "change",
  );
  await page.locator(".controls .play").click();
  const row = page.locator(".evidence-rows [data-focus=now]");
  await expect(row).toContainText("Input");
  await expect(row).toContainText("Before");
  await page.locator(".controls .play").click();
  const seek = page.locator(".scrub");
  await seek.fill(String(+(await seek.getAttribute("max"))! - 100));
  await expect(row).toContainText("ConnectionClosed");
  await seek.fill("100");
  await expect(row).toContainText("Input");
  await expect(
    page.locator(".evidence-rows").getByText(/ConnectionClosed/),
  ).toBeHidden();
});
test("version one overview remains readable", async ({ page }) => {
  await page.goto(
    "/preview/#lang=en&view=path&tour=overview&version=1&step=pr101-problem",
  );
  await expect(page.locator(".scene-art")).toHaveAttribute(
    "data-scene",
    "problem",
  );
  await expect(page.locator(".path button")).toHaveCount(12);
});

test("portfolio presents the selected record, totals and a direct path to the library", async ({
  page,
}) => {
  await page.goto("/preview/#lang=zh");
  await expect(page.locator(".identity")).toContainText("合成数据演示");
  await expect(page.locator("#stage, .list, .controls")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .some((r) => r.name.includes("/vendor/")),
    ),
  ).toBe(false);
  await expect(page.locator(".feature h2")).toContainText("连接中断");
  await expect(page.locator(".cover")).toContainText("PR #101");
  await expect(page.locator(".totals")).toContainText("18 个 PR");
  await page.locator(".other-title a").click();
  await expect(page.locator("#explore")).toBeInViewport();
  await page.locator(".list .entry").first().click();
  await expect(page.locator(".reader-meta")).toContainText("relay/river #101");
  await page.locator(".site-nav button").first().click();
  await expect(page.locator(".identity")).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});

test("engineering graph follows the selected source, filter, and tour", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en");
  await page.locator(".site-nav").getByText("Explore").click();
  await page.locator(".chart-links button").nth(1).click();
  await expect(page.locator("[data-node=center]")).toContainText("PR #101");
  await page.locator("[data-node=issue]").click();
  await expect(page.locator(".graph-note")).toContainText("Closed by PR");
  await page.locator("[data-view=map]").click();
  await expect(page.locator(".map-summary")).toBeVisible();
  await page.locator("[data-view=focus]").click();
  await expect(page.locator("[data-node=issue]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator(".selected-fact")).toContainText("Closed by PR");
  await page.getByLabel("Contribution in focus").selectOption("pr121");
  await page.locator("[data-node=issue]").click();
  await expect(page.locator(".graph-note")).toContainText("Linked issue");
  await expect(page.locator(".graph-note")).not.toContainText("Closed by PR");
  await page.locator("[data-view=path]").click();
  await expect(page).toHaveURL(/tour=pr121/);
  await page.goBack();
  await expect(page.locator("[data-node=center]")).toContainText("PR #121");
  await page.locator("input[type=search]").fill("#111");
  await expect(page.locator("[data-node=center]")).toContainText("PR #111");
  await page.getByRole("button", { name: "Play this case" }).click();
  await expect(page).toHaveURL(/tour=pr111/);
});
test("graph distinguishes CI failure and the recorded diff from a successful merge", async ({
  page,
}) => {
  await page.route("**/data.json", async (r) => {
    const data = await (await r.fetch()).json();
    const row = data.items.find((x: { id: string }) => x.id === "pr101");
    row.url = "https://github.com/relay/river/pull/101";
    row.evidence = [
      {
        type: "change",
        path: "src/main.ts",
        label: "Diff · src/main.ts",
        url: row.url + "/files",
        additions: 4,
        deletions: 1,
      },
      {
        type: "check",
        label: "Run failed",
        check: "FAILURE",
        url: row.url + "/checks",
      },
    ];
    await r.fulfill({ json: data });
  });
  await page.goto("/preview/#lang=en&view=focus");
  await expect(page.locator(".changes")).toContainText("+4 −1");
  await page.locator("[data-node=check]").click();
  await expect(page.locator(".graph-note")).toContainText("Run failed");
  await expect(page.locator(".graph-note a")).toHaveAttribute(
    "href",
    /checks$/,
  );
  await expect(page.locator("[data-node=center]")).toContainText("Merged");
  await page.locator("[data-node=files]").click();
  await expect(page.locator(".graph-note")).toContainText("src/main.ts");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});

test("film keeps controls with the scene and shows sourced changes as the playhead moves", async ({
  page,
}) => {
  await page.route("**/data.json", async (r) => {
    const d = await (await r.fetch()).json();
    const row = d.items.find((x: { id: string }) => x.id === "pr101");
    row.url = "https://github.com/relay/river/pull/101";
    row.evidence = [
      {
        type: "change",
        path: "src/stream.ts",
        label: "Diff · src/stream.ts",
        sha: "abcd123456789",
        url: row.url + "/files",
        additions: 12,
        deletions: 4,
      },
    ];
    d.tours = [];
    await r.fulfill({ json: d });
  });
  await page.goto("/preview/#lang=en&view=focus&item=pr101");
  await page.locator(".graph-cta .play").click();
  await page.locator(".film .controls .play").click();
  await page.locator(".path button").filter({ hasText: "stream.ts" }).click();
  const seek = page.getByLabel("Seek step");
  await seek.fill("200");
  await expect(page.locator(".film .line-delta")).toContainText("+12");
  await expect(page.locator(".line-delta i")).toHaveAttribute("style", /75%/);
  await expect(page.locator(".film-source")).toHaveAttribute("href", /files$/);
  await expect(page.locator(".film .caption")).toBeInViewport();
  await seek.fill(String(+(await seek.getAttribute("max"))! - 100));
  await expect(page.locator(".evidence-rows [data-focus=now]")).toContainText(
    "No CI result",
  );
  await expect(page.locator(".controls .play")).toHaveAccessibleName("Play");
  await expect(
    page.locator(".film .path [aria-current=true]"),
  ).toBeInViewport();
});

test("portfolio, graph, player and Studio share the same typography and action colors", async ({
  page,
}) => {
  await page.goto("/preview/#lang=zh");
  const appearance = async (heading: string, action: string) => {
    await page.mouse.move(0, 0);
    await expect(page.locator(heading)).toBeVisible();
    await expect(page.locator(action)).toBeVisible();
    return page.evaluate(
      ([title, button]) => {
        const text = getComputedStyle(document.querySelector(title)!);
        const control = getComputedStyle(document.querySelector(button)!);
        return {
          page: getComputedStyle(document.body).backgroundColor,
          ink: text.color,
          font: text.fontFamily,
          weight: text.fontWeight,
          action: control.backgroundColor,
          label: control.color,
        };
      },
      [heading, action],
    );
  };
  const home = await appearance(".feature h2", ".feature .card");
  expect(home.action).not.toBe(home.label);
  expect(home.ink).not.toBe(home.page);
  await page.locator(".site-nav button").last().click();
  await page.locator(".chart-links button").nth(1).click();
  expect(await appearance(".graph-detail h2", ".graph-cta .play")).toEqual(
    home,
  );
  await page.locator(".graph-cta .play").click();
  expect(await appearance(".film .cue-name", ".film .controls .play")).toEqual(
    home,
  );
  // Studio can be narrower than the visitor stage. The gradient follows the
  // cards, so compare the rendered color stops independently of its position.
  const backdrop = () =>
    page
      .locator(".film .scene-art")
      .evaluate((el) =>
        getComputedStyle(el).backgroundImage.match(/rgba?\([^)]+\)/g),
      );
  const stage = await backdrop();
  expect(stage).toContain(home.page);
  await page.goto("/#lang=zh");
  expect(await appearance(".film .cue-name", ".frame .play")).toEqual(home);
  expect(await backdrop()).toEqual(stage);
});

test("mobile records show results first and preserve scroll, search and repository drill-down", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/preview/#lang=en&view=records");
  const entries = page.locator(".list .entry");
  await expect(entries.nth(2)).toBeInViewport();
  await page.getByRole("searchbox").fill("river");
  await entries.first().click();
  await expect(page.locator(".case-reader")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("river");
  await page.locator(".site-nav button").last().click();
  await page.locator(".distribution .entry").first().click();
  await expect(page).toHaveURL(/view=records.*repo=/);
  await expect(page.locator(".advanced summary")).toContainText("relay/river");
  await page.locator(".filters button").first().click();
  await entries.nth(15).scrollIntoViewIfNeeded();
  const offset = await page.evaluate(() => scrollY);
  await entries.nth(15).click();
  await expect(page.locator(".reader-meta")).toBeInViewport();
  await page.goBack();
  await expect
    .poll(() => page.evaluate(() => scrollY))
    .toBeGreaterThan(offset - 120);
});

test("repository overview defers the record graph and status legend", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en&view=explore");
  await expect(page.locator(".list,#stage")).toHaveCount(0);
  await page.locator(".chart-links button").first().click();
  await expect(page.locator("#stage canvas").first()).toBeVisible();
  await expect(page.locator(".legend")).toHaveCount(0);
  await page.locator(".map-summary button").click();
  await expect(page.locator(".legend")).toBeVisible();
  await expect(page.locator("#stage canvas").first()).toBeVisible();
});

test("chart switching keeps the canvas anchored and ignores superseded requests", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/echarts.min.js", async (r) => {
    await held;
    await r.continue();
  });
  await page.goto("/preview/#view=focus&lang=en");
  const tab = (v: string) => page.locator('[data-view="' + v + '"]');
  await page.locator("[data-node=center]").waitFor();
  const box = () =>
    page
      .locator("#scene")
      .evaluate((el) => [el.getBoundingClientRect().top, el.clientHeight]);
  const initial = await box();
  await tab("sun").click();
  await expect(page.locator(".chart-wait")).toBeVisible();
  await expect(page.locator("[data-node=center]")).toBeVisible();
  await tab("people").click();
  release();
  await page.waitForFunction(() => !!(window as any).echarts);
  await expect(tab("people")).toHaveAttribute("aria-pressed", "true");
  for (const view of ["people", "map", "sun", "focus"]) {
    await tab(view).click();
    await expect(tab(view)).toHaveAttribute("aria-pressed", "true");
    expect(await box()).toEqual(initial);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await tab("people").click();
  await expect(page.locator(".view-switch")).toHaveAttribute("data-marked", "");
  expect(
    await page
      .locator(".view-switch")
      .evaluate((el) => getComputedStyle(el, "::before").transitionDuration),
  ).toBe("0s");
});

test("a selected contribution survives a detour through the repository map", async ({
  page,
}) => {
  await page.goto("/preview/#lang=en&view=focus");
  await page.getByLabel("Contribution in focus").selectOption("pr121");
  await page.locator("[data-view=map]").click();
  await expect(page.locator("#stage canvas").first()).toBeAttached();
  await page.locator("[data-view=path]").click();
  await expect(page).toHaveURL(/tour=pr121/);
  await page.goBack();
  await page.locator("[data-view=focus]").click();
  await expect(page.getByLabel("Contribution in focus")).toHaveValue("pr121");
});

test("sunburst totals include the long tail and expose every repository by keyboard", async ({
  page,
}) => {
  await page.route("**/data.json", async (route) => {
    const data = await (await route.fetch()).json();
    for (let i = 0; i < 45; i++)
      data.items.push({
        ...data.items[0],
        id: "extra" + i,
        repo: "extra/project-" + i,
      });
    await route.fulfill({ json: data });
  });
  await page.goto("/preview/#lang=en&view=sun");
  await expect(page.locator(".sun-count b")).toHaveText("70");
  const rows = page.locator(".sun-list button");
  await expect(rows).toHaveCount(50);
  await rows.last().focus();
  const scroll = () => page.locator(".sun-list").evaluate((el) => el.scrollTop);
  await expect.poll(scroll).toBeGreaterThan(0);
  const before = await scroll();
  await expect(page.locator(".sun-count b")).toHaveText("1");
  await page.keyboard.press("Enter");
  await expect(page.locator(".scope-label")).toContainText("extra/project-44");
  await expect(rows).toHaveCount(1);
  await page.goBack();
  await expect(rows).toHaveCount(50);
  await expect.poll(scroll).toBe(before);
  await rows.last().click();
  await expect(rows).toHaveCount(1);
  await rows.first().click();
  await expect(page.locator(".selected-record")).toContainText(
    "extra/project-44",
  );
});

test("3D starts still, respects changes in motion preference and survives a return", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Requires WebGL");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/preview/#lang=en&view=space");
  const spin = page.locator("#spin");
  await expect(spin).toHaveAttribute("aria-pressed", "false");
  await spin.click();
  await expect(spin).toHaveAttribute("aria-pressed", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(spin).toHaveAttribute("aria-pressed", "false");
  await page.locator("[data-view=people]").click();
  await page.locator("[data-view=space]").click();
  await expect(page.locator(".tag:visible").first()).toBeVisible();
  await expect(spin).toHaveAttribute("aria-pressed", "false");
});

test("switching sunburst records preserves the canvas, list, focus and reading position", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/preview/#view=sun&lang=en&repo=relay%2Friver");
  const rows = page.locator(".sun-list button");
  const canvas = await page.locator(".sun-plot canvas").first().elementHandle();
  const list = await page.locator(".sun-list").elementHandle();
  const position = () =>
    page.evaluate(() => [
      scrollY,
      document.querySelector(".sun-list")!.scrollTop,
    ]);
  await rows.nth(1).focus();
  const start = await position();
  for (const i of [1, 2, 1]) {
    const row = rows.nth(i);
    await row.focus();
    const number = await row.locator("span").innerText();
    await page.keyboard.press("Enter");
    await expect(page.locator(".selected-record")).toContainText(
      number.split(" · ")[0],
    );
    await expect(row).toHaveAttribute("aria-current", "true");
    await expect(row).toBeFocused();
    expect(await canvas!.evaluate((el) => el.isConnected)).toBe(true);
    expect(await list!.evaluate((el) => el.isConnected)).toBe(true);
    expect(await position()).toEqual(start);
  }
  await page.goBack();
  await expect(rows.nth(2)).toHaveAttribute("aria-current", "true");
  expect(await canvas!.evaluate((el) => el.isConnected)).toBe(true);
  if (page.viewportSize()!.width <= 960) {
    await page.locator(".chart-details").click();
    await expect(page.locator("article aside")).toBeFocused();
    await expect(page.locator(".selected-record")).toBeInViewport();
  }
});

test("opening and closing evidence leaves the map mounted", async ({
  page,
}) => {
  await page.goto("/preview/#view=map&lang=en");
  const canvas = await page.locator("#stage canvas").first().elementHandle();
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(page.locator("aside")).toBeVisible();
  expect(await canvas!.evaluate((el) => el.isConnected)).toBe(true);
  await page.goBack();
  await expect(page.locator("aside")).toHaveCount(0);
  expect(await canvas!.evaluate((el) => el.isConnected)).toBe(true);
});

test("a standalone portfolio renders another account and palette without requesting the example site", async ({
  page,
}) => {
  const upstream: string[] = [];
  page.on("request", (req) => {
    if (new URL(req.url()).hostname === "wufei-png.github.io")
      upstream.push(req.url());
  });
  await page.route("**/data.json", async (route) => {
    const data = await (await route.fetch()).json();
    await route.fulfill({
      json: { ...data, user: "another-developer", demo: false },
    });
  });
  await page.goto("/preview/#lang=en");
  await expect(page.locator(".identity h1")).toHaveText("another-developer");
  await expect(
    page.locator('a[href*="/wufei-png/contributions/"]'),
  ).toHaveCount(0);
  await page.addStyleTag({
    content: "html:root{--accent:#803780;--paper:#fffaf8;--sans:Georgia,serif}",
  });
  await page.locator(".site-nav button").last().click();
  await page.locator(".chart-links button").first().click();
  await expect(page.locator("#stage canvas").first()).toBeVisible();
  expect(
    await page
      .locator("#stage")
      .evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--accent").trim(),
      ),
  ).toBe("#803780");
  await page.locator("[data-view=sun]").click();
  await expect(page.locator(".sun-count b")).toHaveText("25");
  expect(upstream).toEqual([]);
});

test("chart changes keep the incoming panel and sunburst painted on every frame", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/preview/#view=sun&lang=en&repo=relay%2Friver");
  await page.locator(".sun-list button").first().waitFor();
  const frames = await page.evaluate(async () => {
    const frames: { name: string; opacity: number; painted: boolean }[] = [];
    for (const selector of [
      ".sun-list button:nth-child(2)",
      ".sun-list button:nth-child(3)",
      "[data-view=people]",
      "[data-view=sun]",
    ]) {
      document.querySelector<HTMLButtonElement>(selector)!.click();
      const start = performance.now();
      do {
        await new Promise(requestAnimationFrame);
        const canvas =
          document.querySelector<HTMLCanvasElement>(".sun-plot canvas");
        const people = document.querySelector(".people");
        const detail =
          document.querySelector("article aside") ||
          document.querySelector("article")!;
        const opacity = Math.min(
          ...[detail, people || document.querySelector("#stage")!].map((el) =>
            Number(getComputedStyle(el).opacity),
          ),
        );
        let painted = !!people;
        if (canvas) {
          const ctx = canvas.getContext("2d")!;
          const line = ctx.getImageData(
            0,
            Math.floor(canvas.height / 2),
            canvas.width,
            1,
          ).data;
          painted = line.some((a, i) => i % 4 === 3 && a > 100);
        }
        frames.push({ name: selector, opacity, painted });
      } while (
        performance.now() - start < 400 ||
        document.documentElement.hasAttribute("data-ct-transition")
      );
    }
    return frames;
  });
  expect(frames.filter((f) => !f.painted || f.opacity < 1)).toEqual([]);
  await expect(page.locator(".sun-list button").nth(2)).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("a late chart cannot move the return button between press and release", async ({
  page,
}) => {
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/echarts.min.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/preview/#lang=en&view=path");
  await page.locator(".actions button").nth(1).click();
  const back = page.getByText("Back to tour", { exact: true });
  await expect(back).toBeVisible();
  await page.locator("[data-view=sun]").click();
  await expect(page.locator(".chart-wait")).toBeVisible();
  await back.hover();
  await page.mouse.down();
  release();
  await page.waitForFunction(() => !!(window as any).echarts);
  await expect(page.locator("[data-view=path]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.mouse.up();
  await expect(page.locator("aside")).toHaveCount(0);
  await expect(page.locator(".chart-wait")).toHaveCount(0);
});

test("the desktop detail actions stay put through charts, evidence and comparison", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/preview/#view=focus&lang=en&repo=relay%2Friver");
  await page.locator("[data-node=center]").waitFor();
  const actions = page.locator("article .actions");
  const top = () => actions.evaluate((el) => el.getBoundingClientRect().top);
  const start = await top();
  for (const view of ["map", "sun", "people", "sun"]) {
    const tab = page.locator("[data-view=" + view + "]");
    await tab.click();
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    expect(Math.abs((await top()) - start)).toBeLessThan(2);
  }
  await page.locator(".sun-list button").nth(1).click();
  await expect(page.locator(".selected-record")).toBeVisible();
  await expect(actions).toBeInViewport();
  for (const i of [1, 2, 0]) {
    const button = actions.locator("button").nth(i);
    // Use real viewport coordinates so automation cannot re-center a control
    // during a transition or follow a button that moved away.
    const box = (await button.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, start + box.height / 2);
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await page.waitForFunction(
      () => !document.documentElement.dataset.ctTransition,
    );
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(Math.abs((await top()) - start)).toBeLessThan(2);
    await expect(page.locator("article aside")).toBeInViewport();
  }
});

test("tour tabs and mobile filters retain their position across content changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/preview/#view=sun&lang=en");
  await page.locator(".sun-count").waitFor();
  const tab = page.locator("[data-view=path]");
  const initial = await tab.boundingBox();
  await tab.click();
  await expect(tab).toHaveAttribute("aria-pressed", "true");
  expect(await tab.boundingBox()).toEqual(initial);
  await page.locator("[data-view=sun]").click();
  await page.locator(".actions button").nth(2).click();
  await page.locator("article aside").waitFor();
  const rail = page.locator(".quick");
  await rail.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const top = () => rail.evaluate((el) => el.getBoundingClientRect().top);
  for (const i of [1, 3, 4, 0]) {
    const before = await top();
    const button = rail.locator("button").nth(i);
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    expect(Math.abs((await top()) - before)).toBeLessThan(2);
  }
  const search = page.locator("main > .filters input");
  const before = await top();
  await search.fill("no-matching-contribution");
  await expect(page.locator("#scene .empty")).toBeVisible();
  await expect(search).toBeFocused();
  expect(Math.abs((await top()) - before)).toBeLessThan(2);
  await search.clear();
  await expect(page.locator(".sun-count")).toBeVisible();
  expect(Math.abs((await top()) - before)).toBeLessThan(2);
});

test("sunburst rows use distinct marks and retain full accessible labels", async ({
  page,
}) => {
  await page.goto("/preview/#view=sun&lang=zh&repo=relay%2Friver");
  for (const [number, mark, description] of [
    [101, "merged", "PR · 已合并"],
    [103, "pr", "PR · 开放中"],
    [104, "resolved", "Issue · 已关闭"],
  ] as const) {
    const row = page
      .locator(".sun-list button")
      .filter({ hasText: "#" + number + " ·" });
    await expect(row.locator("use")).toHaveAttribute("href", "#ct-" + mark);
    await expect(row).toHaveAccessibleName(
      new RegExp(description + " · relay/river#" + number),
    );
    await expect(row.locator("b")).toHaveCount(0);
    expect(
      await row
        .locator("use")
        .evaluate((el) => (el as SVGGraphicsElement).getBBox().width),
    ).toBeGreaterThan(0);
  }
  await expect(page.locator(".legend [data-status=MERGED]")).toContainText(
    "已合并",
  );
});
