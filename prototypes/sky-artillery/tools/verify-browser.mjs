import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { chromium, expect, webkit } from "@playwright/test";

const preview = process.env.SKY_PREVIEW ?? "http://127.0.0.1:3000/";
const evidence = process.env.SKY_EVIDENCE_DIR;
let browser;
before(async () => {
  const useWebKit = process.env.SKY_BROWSER === "webkit";
  const engine = useWebKit ? webkit : chromium;
  browser = await engine.launch({
    executablePath: useWebKit ? process.env.PLAYWRIGHT_WEBKIT_EXECUTABLE : process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  });
});
after(() => browser?.close());

async function newPage(t, options) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("requestfailed", request => errors.push(request.url()));
  page.on("response", response => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  return page;
}

async function standaloneHtml(t) {
  const dir = await mkdtemp(join(tmpdir(), "arcadex-sky-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "phao-dai-gio.html");
  const build = fileURLToPath(new URL("./build-pixel-offline.mjs", import.meta.url));
  const source = fileURLToPath(new URL("../", import.meta.url));
  execFileSync(process.execPath, [build, source, file]);
  return readFile(file, "utf8");
}

test("offline movement shares keyboard and touch limits and updates the shot origin", async t => {
  const page=await newPage(t,{offline:true,viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  await expect(page.locator("#move-controls")).toBeHidden();
  await page.locator("#mode-local").tap();
  const actor=page.locator('[data-player="0"]');
  const right=page.getByRole("button",{name:"Di chuyển sang phải",exact:true});
  await right.tap();
  await expect(actor).toHaveAttribute("data-world-x","156");
  await page.locator("#arena").focus();
  await page.keyboard.press("d");
  await expect(actor).toHaveAttribute("data-world-x","168");
  await expect(right).toBeDisabled();
  await expect(page.locator("#move-status")).toContainText("Còn 0 bước");
  if(evidence){await page.locator("#move-controls").scrollIntoViewIfNeeded();await page.screenshot({path:join(evidence,"movement-320.png"),animations:"disabled"});}
  await page.getByRole("button",{name:"Bắn",exact:true}).tap();
  await page.clock.runFor(800);
  await expect(page.locator("#turn-label")).toHaveText("LƯỢT 2 · ĐỘI MÂY");
  await expect(page.locator("#move-status")).toContainText("Còn 2 bước");
  await page.locator("#restart").tap();
  await expect(actor).toHaveAttribute("data-world-x","144");
  await page.locator("#mode-practice").tap();
  await expect(page.locator("#move-controls")).toBeHidden();
});

test("the guided course works offline, retries mistakes and leads into a real bot duel", async t => {
  const page = await newPage(t, { offline: true, viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  await page.locator("#course-start").tap();
  await expect(page.locator("#drill-count")).toHaveText("Học chơi · 1/3");
  await expect(page.locator("#power")).toHaveValue("55");
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  const result = page.locator("#drill-result");
  const shot = async () => { await fire.tap(); await page.clock.runFor(800); };
  await shot();
  await expect(result).toContainText("Chưa trúng bia");
  await expect(page.locator("#drill-next")).toBeHidden();
  await page.locator("#drill-retry").tap();
  await page.locator("#power").fill("65");
  await shot();
  await expect(result).toContainText("Đã trúng bia");
  await page.locator("#drill-next").tap();
  await expect(page.locator("#drill-count")).toHaveText("Học chơi · 2/3");
  await expect(page.locator("#wind-label")).toContainText("phải 2");
  await expect(page.locator('#arena [data-aim-path="no-wind"]')).toBeAttached();
  await shot();
  await expect(result).toContainText("gió làm đổi kết quả");
  await page.locator("#drill-next").tap();
  await expect(page.locator("#drill-count")).toHaveText("Học chơi · 3/3");
  await expect(page.locator("#mode-practice")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#mode-local")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#arena-name")).toHaveText("BẾN MÂY VỠ");
  await page.locator("#angle").fill("27");
  await page.locator("#power").fill("93");
  await shot();
  await expect(result).toContainText("Đạn thường không phá được mái");
  await page.locator("#drill-retry").tap();
  await page.locator("#weapon-toggle").tap();
  await page.locator('button[data-weapon="cloud"]').tap();
  await page.locator("#angle").fill("27");
  await page.locator("#power").fill("93");
  await shot();
  await expect(page.locator("#drill-count")).toHaveText("Đã hoàn thành khóa tập");
  await expect(page.locator('#arena [data-cover-panel="left"]')).toHaveCount(0);
  await expect(result).toContainText("Mái chắn trái đã vỡ");
  const bot = page.locator("#course-bot");
  await expect(bot).toBeVisible();
  await bot.scrollIntoViewIfNeeded();
  if (evidence) await page.screenshot({ path: join(evidence, "course-complete-320.png"), animations: "disabled" });
  await bot.tap();
  await expect(page.locator("#drill-panel")).toBeHidden();
  await expect(page.locator("#edition")).toHaveText("BOT · DỄ");
  await expect(page.locator("#arena-name")).toHaveText("XƯỞNG MÁI NỔI");
  await shot();
  await page.clock.runFor(3000);
  await expect(page.locator("#turn-label")).toHaveText("LƯỢT 3 · ĐỘI LÁ");
  await page.locator("#mode-practice").tap();
  await expect(page.locator("#course-start")).toHaveText("Ôn lại · 3 bước");
});

test("the guided course resumes the next incomplete lesson after reload and exits cleanly", async t => {
  const page = await newPage(t, { viewport: { width: 390, height: 844 } });
  await page.goto(preview);
  const start = page.locator("#course-start");
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  await start.click();
  await page.locator("#power").fill("65");
  await fire.click();
  await expect(page.locator("#drill-result")).toContainText("Đã trúng bia");
  await page.reload();
  await expect(page.locator("#drill-panel")).toBeHidden();
  await expect(start).toHaveText("Học tiếp · Bước 2/3");
  await start.click();
  await expect(page.locator("#drill-title")).toHaveText("Đọc gió ngang");
  await page.locator("#drill-exit").click();
  await expect(start).toBeFocused();
  await expect(page.locator("#drill-panel")).toBeHidden();
  await expect(page.locator("#lesson-select")).toHaveValue("free");
  await start.click();
  await fire.click();
  await expect(page.locator("#drill-result")).toContainText("gió làm đổi kết quả");
  await page.reload();
  await expect(start).toHaveText("Học tiếp · Bước 3/3");
  await start.click();
  await expect(page.locator("#drill-title")).toHaveText("Phá mái mở đường");
  await page.locator("#mode-local").click();
  await expect(page.locator("#drill-panel")).toBeHidden();
  await expect(fire).toBeEnabled();
  await page.locator("#mode-practice").click();
  await expect(start).toHaveText("Học tiếp · Bước 3/3");
});

test("arena keys are scoped to focus, and holding Space fires once", async t => {
  const page = await newPage(t);
  await page.goto(preview);
  const arena = page.locator("#arena");
  const turn = page.locator("#turn-label");
  const stepsToArena = await page.locator(".modes").getByRole("button").count() + 1;
  for (let i = 0; i < stepsToArena; i++) await page.keyboard.press("Tab");
  await expect(arena).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#angle")).toHaveValue("44");

  await page.keyboard.down("Space");
  await expect(page.locator("#charge-track")).toHaveAttribute("data-active", "true");
  await page.keyboard.press("Escape");
  await page.keyboard.up("Space");
  await expect(turn).toHaveText(/LẦN BẮN 1/);

  await page.keyboard.down("Space");
  await page.keyboard.press("Tab");
  await page.keyboard.up("Space");
  await expect(arena).not.toBeFocused();
  await page.keyboard.press("f");
  await expect(turn).toHaveText(/LẦN BẮN 1/);

  await arena.focus();
  await page.keyboard.down("Space");
  await page.waitForFunction(() => Number(document.querySelector("#power").value) >= 25);
  await page.keyboard.up("Space");
  await expect(turn).toHaveText(/LẦN BẮN 2/);
  await page.keyboard.down("f");
  await expect(turn).toHaveText(/LẦN BẮN 3/);
  await page.keyboard.down("f");
  await page.keyboard.up("f");
  await expect(turn).toHaveText(/LẦN BẮN 3/);
});

test("Bắn keeps keyboard focus while busy and ignores held Enter", async t => {
  const page = await newPage(t, { viewport: { width: 1366, height: 768 } });
  await page.goto(preview);
  const fire = page.locator("#fire");
  const turn = page.locator("#turn-label");
  await fire.focus();
  await page.keyboard.down("Enter");
  await expect(fire).toBeDisabled();
  await expect(fire).toBeFocused();
  await expect(turn).toHaveText(/LẦN BẮN 2/);
  await expect(fire).toBeEnabled();
  await expect(fire).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(turn).toHaveText(/LẦN BẮN 2/);
  await page.keyboard.press("Enter");
  await expect(turn).toHaveText(/LẦN BẮN 3/);
  if (evidence) await page.screenshot({ path: join(evidence, "desktop-keyboard.png") });
});

for (const [width, height] of [[320, 568], [390, 844], [667, 375], [844, 390]]) {
  test(`sân, nút chỉnh và Bắn cùng hiển thị ở ${width}×${height}`, async t => {
    const page = await newPage(t, { viewport: { width, height }, isMobile: true, hasTouch: true });
    const turn = page.locator("#turn-label");
    await page.goto(preview);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    for (const mode of await page.locator(".modes").getByRole("button").all()) {
      await expect(mode).toBeInViewport({ ratio: 1 });
    }
    for (const selector of ["#arena", "#fire", "[data-adjust]"]) {
      for (const control of await page.locator(selector).all()) {
        const bounds = await control.boundingBox();
        assert.ok(bounds, selector);
        assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width, selector);
        assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= height, selector);
        assert.ok(bounds.width >= 44 && bounds.height >= 44, selector);
      }
    }
    await page.getByRole("button", { name: "Tăng góc", exact: true }).tap();
    await expect(page.locator("#angle")).toHaveValue("46");
    await expect(turn).toHaveText(/LẦN BẮN 1/);
    await page.locator("#fire").tap();
    await expect(turn).toHaveText(/LẦN BẮN 2/);
    await expect(page.locator("#arena")).toBeInViewport({ ratio: 1 });
    await expect(page.locator("#fire")).toBeInViewport({ ratio: 1 });
    if (evidence) await page.screenshot({ path: join(evidence, `touch-${width}x${height}.png`) });
  });
}

test("a touch tap on the charge track cancels, a drag fires once", async t => {
  const page = await newPage(t, {
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
  await page.goto(preview);
  const track = page.locator("#charge-track");
  const turn = page.locator("#turn-label");
  await track.tap();
  await expect(turn).toHaveText(/LẦN BẮN 1/);
  await expect(page.locator("#power")).toHaveValue("65");
  const { x, y, width, height } = await track.boundingBox();
  const client = await page.context().newCDPSession(page);
  const touchY = Math.round(y + height / 2);
  const touch = (type, fraction) => client.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: fraction === undefined ? [] : [{ x: Math.round(x + fraction * width), y: touchY }],
  });
  await touch("touchStart", .2);
  await touch("touchMove", .65);
  await expect(track).toHaveAttribute("data-active", "true");
  await touch("touchEnd");
  await expect(turn).toHaveText(/LẦN BẮN 2/);
  await expect(page.locator("#recap-detail")).toContainText("Lực 65%");
});

test("Đọc gió ngang compares a calm hit with a windy miss on the practice field", async t => {
  const page = await newPage(t, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto(preview);
  await page.getByRole("combobox", { name: "Bài tập tự chọn" }).selectOption("wind");
  const calmTrace = page.locator('[data-aim-path="no-wind"]');
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  const feedback = page.locator("#lesson-feedback");
  await expect(calmTrace).toHaveCount(0);
  await fire.tap();
  await expect(feedback).toContainText("gió lặng");
  await expect(calmTrace).toBeAttached();
  await expect(page.locator("#forecast-reader")).toHaveText(
    "Dự kiến phát tiếp: Đạn chạm sàn. Gió ngang lặng, giữ cột khí: Trúng bia.",
  );
  if (evidence) await page.screenshot({ path: join(evidence, "wind-lesson-390x844.png"), fullPage: true });
  await fire.tap();
  await expect(feedback).toHaveAttribute("data-result", "pass");
  await expect(feedback).toContainText("Nếu gió ngang lặng: Trúng bia.");
  await page.getByRole("button", { name: "1v1 chuyền máy" }).tap();
  await expect(calmTrace).toHaveCount(0);
  await expect(feedback).toBeHidden();
});

test("full motion is the default and the game remembers an explicit reduced-motion choice", async t => {
  const page = await newPage(t, { reducedMotion: "reduce" });
  await page.goto(preview);
  assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), true);
  const toggle = page.getByRole("checkbox", { name: "Giảm chuyển động" });
  const fire = page.locator("#fire");
  const projectile = page.locator("[data-projectile-raster]");
  const impact = page.locator('[data-vfx="dong-phach"]:not([data-vfx-frame="still"])');
  await expect(toggle).not.toBeChecked();
  await expect(page.locator(".air-rise").first()).toHaveCSS("animation-name", "air-rise");
  await expect(page.locator('[data-player="0"]')).toHaveCSS("animation-name", "actor-idle");
  await fire.click();
  await expect(projectile).toBeVisible();
  await expect(impact).toBeVisible();

  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(toggle).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-reduced-motion", "");
  if (evidence) await page.screenshot({ path: join(evidence, "motion-setting.png") });

  await page.reload();
  await expect(toggle).toBeChecked();
  await expect(page.locator(".arena-air")).toBeHidden();
  await expect(page.locator('[data-player="0"]')).toHaveCSS("animation-name", "none");
  const shot = await fire.evaluate(button => {
    button.click();
    return {
      projectile: Boolean(document.querySelector("[data-projectile-raster]")),
      impact: document.querySelector("[data-vfx]")?.getAttribute("data-vfx-frame"),
    };
  });
  assert.deepEqual(shot, { projectile: false, impact: "still" });
  await expect(page.locator("[data-shot-fx]")).not.toHaveAttribute("data-event", /.+/);

  await toggle.uncheck();
  await page.reload();
  await expect(toggle).not.toBeChecked();
  await fire.click();
  await expect(projectile).toBeVisible();
});

test("airflow, charge, launch, damage and both miss effects follow the committed shot", async t => {
  const page = await newPage(t, { viewport: { width: 1366, height: 768 } });
  await page.clock.install();
  await page.goto(preview);
  const arena = page.locator("#arena");
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  const effect = arena.locator("[data-shot-fx]");
  const health = page.locator(".team-b .tank-hp>span");
  await expect(arena).toHaveAttribute("data-wind", "calm");
  await expect(arena.locator(".air-rise").first()).toHaveCSS("animation-name", "air-rise");
  await expect(arena.locator('[data-player="0"]')).toHaveCSS("animation-name", "actor-idle");
  await health.evaluate(node => { node.dataset.qaIdentity = "before-hit"; });

  await arena.focus();
  await page.keyboard.down("Space");
  await page.clock.runFor(285);
  await expect(arena.locator(".arena-charge-fx")).toBeVisible();
  if (evidence) await arena.screenshot({ path: join(evidence, "vfx-charge.png") });
  await page.keyboard.press("Escape");
  await page.keyboard.up("Space");
  await expect(arena.locator(".arena-charge-fx")).toBeHidden();

  await fire.click();
  await expect(effect).toHaveAttribute("data-event", "muzzle");
  await page.clock.runFor(350);
  await expect(arena.locator(".projectile-wake").first()).toBeAttached();
  if (evidence) await arena.screenshot({ path: join(evidence, "vfx-flight.png") });
  await page.clock.runFor(500);
  await expect(effect).toHaveAttribute("data-event", "hit");
  await expect(effect.locator(".burst-damage")).toHaveText("−34");
  await expect(arena.locator('[data-player="1"]')).toHaveAttribute("data-hit", "");
  await expect(health).toHaveAttribute("data-qa-identity", "before-hit");
  await expect(health).toHaveAttribute("style", "width: 66%;");
  await expect(arena).toHaveAttribute("data-wind", "right");
  await expect(arena.locator(".air-drift").first()).toHaveCSS("animation-name", "air-drift");
  if (evidence) {
    await expect(effect.locator(".burst-damage")).toHaveCSS("opacity", "1");
    await arena.screenshot({ path: join(evidence, "vfx-hit.png") });
  }

  await page.locator("#restart").click();
  await expect(effect).not.toHaveAttribute("data-event", /.+/);
  await page.locator("#angle").fill("15");
  await page.locator("#power").fill("15");
  await fire.click();
  await page.clock.runFor(820);
  await expect(effect).toHaveAttribute("data-event", "terrain");
  await expect(effect.locator(".burst-damage")).toHaveCount(0);

  await page.locator("#restart").click();
  await page.locator("#power").fill("100");
  await fire.click();
  await page.clock.runFor(820);
  await expect(effect).toHaveAttribute("data-event", "offboard");
  await expect(effect.locator(".burst-damage")).toHaveCount(0);
});

for (const font of [null, "DejaVu Sans"]) {
// Ubuntu CI and user machines can use a wider system font than the local browser.
test(`offline tactics select, cancel, travel with the shot and change the next turn at 320px (${font ?? "system font"})`, async t => {
  const page = await newPage(t, { offline: true, viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  if (font) await page.addStyleTag({ content: `:root { font-family: "${font}" }` });
  const picker = page.locator("#tactic-picker");
  const dialog = page.getByRole("dialog", { name: "Hiệu ứng phát bắn" });
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  const team = page.locator(".team-b .team-effects");
  await expect(picker).toBeHidden();
  await page.getByRole("button", { name: "1v1 chuyền máy" }).tap();
  await expect(picker).toBeInViewport({ ratio: 1 });
  await picker.tap();
  await expect(dialog.getByRole("button", { name: "Đóng", exact: true })).toBeFocused();
  await expect(dialog.locator("#tactic-options button")).toHaveCount(6);
  if (evidence) await page.screenshot({ path: join(evidence, "tactic-picker-320.png"), animations: "disabled" });
  await dialog.getByRole("button", { name: /^Tụ Lực/ }).tap();
  await expect(picker).toBeFocused();
  await expect(picker).toHaveText("Tụ Lực");
  await picker.tap();
  await dialog.getByRole("button", { name: "Dùng đạn thường" }).tap();
  await expect(picker).toHaveText("Hiệu ứng");
  await picker.tap();
  await dialog.getByRole("button", { name: /^Nặng Nòng/ }).tap();
  await fire.tap();
  await page.clock.runFor(280);
  await expect(page.locator("[data-projectile-raster]")).toHaveAttribute("data-tactic", "drag");
  await page.clock.runFor(520);
  await expect(team).toHaveText("▼Nặng Nòng");
  await expect(page.locator("#tactic-aim")).toHaveText("→ 57%");
  await expect(page.locator("#tactic-aim")).toHaveAttribute("title", "Nặng Nòng · Lực thực tế 57%");
  await expect(page.locator("#tactic-aim")).toBeInViewport({ ratio: 1 });
  await expect(fire).toBeInViewport({ ratio: 1 });
  if (evidence) await page.screenshot({ path: join(evidence, `tactic-drag-320-${font ?? "system"}.png`) });
  await fire.tap();
  await page.clock.runFor(820);
  await expect(team).toBeHidden();
  await expect(page.locator("#tactic-aim")).toBeHidden();
  await picker.tap();
  await expect(dialog.getByRole("button", { name: /^Nặng Nòng/ })).toBeDisabled();
  await dialog.getByRole("button", { name: "Đóng", exact: true }).tap();
  await page.getByRole("button", { name: "Thử lại cùng điều kiện" }).tap();
  await picker.tap();
  await expect(dialog.getByRole("button", { name: /^Nặng Nòng/ })).toBeEnabled();
});
}

test("the standalone training course teaches six tactics, retries a miss and exits cleanly", async t => {
  const page = await newPage(t, { offline: true, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  const panel = page.locator("#drill-panel");
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  const next = panel.getByRole("button", { name: "Bài tiếp theo" });
  const result = page.locator("#drill-result");
  const picker = page.locator("#tactic-picker");
  await page.getByRole("button", { name: "Bài tập hiệu ứng", exact: true }).tap();
  await expect(page.locator("#arena")).toBeFocused();
  await expect(page.locator('#arena [data-aim-path="training"]')).toBeAttached();
  await expect(panel).toHaveAttribute("data-result", "playing");
  await expect(fire).toBeInViewport({ ratio: 1 });
  await fire.tap();
  await page.clock.runFor(2000);
  await expect(panel).toHaveAttribute("data-result", "retry");
  await expect(next).toBeHidden();
  await expect(fire).toBeDisabled();
  await panel.getByRole("button", { name: "Thử lại bài" }).tap();
  await expect(panel).toHaveAttribute("data-result", "playing");

  for (const [index, name] of ["Tụ Lực", "Giáp Tre", "Nhựa Lá", "Nặng Nòng", "Tàn Hồng", "Rỉ Đồng"].entries()) {
    await expect(panel.getByRole("heading")).toHaveText(name);
    await picker.tap();
    const guided = page.locator("#tactic-options button[data-drill-target]");
    await expect(guided).toHaveAccessibleName(new RegExp(name));
    await guided.tap();
    await fire.tap();
    if (name === "Nặng Nòng") {
      await page.clock.runFor(790);
      await expect(page.locator("#tactic-aim")).toHaveText("→ 57%");
      await page.clock.runFor(1850);
    } else {
      await page.clock.runFor(2600);
    }
    if (name === "Tàn Hồng" || name === "Rỉ Đồng") {
      await expect(panel).toHaveAttribute("data-result", "playing");
      await expect(fire).toBeEnabled();
      if (name === "Rỉ Đồng") await page.locator("#power").fill("59");
      await fire.tap();
      await page.clock.runFor(2600);
    }
    const final = index === 5;
    await expect(panel).toHaveAttribute("data-result", final ? "complete" : "pass");
    await expect(result).toBeVisible();
    await expect(fire).toBeDisabled();
    if (final && evidence) {
      await panel.scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(evidence, "tactic-training-complete-390.png"), animations: "disabled" });
    }
    if (!final) await next.tap();
  }
  await panel.getByRole("button", { name: "Về luyện bắn" }).tap();
  await expect(panel).toBeHidden();
  await expect(picker).toBeHidden();
  await expect(page.getByRole("button", { name: "Bài tập hiệu ứng", exact: true })).toBeFocused();
});

test("Hẻm Cánh Diều can be selected for offline hotseat and bot matches", async t => {
  const page = await newPage(t, { offline: true, viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  const dialog = page.getByRole("dialog", { name: "Phòng chờ 1v1" });
  const map = dialog.getByLabel("Bản đồ");
  const ready = player => dialog.getByRole("button", { name: `Người chơi ${player} sẵn sàng` });
  const start = dialog.getByRole("button", { name: "Vào trận" });
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  const arena = page.locator("#arena");
  const hp = page.locator("[data-hp]");
  await page.getByRole("button", { name: "Phòng chờ", exact: true }).tap();
  await ready(1).tap();
  await ready(2).tap();
  await start.tap();
  await expect(dialog).toHaveAttribute("data-countdown", "");
  await map.selectOption("ravine");
  await expect(start).toBeDisabled();
  await expect(dialog.locator(".room-map-preview")).toHaveAttribute("data-map", "ravine");
  await page.clock.runFor(3100);
  await expect(dialog).toBeVisible();

  await ready(1).tap();
  await ready(2).tap();
  await start.tap();
  await page.clock.runFor(3100);
  await expect(dialog).toBeHidden();
  await expect(arena).toHaveAccessibleName(/Hẻm Cánh Diều/);
  await expect(arena.locator("[data-map-raster]")).toHaveAttribute("data-map-raster", "kite-ravine");
  await expect(arena.locator("[data-player]").first()).toHaveAttribute("data-feet-y", "326");
  await expect(page.locator("#legend-column")).toBeHidden();
  await expect(fire).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#power")).toHaveValue("73");
  for (const expected of [["100/100", "66/100"], ["66/100", "66/100"]]) {
    await fire.tap();
    await page.clock.runFor(830);
    await expect(hp).toHaveText(expected);
  }
  await expect(page.locator("#wind-label")).toHaveText("Gió: → phải 3");
  if (evidence) await page.screenshot({ path: join(evidence, "kite-ravine-mobile.png") });
  await page.getByRole("button", { name: "Thử lại cùng điều kiện" }).tap();
  await expect(arena).toHaveAttribute("data-map", "ravine");
  await expect(hp).toHaveText(["100/100", "100/100"]);

  await page.getByRole("button", { name: "Về phòng chờ" }).tap();
  await expect(map).toHaveValue("ravine");
  await dialog.getByLabel("Độ khó bot").selectOption("normal");
  await dialog.getByRole("button", { name: "Đấu với bot" }).tap();
  await fire.tap();
  await page.clock.runFor(2530);
  await expect(page.locator("#turn-label")).toHaveText("LƯỢT 3 · ĐỘI LÁ");
  await expect(arena).toHaveAttribute("data-map", "ravine");
});

test("Bình Xung Mây shows a splash and spends each seat's two shots independently", async t => {
  const page = await newPage(t, { offline: true, viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  const toggle = page.locator("#weapon-toggle");
  const menu = page.getByRole("dialog", { name: "Chọn vũ khí" });
  const option = id => menu.locator(`button[data-weapon="${id}"]`);
  const choose = async id => {
    await toggle.tap();
    await option(id).tap();
    await expect(menu).toBeHidden();
  };
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  const setPower = power => page.locator("#power").fill(String(power));
  const hp = page.locator("[data-hp]");
  await expect(toggle).toBeHidden();
  await page.getByRole("button", { name: "1v1 chuyền máy", exact: true }).tap();
  await expect(toggle).toBeInViewport({ ratio: 1 });
  await expect(fire).toBeInViewport({ ratio: 1 });
  await expect(toggle).toHaveAccessibleName("Vũ khí");
  await choose("cloud");
  await expect(toggle).toHaveAttribute("data-weapon", "cloud");
  await choose("seed");
  await expect(toggle).toHaveText("Vũ khí");
  await expect(toggle).toHaveAttribute("title", /Bình Xung Mây còn 2 phát/);
  await choose("cloud");
  await setPower(68);
  await fire.tap();
  await expect(page.locator('[data-projectile-raster][data-weapon="cloud"]')).toBeAttached();
  await page.clock.runFor(800);
  await expect(page.locator(".cloud-blast")).toBeAttached();
  await expect(page.locator("#shot-status")).toContainText("Bình Xung Mây nổ sát Đội Mây. −7 HP.");
  await expect(hp).toHaveText(["100/100", "93/100"]);
  await expect(toggle).toHaveAttribute("title", /Bình Xung Mây còn 2 phát/);
  if (evidence) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(evidence, "cloud-burst-mobile.png") });
  }

  await setPower(15);
  await fire.tap();
  await page.clock.runFor(800);
  await expect(toggle).toHaveAttribute("title", /Bình Xung Mây còn 1 phát/);
  await choose("cloud");
  await setPower(15);
  await fire.tap();
  await page.clock.runFor(800);
  await expect(page.locator("#shot-status")).toContainText("nổ ngoài tầm");
  await fire.tap();
  await page.clock.runFor(800);
  await expect(toggle).toHaveAttribute("title", /Bình Xung Mây còn 0 phát/);
  await toggle.tap();
  await expect(option("cloud")).toBeDisabled();
  await expect(option("dart")).toBeEnabled();
  await menu.getByRole("button", { name: "Đóng" }).tap();
  await expect(fire).toBeEnabled();
  await page.getByRole("button", { name: "Thử lại cùng điều kiện" }).tap();
  await expect(toggle).toHaveAttribute("title", /Bình Xung Mây còn 2 phát/);
  await expect(toggle).toBeEnabled();
  await page.locator("#reduce-motion").check();
  await choose("cloud");
  await setPower(68);
  const reduced = await fire.evaluate(node => {
    node.click();
    return {
      ring: !!document.querySelector(".cloud-blast[data-still]"),
      projectile: !!document.querySelector("[data-projectile-raster]"),
    };
  });
  assert.deepEqual(reduced, { ring: true, projectile: false });
  await page.clock.runFor(170);
  await expect(page.locator(".cloud-blast")).toHaveCount(0);
});

test("Ống Mũi Diều caps the aim, flies faster and keeps ammunition separate", async t => {
  const page = await newPage(t, { offline: true, viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  await page.getByRole("button", { name: "1v1 chuyền máy", exact: true }).tap();
  const toggle = page.locator("#weapon-toggle");
  const menu = page.getByRole("dialog", { name: "Chọn vũ khí" });
  const dart = menu.locator('button[data-weapon="dart"]');
  const angle = page.locator("#angle");
  const power = page.locator("#power");
  const status = page.locator("#shot-status");
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  await angle.fill("82");
  await toggle.tap();
  await expect(dart).toBeInViewport({ ratio: 1 });
  await expect(dart).toContainText("Còn 2/2 phát");
  if (evidence) await page.screenshot({ path: join(evidence, "kite-dart-picker-320.png"), animations: "disabled" });
  await dart.tap();
  await expect(toggle).toBeFocused();
  await expect(angle).toHaveAttribute("max", "60");
  await expect(angle).toHaveValue("60");
  await expect(status).toContainText("Góc đã hạ xuống 60°.");
  await page.getByRole("button", { name: "Tăng góc" }).tap();
  await expect(angle).toHaveValue("60");
  await angle.fill("45");
  await power.fill("56");
  await fire.tap();
  await page.clock.runFor(220);
  await expect(page.locator('[data-projectile-raster][data-weapon="dart"]')).toBeAttached();
  await page.clock.runFor(360);
  await expect(page.locator("[data-hp]")).toHaveText(["100/100", "61/100"]);
  await expect(status).toContainText("Ống Mũi Diều trúng Đội Mây. −39 HP.");
  await expect(page.locator("[data-event=dart-hit]")).toBeAttached();
  if (evidence) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(evidence, "kite-dart-impact-320.png") });
  }
  await expect(angle).toHaveAttribute("max", "85");
  await power.fill("15");
  await fire.tap();
  await page.clock.runFor(800);
  await toggle.tap();
  await expect(dart).toContainText("Còn 1/2 phát");
  await expect(menu.locator('button[data-weapon="cloud"]')).toContainText("Còn 2/2 phát");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("Bến Mây Vỡ opens routes as the two cover panels break in the offline build", async t => {
  const page = await newPage(t, { offline: true, viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  const room = page.getByRole("dialog", { name: "Phòng chờ 1v1" });
  const weaponMenu = page.getByRole("dialog", { name: "Chọn vũ khí" });
  const arena = page.locator("#arena");
  const panels = arena.locator("[data-cover-panel]");
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  await page.getByRole("button", { name: "Phòng chờ", exact: true }).tap();
  await room.getByLabel("Bản đồ").selectOption("pier");
  await room.getByRole("button", { name: "Người chơi 1 sẵn sàng" }).tap();
  await room.getByRole("button", { name: "Người chơi 2 sẵn sàng" }).tap();
  await room.getByRole("button", { name: "Vào trận" }).tap();
  await page.clock.runFor(3100);
  await expect(room).toBeHidden();
  await expect(arena).toHaveAccessibleName(/Bến Mây Vỡ/);
  await expect(arena.locator('[data-map-raster="cloud-pier"]')).toBeVisible();
  await expect(panels).toHaveCount(2);
  await expect(page.locator("#cover-state")).toHaveText("Mái chắn: 2/2");
  await expect(fire).toBeInViewport({ ratio: 1 });
  if (evidence) await page.screenshot({ path: join(evidence, "cloud-pier-intact-320.png"), animations: "disabled" });

  const cloudShot = async power => {
    await page.locator("#weapon-toggle").tap();
    await weaponMenu.locator('button[data-weapon="cloud"]').tap();
    await page.locator("#angle").fill("27");
    await page.locator("#power").fill(String(power));
    await fire.tap();
    await page.clock.runFor(800);
  };
  await cloudShot(93);
  await expect(arena.locator('[data-cover-panel="left"]')).toHaveCount(0);
  await expect(panels).toHaveCount(1);
  await expect(arena.locator("[data-event=cover-break]")).toBeAttached();
  await expect(page.locator("#shot-status")).toContainText("Bình Xung Mây phá mái chắn trái");
  if (evidence) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(evidence, "cloud-pier-break-320.png") });
  }
  await cloudShot(93);
  await expect(panels).toHaveCount(0);
  await expect(page.locator("#cover-state")).toHaveText("Mái chắn: 0/2");
  await cloudShot(88);
  await expect(page.locator("[data-hp]")).toHaveText(["100/100", "76/100"]);
  await page.getByRole("button", { name: "Thử lại cùng điều kiện" }).tap();
  await expect(panels).toHaveCount(2);
});

test("Bulông Tách Mái drops a deck and the next shot launches from the lower floor", async t => {
  const page = await newPage(t, { offline: true, viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  const room = page.getByRole("dialog", { name: "Phòng chờ 1v1" });
  await page.getByRole("button", { name: "Phòng chờ", exact: true }).tap();
  await room.getByLabel("Bản đồ").selectOption("pier");
  await room.getByLabel("Vũ khí phụ Đội Lá").selectOption("bolt");
  await room.getByRole("button", { name: "Người chơi 1 sẵn sàng" }).tap();
  await room.getByRole("button", { name: "Người chơi 2 sẵn sàng" }).tap();
  await room.getByRole("button", { name: "Vào trận" }).tap();
  await page.clock.runFor(3100);
  await expect(room).toBeHidden();
  const arena = page.locator("#arena");
  const decks = arena.locator("[data-deck-panel]");
  const cloudPlayer = arena.locator('[data-player="1"]');
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  const power = page.locator("#power");
  await expect(decks).toHaveCount(2);
  await expect(cloudPlayer).toHaveAttribute("data-feet-y", "392");
  await page.locator("#weapon-toggle").tap();
  const bolt = page.getByRole("dialog", { name: "Chọn vũ khí" }).locator('button[data-weapon="bolt"]');
  await expect(bolt).toBeInViewport({ ratio: 1 });
  await expect(bolt).toContainText("Còn 2/2 phát");
  await bolt.tap();
  await power.fill("74");
  await fire.tap();
  await expect(arena.locator('[data-projectile-raster][data-weapon="bolt"]')).toBeAttached();
  await page.clock.runFor(800);
  await expect(decks).toHaveCount(1);
  await expect(arena.locator("[data-cover-panel]")).toHaveCount(2);
  await expect(cloudPlayer).toHaveAttribute("data-feet-y", "448");
  await expect(arena.locator(".arena-actor[data-fall]")).toHaveCSS("animation-name", "deck-fall");
  await expect(page.locator("#shot-status")).toContainText("Đội Mây rơi xuống tầng dưới.");
  await expect(page.locator("[data-hp]")).toHaveText(["100/100", "100/100"]);
  if (evidence) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(evidence, "roof-bolt-drop-320.png"), animations: "disabled" });
  }
  await power.fill("76");
  await fire.tap();
  await page.clock.runFor(180);
  await expect(arena.locator('[data-aim-path="flight"]')).toHaveAttribute("points", /^794,419 /);
  await page.clock.runFor(650);
  await expect(page.locator("[data-hp]")).toHaveText(["66/100", "100/100"]);
  await page.getByRole("button", { name: "Thử lại cùng điều kiện" }).tap();
  await expect(decks).toHaveCount(2);
  await expect(cloudPlayer).toHaveAttribute("data-feet-y", "392");
});

test("room requires both players, cancels stale countdowns and carries the selected teams into the match", async t => {
  const page = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.goto(preview);
  const entry = page.getByRole("button", { name: "Phòng chờ", exact: true });
  const room = page.getByRole("dialog", { name: "Phòng chờ 1v1" });
  const ready = player => room.getByRole("button", { name: `Người chơi ${player} sẵn sàng` });
  const start = room.getByRole("button", { name: "Vào trận" });
  const leafWeapon = room.getByLabel("Vũ khí phụ Đội Lá");
  const cloudWeapon = room.getByLabel("Vũ khí phụ Đội Mây");
  const status = room.getByRole("status");
  const turn = page.locator("#turn-label");

  await entry.focus();
  await page.keyboard.press("Enter");
  await expect(room).toHaveCSS("animation-name", "room-in");
  await expect(room.getByRole("button", { name: "Đóng" })).toBeFocused();
  await expect(start).toBeInViewport({ ratio: 1 });
  await expect(start).toBeDisabled();
  await expect(leafWeapon).toBeInViewport({ ratio: 1 });
  await expect(cloudWeapon).toBeInViewport({ ratio: 1 });
  await ready(1).tap();
  await expect(start).toBeDisabled();
  await ready(2).tap();
  await start.tap();
  await expect(status).toHaveText("Vào trận sau 3 giây.");
  await expect(status).toHaveCSS("animation-name", "countdown-pulse");
  await page.clock.runFor(1000);
  await expect(status).toHaveText("Vào trận sau 2 giây.");
  await cloudWeapon.selectOption("dart");
  await expect(status).toHaveText("1/2 người đã sẵn sàng.");
  await expect(ready(1)).toHaveAttribute("aria-pressed", "true");
  await expect(ready(2)).toHaveAttribute("aria-pressed", "false");
  await expect(start).toBeDisabled();
  await page.clock.runFor(3200);
  await expect(room).toBeVisible();
  await ready(2).tap();
  await start.tap();
  await room.getByRole("button", { name: "Đổi đội" }).tap();
  await expect(room.getByRole("region", { name: "Đội Lá" })).toContainText("Người chơi 2");
  await expect(leafWeapon).toHaveValue("dart");
  await expect(cloudWeapon).toHaveValue("cloud");
  await expect(status).toHaveText("0/2 người đã sẵn sàng.");
  await expect(start).toBeDisabled();
  await page.clock.runFor(3200);
  await expect(room).toBeVisible();

  await ready(1).tap();
  await ready(2).tap();
  await start.tap();
  await page.keyboard.press("Escape");
  await expect(room).toBeHidden();
  await expect(entry).toBeFocused();
  await page.clock.runFor(3200);
  await expect(turn).toHaveText(/LẦN BẮN 1/);

  await entry.tap();
  await ready(2).tap();
  await ready(1).tap();
  if (evidence) await page.screenshot({ path: join(evidence, "room-320x568.png") });
  await start.tap();
  await page.clock.runFor(3200);
  await expect(room).toBeHidden();
  await expect(page.locator("#arena")).toBeFocused();
  await expect(turn).toHaveText("LƯỢT 1 · ĐỘI LÁ");
  await expect(page.locator("#teams")).toContainText("Đội Lá · P2");
  const weapon = page.locator("#weapon-toggle");
  const options = page.locator("#weapon-options button[data-weapon]");
  await weapon.tap();
  await expect(options).toHaveCount(2);
  await expect(options.last()).toHaveAttribute("data-weapon", "dart");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Bắn", exact: true }).tap();
  await page.clock.runFor(1000);
  await expect(turn).toHaveText("LƯỢT 2 · ĐỘI MÂY");
  await weapon.tap();
  await expect(options).toHaveCount(2);
  await expect(options.last()).toHaveAttribute("data-weapon", "cloud");
  await page.keyboard.press("Escape");
  await expect(page.locator("#shot-status")).toContainText("Chuyền máy cho Đội Mây (P1).");

  await page.getByRole("button", { name: "Về phòng chờ" }).tap();
  await expect(status).toHaveText("0/2 người đã sẵn sàng.");
  await room.getByRole("button", { name: "Đóng" }).tap();
  await expect(turn).toHaveText("LƯỢT 2 · ĐỘI MÂY");
  await page.getByRole("button", { name: "1v1 chuyền máy" }).tap();
  await expect(turn).toHaveText("LƯỢT 2 · ĐỘI MÂY");
});

for (const font of [null, "DejaVu Sans"]) {
// Ubuntu CI and user machines can use a wider system font than the local browser.
test(`bot takes its own turn and waits while its room is open (${font ?? "system font"})`, async t => {
  const page = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.goto(preview);
  if (font) await page.addStyleTag({ content: `:root { font-family: "${font}" }` });
  const room = page.getByRole("dialog", { name: "Phòng chờ 1v1" });
  await page.getByRole("button", { name: "Phòng chờ", exact: true }).tap();
  await expect(room).toBeInViewport({ ratio: 1 });
  await room.getByLabel("Độ khó bot").selectOption("normal");
  await room.getByLabel("Vũ khí phụ Đội Lá").selectOption("dart");
  await expect(room.locator("#bot-weapon")).toHaveText("Bot Mây dùng Bình Xung Mây.");
  const start = room.getByRole("button", { name: "Đấu với bot" });
  await expect(start).toBeInViewport({ ratio: 1 });
  if (evidence) await page.screenshot({ path: join(evidence, `bot-room-320x568-${font ?? "system"}.png`) });
  await start.tap();
  const turn = page.locator("#turn-label");
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  const arena = page.locator("#arena");
  await expect(room).toBeHidden();
  await expect(arena).toBeFocused();
  await expect(page.locator("#edition")).toHaveText("BOT · TIÊU CHUẨN");
  await expect(page.locator("#weapon-toggle")).toHaveAttribute("title", "Ống Mũi Diều còn 2 phát");
  await expect(fire).toBeInViewport({ ratio: 1 });
  await fire.tap();
  await page.clock.runFor(800);
  await expect(turn).toHaveText("LƯỢT 2 · BOT MÂY");
  await expect(fire).toBeDisabled();
  await expect(arena.locator('[data-player="1"]')).toHaveAttribute("data-pose", "anticipation");
  if (evidence) await page.screenshot({ path: join(evidence, "bot-turn-320x568.png") });
  await arena.focus();
  await page.keyboard.press("f");
  await expect(turn).toHaveText("LƯỢT 2 · BOT MÂY");

  await page.getByRole("button", { name: "Về phòng chờ" }).tap();
  await page.clock.runFor(2500);
  await room.getByRole("button", { name: "Đóng" }).tap();
  await expect(turn).toHaveText("LƯỢT 2 · BOT MÂY");
  await page.clock.runFor(850);
  await expect(arena.locator("[data-projectile-raster]")).toBeAttached();
  await page.clock.runFor(850);
  await expect(turn).toHaveText("LƯỢT 3 · ĐỘI LÁ");
  await expect(fire).toBeEnabled();

  await fire.tap();
  await page.clock.runFor(800);
  await expect(turn).toHaveText("LƯỢT 4 · BOT MÂY");
  await page.getByRole("button", { name: "Đấu lại", exact: true }).tap();
  await page.clock.runFor(2200);
  await expect(turn).toHaveText("LƯỢT 1 · ĐỘI LÁ");
  await expect(page.locator("[data-hp]")).toHaveText(["100/100", "100/100"]);
  await expect(page.locator("#weapon-toggle")).toHaveAttribute("title", "Ống Mũi Diều còn 2 phát");
});
}

test("standalone HTML plays a whole bot duel with the network off", async t => {
  const page = await newPage(t, { offline: true });
  const network = [];
  page.on("request", request => {
    if (/^https?:/.test(request.url())) network.push(request.url());
  });
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  await page.getByRole("button", { name: "Phòng chờ", exact: true }).click();
  const room = page.getByRole("dialog", { name: "Phòng chờ 1v1" });
  await expect(room.getByLabel("Độ khó bot")).toHaveValue("easy");
  await room.getByRole("button", { name: "Đấu với bot" }).click();
  const turn = page.locator("#turn-label");
  const fire = page.getByRole("button", { name: "Bắn", exact: true });
  for (const [index, power] of [65, 59, 74].entries()) {
    await page.locator("#power").fill(String(power));
    await fire.click();
    await page.clock.runFor(3100);
    if (index < 2) await expect(turn).toHaveText(`LƯỢT ${index * 2 + 3} · ĐỘI LÁ`);
  }
  await expect(turn).toHaveText("ĐỘI LÁ THẮNG");
  await expect(fire).toBeDisabled();
  await expect(page.locator("[data-hp]")).toHaveText(["100/100", "0/100"]);
  await expect(page.locator(".arena-result")).toHaveText("Bạn thắng trận");
  await expect(page.locator(".arena-result strong")).toHaveCSS("animation-name", "result-in");
  if (evidence) await page.locator("#arena").screenshot({ path: join(evidence, "vfx-result.png") });
  assert.deepEqual(network, []);
});

test("standalone HTML keeps calm wind after two turns and a restart", async t => {
  const page = await newPage(t, { offline: true, viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await page.clock.install();
  await page.setContent(await standaloneHtml(t));
  await expect(page.locator("#wind-forecast")).toBeHidden();
  await page.getByRole("button", { name: "Phòng chờ", exact: true }).click();
  const room = page.getByRole("dialog", { name: "Phòng chờ 1v1" });
  const start = room.getByRole("button", { name: "Vào trận" });
  for (const number of [1, 2]) await room.getByRole("button", { name: `Người chơi ${number} sẵn sàng` }).click();
  await start.click();
  await room.getByLabel("Gió ngang").selectOption("calm");
  await expect(start).toBeDisabled();
  for (const number of [1, 2]) await room.getByRole("button", { name: `Người chơi ${number} sẵn sàng` }).click();
  await start.click();
  await page.clock.runFor(3100);
  await expect(room).toBeHidden();
  for (const expected of [["100/100", "66/100"], ["66/100", "66/100"]]) {
    await page.getByRole("button", { name: "Bắn", exact: true }).click();
    await page.clock.runFor(830);
    await expect(page.locator("[data-hp]")).toHaveText(expected);
  }
  await expect(page.locator("#wind-label")).toHaveText("Gió: lặng");
  await expect(page.locator("#wind-forecast")).toHaveText("Gió vòng sau: lặng");
  await page.locator("#restart").click();
  await expect(page.locator("#wind-forecast")).toHaveText("Gió vòng sau: lặng");
});

test("standalone HTML plays a full 1v1 and restarts with the network off", async t => {
  const page = await newPage(t, { offline: true, reducedMotion: "reduce" });
  const network = [];
  page.on("request", request => {
    if (/^https?:/.test(request.url())) network.push(request.url());
  });
  await page.setContent(await standaloneHtml(t));
  await page.getByRole("combobox", { name: "Bài tập tự chọn" }).selectOption("wind");
  const fire = page.locator("#fire");
  await fire.click();
  await expect(page.locator('[data-aim-path="no-wind"]')).toBeAttached();
  await expect(page.locator("#forecast-reader")).toContainText("Gió ngang lặng, giữ cột khí: Trúng bia.");
  await page.getByRole("button", { name: "Phòng chờ", exact: true }).click();
  const room = page.getByRole("dialog", { name: "Phòng chờ 1v1" });
  await room.getByRole("button", { name: "Người chơi 1 sẵn sàng" }).click();
  await room.getByRole("button", { name: "Người chơi 2 sẵn sàng" }).click();
  await room.getByRole("button", { name: "Vào trận" }).click();
  await expect(room).toBeHidden();
  const turn = page.locator("#turn-label");
  await expect(turn).toHaveText(/LƯỢT 1 · ĐỘI LÁ/);
  for (const [index, power] of [65, 65, 59, 74, 74].entries()) {
    await page.locator("#power").fill(String(power));
    await fire.click();
    if (index === 0) await expect(page.locator("[data-projectile-raster]")).toBeVisible();
    if (index < 4) {
      const side = index % 2 === 0 ? "MÂY" : "LÁ";
      await expect(turn).toHaveText(`LƯỢT ${index + 2} · ĐỘI ${side}`);
    }
  }
  await expect(turn).toHaveText("ĐỘI LÁ THẮNG");
  await expect(fire).toBeDisabled();
  await page.getByRole("button", { name: "Về phòng chờ" }).click();
  await expect(room.getByRole("status")).toHaveText("0/2 người đã sẵn sàng.");
  await room.getByRole("button", { name: "Đóng" }).click();
  await expect(turn).toHaveText("ĐỘI LÁ THẮNG");
  await page.locator("#restart").click();
  await expect(turn).toHaveText(/LƯỢT 1 · ĐỘI LÁ/);
  await expect(page.locator("[data-hp]")).toHaveText(["100/100", "100/100"]);
  assert.deepEqual(network, []);
});
