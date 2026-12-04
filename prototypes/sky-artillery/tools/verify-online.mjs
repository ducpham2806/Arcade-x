import assert from "node:assert/strict";
import { once } from "node:events";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { after, before, test } from "node:test";
import { chromium, expect, webkit } from "@playwright/test";
import { createOnlineServer } from "../online-server.mjs";

let server, browser, url;
before(async () => {
  server = createOnlineServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  url = `http://127.0.0.1:${server.address().port}/`;
  const engine = process.env.SKY_BROWSER === "webkit" ? webkit : chromium;
  browser = await engine.launch({
    executablePath: engine === webkit ? process.env.PLAYWRIGHT_WEBKIT_EXECUTABLE : process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  });
});
after(async () => {
  await browser?.close();
  server?.closeAllConnections();
  server?.close();
});

async function newPage(t, options) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  return page;
}

const room = page => page.getByRole("dialog", { name: /^Đấu online(?: 1v1)?$/ });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const turn = page => page.locator("#turn-label");
const hp = page => page.locator("[data-hp]");
const quickSize = page => page.locator("#online-quick-size summary");

async function selectQuickSizes(page, ...sizes) {
  await quickSize(page).click();
  for (const size of [1, 2, 3, 4]) {
    await page.getByRole("checkbox", { name: `${size}v${size}`, exact: true }).setChecked(sizes.includes(size));
  }
  await quickSize(page).click();
}

async function open(page) {
  await page.goto(url);
  await button(page, "Online").click();
  await expect(room(page)).toBeVisible();
}

async function start(host, guest) {
  await button(host, "Sẵn sàng").click();
  await expect(button(host, "Vào trận")).toBeDisabled();
  await button(guest, "Sẵn sàng").click();
  await button(host, "Vào trận").click();
  await expect(room(host)).toBeHidden({ timeout: 6000 });
  await expect(room(guest)).toBeHidden({ timeout: 6000 });
}

async function shoot(page, power) {
  await expect(button(page, "Bắn")).toBeEnabled();
  await page.locator("#power").fill(String(power));
  await button(page, "Bắn").click();
}

test("lost create response restores the same room instead of leaving an unknown seat", async t => {
  const page = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  let original;
  await page.route("**/api/sky", async route => {
    if (route.request().postDataJSON().action !== "create" || original) return route.continue();
    const response = await route.fetch();
    original = await response.json();
    await route.abort("internetdisconnected");
  });
  await open(page);
  await button(page, "Tạo phòng").click();
  await expect(page.locator("#online-dialog")).toHaveAttribute("data-phase", "lobby", { timeout: 10000 });
  await expect(page.getByLabel("Link mời")).toHaveValue(new RegExp(original.state.code));
  assert.equal(await page.evaluate(() => sessionStorage.getItem("arcadex.sky-artillery.online-token")), original.token);
  await button(page, "Rời phòng").click();
});

for (const action of ["create", "join", "queue"]) for (const reached of [false, true]) {
  test(`${action} entry survives a ${reached ? "lost response" : "dropped request"} and reload without a duplicate seat`, async t => {
    const page = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
    const api = (body, token) => page.request.post(`${url}api/sky`, { data: body, headers: token ? { Authorization: `Bearer ${token}` } : {} });
    const host = action === "join" ? await (await api({ action: "create" })).json() : null;
    let recover = false, attempts = 0, original, admissionToken;
    await page.route("**/api/sky", async route => {
      if (route.request().postDataJSON().action !== action) return route.continue();
      attempts++;
      admissionToken ??= route.request().headers().authorization?.slice(7);
      if (recover) return route.continue();
      if (reached && !original) original = await (await route.fetch()).json();
      await route.abort("internetdisconnected");
    });
    await open(page);
    if (host) await page.getByLabel("Mã phòng", { exact: true }).fill(host.state.code);
    await button(page, { create: "Tạo phòng", join: "Vào phòng", queue: "Ghép nhanh" }[action]).click();
    await expect.poll(() => attempts).toBeGreaterThan(0);
    await expect(page.locator("#online-state")).toContainText("Đang xác nhận vào trận");
    await expect(button(page, "Hủy yêu cầu")).toBeEnabled();
    if (process.env.SKY_EVIDENCE_DIR && action === "queue" && reached) {
      await page.screenshot({ path: join(process.env.SKY_EVIDENCE_DIR, "entry-recovery-320.png") });
    }
    await page.reload();
    recover = true;
    await expect(page.locator("#online-dialog")).toHaveAttribute("data-phase", action === "queue" ? "queue" : "lobby");
    const saved = await page.evaluate(() => sessionStorage.getItem("arcadex.sky-artillery.online-token"));
    assert.equal(saved, admissionToken);
    assert.match(saved, /^[a-f0-9]{48}$/);
    if (original) assert.equal(saved, original.token);
    const { state } = await (await api({ action: "state" }, saved)).json();
    if (action === "queue") assert.equal(state.search[0].connected, 1);
    else {
      assert.equal(state.seats.filter(Boolean).length, host ? 2 : 1);
      if (original) assert.equal(state.code, original.state.code);
    }
    assert.equal(await page.evaluate(() => sessionStorage.getItem("arcadex.sky-artillery.online-entry")), null);
    await button(page, action === "queue" ? "Hủy tìm trận" : "Rời phòng").click();
    if (host) await api({ action: "leave" }, host.token);
  });
}

for (const reached of [false, true]) test(`cancel uncertain queue entry survives reload (${reached ? "accepted" : "not received"})`, async t => {
  const page = await newPage(t);
  let recover = false, attempts = 0, token;
  await page.route("**/api/sky", async route => {
    const action = route.request().postDataJSON().action;
    if (!["queue", "cancel"].includes(action) || recover) return route.continue();
    token ??= route.request().headers().authorization?.slice(7);
    if (action === "queue" && ++attempts === 1 && reached) await route.fetch();
    await route.abort("internetdisconnected");
  });
  await open(page);
  await button(page, "Ghép nhanh").click();
  await expect.poll(() => attempts).toBeGreaterThan(0);
  await button(page, "Hủy yêu cầu").click();
  await page.reload();
  recover = true;
  await expect(page.locator("#online-state")).toContainText("Chọn cỡ trận");
  await expect(page.locator("#online-feedback")).toContainText("Đã hủy tìm trận");
  const result = await page.request.post(`${url}api/sky`, { data: { action: "state" }, headers: { Authorization: `Bearer ${token}` } });
  assert.equal(result.status(), 401);
  await expect(button(page, "Ghép nhanh")).toBeEnabled();
});

test("lost prepare response leaves only an idle session, then creates one playable room", async t => {
  const page = await newPage(t);
  let idle, admissions = 0;
  await page.route("**/api/sky", async route => {
    const action = route.request().postDataJSON().action;
    if (action === "create") admissions++;
    if (action !== "prepare" || idle) return route.continue();
    idle = await (await route.fetch()).json();
    await route.abort("internetdisconnected");
  });
  await open(page);
  await button(page, "Tạo phòng").click();
  await expect(page.locator("#online-dialog")).toHaveAttribute("data-phase", "lobby");
  assert.equal(admissions, 1);
  const result = await page.request.post(`${url}api/sky`, { data: { action: "state" }, headers: { Authorization: `Bearer ${idle.token}` } });
  assert.equal((await result.json()).state, null);
  await page.request.post(`${url}api/sky`, { data: { action: "cancel" }, headers: { Authorization: `Bearer ${idle.token}` } });
  await button(page, "Rời phòng").click();
});

test("a rejected admission clears recovery and allows a fresh create", async t => {
  const page = await newPage(t);
  await open(page);
  await page.getByLabel("Mã phòng", { exact: true }).fill("BADBAD");
  await button(page, "Vào phòng").click();
  await expect(page.locator("#online-feedback")).toContainText("Mã phòng không tồn tại");
  await expect(button(page, "Tạo phòng")).toBeEnabled();
  assert.equal(await page.evaluate(() => sessionStorage.getItem("arcadex.sky-artillery.online-entry")), null);
  await button(page, "Tạo phòng").click();
  await expect(page.locator("#online-dialog")).toHaveAttribute("data-phase", "lobby");
  await button(page, "Rời phòng").click();
});

test("cancel during session preparation never sends an admission command", async t => {
  const page = await newPage(t);
  let release, prepared, admissions = 0;
  const gate = new Promise(resolve => { release = resolve; });
  t.after(() => release());
  await page.route("**/api/sky", async route => {
    const action = route.request().postDataJSON().action;
    if (["create", "join", "queue"].includes(action)) admissions++;
    if (action !== "prepare") return route.continue();
    const response = await route.fetch();
    prepared = await response.json();
    await gate;
    await route.fulfill({ response });
  });
  await open(page);
  await button(page, "Ghép nhanh").click();
  await expect.poll(() => Boolean(prepared)).toBe(true);
  await button(page, "Hủy yêu cầu").click();
  release();
  await expect(page.locator("#online-feedback")).toContainText("Đã hủy tìm trận");
  assert.equal(admissions, 0);
  const result = await page.request.post(`${url}api/sky`, { data: { action: "state" }, headers: { Authorization: `Bearer ${prepared.token}` } });
  assert.equal(result.status(), 401);
});

for(const reachedServer of [true,false]) test(`online movement survives a ${reachedServer?"lost response":"dropped request"} and reload`, async t => {
  const host=await newPage(t,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const guest=await newPage(t);
  await open(host);
  await button(host,"Tạo phòng").click();
  await expect(host.getByLabel("Link mời")).toHaveValue(/room=/);
  await guest.goto(await host.getByLabel("Link mời").inputValue());
  await button(guest,"Vào phòng").click();
  await start(host,guest);
  const actor=page=>page.locator('[data-player="0"]');
  await expect(button(guest,"Di chuyển sang trái")).toBeDisabled();
  let moves=0;
  await host.route("**/api/sky",async route=>{
    if(route.request().postDataJSON().action!=="move")return route.continue();
    moves++;
    if(moves!==1)return route.continue();
    if(!reachedServer)return route.abort("internetdisconnected");
    await route.fetch();
    return route.fulfill({status:502,json:{error:"Phản hồi bị mất"}});
  });
  await button(host,"Di chuyển sang phải").click();
  if(!reachedServer){
    await expect(button(host,"Di chuyển sang phải")).toBeEnabled();
    await expect(actor(host)).toHaveAttribute("data-world-x","144");
    await button(host,"Di chuyển sang phải").click();
  }
  for(const page of [host,guest])await expect(actor(page)).toHaveAttribute("data-world-x","156");
  await expect(host.locator("#move-status")).toContainText("Còn 1 bước");
  await host.reload();
  await expect(actor(host)).toHaveAttribute("data-world-x","156");
  await expect(host.locator("#move-status")).toContainText("Còn 1 bước");
  await button(host,"Di chuyển sang phải").click();
  for(const page of [host,guest])await expect(actor(page)).toHaveAttribute("data-world-x","168");
  await expect(button(host,"Di chuyển sang trái")).toBeDisabled();
  assert.equal(moves,reachedServer?2:3);
  await shoot(host,65);
  for(const page of [host,guest])await expect(turn(page)).toHaveText("LƯỢT 2 · ĐỘI MÂY");
  await button(guest,"Di chuyển sang trái").click();
  for(const page of [host,guest])await expect(page.locator('[data-player="1"]')).toHaveAttribute("data-world-x","804");
  // Stop room polling through the normal exit before destroying WebKit's contexts.
  for(const page of [host,guest]){
    await button(page,"Phòng online").click();
    await button(page,"Rời phòng").click();
    await expect(button(page,"Tạo phòng")).toBeVisible();
  }
});

test("online play replaces a guided lesson without changing its saved progress", async t => {
  const host = await newPage(t);
  const guest = await newPage(t);
  await host.goto(url);
  await host.locator("#course-start").click();
  await host.locator("#power").fill("65");
  await button(host, "Bắn").click();
  await expect(host.locator("#drill-result")).toContainText("Đã trúng bia");
  await host.locator("#drill-next").click();
  await button(host, "Online").click();
  await button(host, "Tạo phòng").click();
  await expect(host.getByLabel("Link mời")).toHaveValue(/room=/);
  await guest.goto(await host.getByLabel("Link mời").inputValue());
  await button(guest, "Vào phòng").click();
  await start(host, guest);
  await expect(host.locator("#drill-panel")).toBeHidden();
  await expect(host.locator("#lesson-panel")).toBeHidden();
  await shoot(host, 65);
  await expect(hp(guest)).toHaveText(["100/100", "66/100"]);
  await button(host, "Phòng online").click();
  await button(host, "Rời phòng").click();
  await button(host, "Đóng").click();
  await expect(host.locator("#course-start")).toHaveText("Học tiếp · Bước 2/3");
  await host.locator("#course-start").click();
  await expect(host.locator("#drill-title")).toHaveText("Đọc gió ngang");
});

for (const reachedServer of [true, false]) {
  test(`shot recovery ${reachedServer ? "acknowledges a lost response" : "resends a dropped request once"}`, async t => {
    const host = await newPage(t, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const guest = await newPage(t);
    await open(host);
    await button(host, "Tạo phòng").click();
    await expect(host.getByLabel("Link mời")).toHaveValue(/room=/);
    await guest.goto(await host.getByLabel("Link mời").inputValue());
    await button(guest, "Vào phòng").click();
    await start(host, guest);

    const attempts = [];
    await host.route("**/api/sky", async route => {
      const body = route.request().postDataJSON();
      if (body.action === "state" && attempts.length) await delay(650);
      if (body.action !== "shot") return route.continue();
      attempts.push(body);
      if (attempts.length > 1) return route.continue();
      if (!reachedServer) return route.abort("internetdisconnected");
      await route.fetch();
      return route.fulfill({ status: 502, json: { error: "Phản hồi bị mất" } });
    });
    await shoot(host, 65);
    await expect(host.locator("#online-clock")).toHaveText("Nối lại…");
    await expect(button(host, "Bắn")).toBeDisabled();
    const evidence = process.env.SKY_EVIDENCE_DIR;
    if (evidence && reachedServer) await host.screenshot({ path: join(evidence, "network-reconnecting-390.png"), animations: "disabled" });
    await expect(host.locator("#online-turn")).toHaveText("Máy chủ đã nhận phát bắn.");
    for (const page of [host, guest]) {
      await expect(turn(page)).toHaveText("LƯỢT 2 · ĐỘI MÂY");
      await expect(hp(page)).toHaveText(["100/100", "66/100"]);
    }
    await expect(host.locator("#online-clock")).toHaveText(/^\d+s$/);
    await expect(button(guest, "Bắn")).toBeEnabled();
    assert.equal(attempts.length, reachedServer ? 1 : 2);
    if (!reachedServer) assert.deepEqual(attempts[1], attempts[0]);
  });
}

test("shot recovery discards a dropped request after the turn has expired", async t => {
  const host = await newPage(t);
  const guest = await newPage(t);
  await open(host);
  await button(host, "Tạo phòng").click();
  await expect(host.getByLabel("Link mời")).toHaveValue(/room=/);
  await guest.goto(await host.getByLabel("Link mời").inputValue());
  await button(guest, "Vào phòng").click();
  await start(host, guest);

  let attempts = 0;
  let connected = false;
  await host.route("**/api/sky", route => {
    if (route.request().postDataJSON().action === "shot") attempts++;
    return connected || !attempts ? route.continue() : route.abort("internetdisconnected");
  });
  await shoot(host, 65);
  await expect(host.locator("#online-clock")).toHaveText("Nối lại…");
  await expect(turn(guest)).toHaveText("LƯỢT 2 · ĐỘI MÂY", { timeout: 20_000 });
  connected = true;
  await expect(host.locator("#online-turn")).toHaveText("Lượt đã qua trong lúc mất kết nối.");
  await expect(turn(host)).toHaveText("LƯỢT 2 · ĐỘI MÂY");
  await expect(hp(host)).toHaveText(["100/100", "100/100"]);
  await expect(button(host, "Bắn")).toBeDisabled();
  assert.equal(attempts, 1);
});

test("private invite, two browser sessions, reconnect, result and rematch", async t => {
  const host = await newPage(t, { viewport: { width: 1366, height: 768 } });
  const guest = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  await open(host);
  await button(host, "Tạo phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Đang chờ người thứ hai.");
  const invite = await host.getByLabel("Link mời").inputValue();
  const code = new URL(invite).searchParams.get("room");
  assert.match(code, /^[A-F0-9]{6}$/);
  await guest.goto(invite);
  await expect(room(guest)).toBeVisible();
  await expect(guest.getByLabel("Mã phòng")).toHaveValue(code);
  await button(guest, "Vào phòng").click();
  await expect(guest.locator("#online-state")).toHaveText("Hai người xác nhận sẵn sàng để bắt đầu.");
  const evidence = process.env.SKY_EVIDENCE_DIR;
  if (evidence) await guest.screenshot({ path: join(evidence, "online-room-mobile.png") });
  await start(host, guest);
  await expect(turn(host)).toHaveText("LƯỢT 1 · ĐỘI LÁ");
  await expect(host.locator("#online-clock")).toHaveText(/^\d+s$/);
  await expect(guest.locator("#online-clock")).toBeInViewport({ ratio: 1 });
  await expect(button(guest, "Bắn")).toBeInViewport({ ratio: 1 });
  await expect(button(guest, "Bắn")).toBeDisabled();

  await shoot(host, 65);
  await expect(turn(guest)).toHaveText("LƯỢT 2 · ĐỘI MÂY");
  await expect(hp(host)).toHaveText(["100/100", "66/100"]);
  await expect(hp(guest)).toHaveText(["100/100", "66/100"]);
  await guest.context().setOffline(true);
  await expect(guest.locator("#online-turn")).toHaveText("Đang kết nối lại…");
  await expect(button(guest, "Bắn")).toBeDisabled();
  await guest.context().setOffline(false);
  await guest.reload();
  await expect(turn(guest)).toHaveText("LƯỢT 2 · ĐỘI MÂY");
  await expect(hp(guest)).toHaveText(["100/100", "66/100"]);
  if (evidence) await host.screenshot({ path: join(evidence, "online-match-desktop.png") });

  await shoot(guest, 65);
  await shoot(host, 59);
  await shoot(guest, 74);
  await shoot(host, 74);
  for (const page of [host, guest]) {
    await expect(turn(page)).toHaveText("ĐỘI LÁ THẮNG");
    await expect(hp(page)).toHaveText(["32/100", "0/100"]);
    await expect(page.locator(".arena-result")).toHaveText(page === host ? "Bạn thắng trận" : "Bạn thua trận");
    await button(page, "Phòng online").click();
  }
  for (const page of [host, guest]) {
    await expect(page.locator("#online-summary")).toBeVisible();
    await expect(page.locator('[data-summary-seat="0"] td')).toHaveText(["3", "100", "1"]);
    await expect(page.locator('[data-summary-seat="1"] td')).toHaveText(["2", "68", "0"]);
    await expect(button(page, "Đấu lại")).toBeInViewport({ ratio: 1 });
  }
  const duration = await guest.locator("#online-duration").textContent();
  if (evidence) await guest.screenshot({ path: join(evidence, "match-summary-320.png"), animations: "disabled" });
  await guest.reload();
  await expect(room(guest)).toBeVisible();
  await expect(guest.locator("#online-duration")).toHaveText(duration);
  await expect(guest.locator('[data-summary-seat="0"] td')).toHaveText(["3", "100", "1"]);
  await button(host, "Đấu lại").click();
  await expect(guest.locator("#online-state")).toHaveText("Hai người xác nhận sẵn sàng để bắt đầu.");
  await expect(guest.locator("#online-summary")).toBeHidden();
  await start(host, guest);
  await expect(turn(guest)).toHaveText("LƯỢT 1 · ĐỘI MÂY");
  await expect(hp(guest)).toHaveText(["100/100", "100/100"]);
  await expect(button(guest, "Bắn")).toBeEnabled();
});

for (const action of ["cancel", "leave"]) {
  for (const reachedServer of [false, true]) {
    test(`exit recovery ${action} ${reachedServer ? "lost response" : "dropped request"} survives reload`, async t => {
      const host = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
      const guest = await newPage(t);
      await open(host);
      await button(host, action === "cancel" ? "Ghép nhanh" : "Tạo phòng").click();
      await expect(button(host, action === "cancel" ? "Hủy tìm trận" : "Rời phòng")).toBeVisible();
      let invite;
      if (action === "leave") {
        invite = await host.getByLabel("Link mời").inputValue();
        await guest.goto(invite);
        await button(guest, "Vào phòng").click();
      }
      let restored = false;
      const attempts = [];
      await host.route("**/api/sky", async route => {
        const command = route.request().postDataJSON();
        attempts.push(command.action);
        if (restored) return route.continue();
        if (reachedServer && attempts.length === 1) {
          await route.fetch();
          return route.fulfill({ status: 502, json: { error: "Phản hồi bị mất" } });
        }
        return route.abort("internetdisconnected");
      });
      await button(host, action === "cancel" ? "Hủy tìm trận" : "Rời phòng").click();
      await expect(host.locator("#online-state")).toContainText("Đang xác nhận");
      await expect(button(host, "Tạo phòng")).toBeHidden();
      await host.reload();
      await expect(room(host)).toBeVisible();
      await expect(host.locator("#online-state")).toContainText("Đang xác nhận");
      await expect(host.locator("#online-leave")).toBeDisabled();
      const evidence = process.env.SKY_EVIDENCE_DIR;
      if (evidence && action === "cancel" && !reachedServer) {
        await host.screenshot({ path: join(evidence, "exit-recovery-320.png"), animations: "disabled" });
      }
      restored = true;
      await expect(button(host, "Tạo phòng")).toBeVisible();
      await expect(host.locator("#online-feedback")).toHaveText(action === "cancel" ? "Đã hủy tìm trận." : "Đã rời phòng.");
      assert.ok(attempts.length >= 2);
      assert.ok(attempts.every(value => value === action), JSON.stringify(attempts));
      assert.equal(await host.evaluate(() => sessionStorage.getItem("arcadex.sky-artillery.online-token")), null);
      if (action === "cancel") {
        await open(guest);
        await button(guest, "Ghép nhanh").click();
        await expect(guest.locator("#online-state")).toHaveText("Đang tìm đối thủ 1v1…");
        await button(guest, "Hủy tìm trận").click();
      } else {
        await expect(guest.locator("#online-teams")).toContainText("Bạn · Chủ phòng");
        await expect(guest.locator("#online-teams")).toContainText("Ghế trống");
        await button(guest, "Rời phòng").click();
      }
      // A new action must not inherit the previous exit request after a reload.
      await host.reload();
      await button(host, "Online").click();
      await button(host, "Tạo phòng").click();
      await expect(host.getByLabel("Link mời")).toHaveValue(/room=/);
      await button(host, "Rời phòng").click();
    });
  }
}

test("exit recovery keeps a started quick match when cancellation arrives too late", async t => {
  const host = await newPage(t);
  const guest = await newPage(t);
  await open(host);
  await button(host, "Ghép nhanh").click();
  await expect(host.locator("#online-state")).toHaveText("Đang tìm đối thủ 1v1…");
  const token = await host.evaluate(() => sessionStorage.getItem("arcadex.sky-artillery.online-token"));
  let restored = false;
  let attempts = 0;
  await host.route("**/api/sky", route => {
    if (route.request().postDataJSON().action === "cancel") {
      attempts++;
      if (!restored) return route.abort("internetdisconnected");
    }
    return route.continue();
  });
  await button(host, "Hủy tìm trận").click();
  await expect(host.locator("#online-state")).toContainText("Đang xác nhận");
  await open(guest);
  await button(guest, "Ghép nhanh").click();
  // Keep the seat connected at the server while the canceled client has stale state.
  // This deterministically models a command arriving after countdown, without racing 3 s timers.
  let snapshot;
  await expect.poll(async () => {
    const response = await guest.request.post(`${url}api/sky`, {
      headers: { Authorization: `Bearer ${token}` }, data: { action: "state" },
    });
    snapshot = (await response.json()).state;
    return snapshot.phase;
  }, { intervals: [200], timeout: 6000 }).toBe("playing");
  restored = true;
  await expect(room(host)).toBeHidden();
  await expect(host.locator("#online-turn")).toHaveText("Trận đã bắt đầu.");
  await expect(hp(host)).toHaveText(["100/100", "100/100"]);
  assert.equal(await host.evaluate(() => sessionStorage.getItem("arcadex.sky-artillery.online-token")), token);
  assert.equal(await host.evaluate(() => sessionStorage.getItem("arcadex.sky-artillery.online-exit")), null);
  assert.ok(attempts >= 2);
  await expect(button(host, "Bắn")).toBeEnabled();
  await shoot(host, 65);
  await expect(hp(guest)).toHaveText(["100/100", "66/100"]);
  // A subsequent explicit leave still releases the seat and settles the opponent's win.
  await button(host, "Phòng online").click();
  await button(host, "Rời phòng").click();
  await expect(guest.locator("#online-turn")).toContainText("Bạn thắng trận.");
});

test("quick queue can be canceled before the next two players are matched", async t => {
  const host = await newPage(t);
  const guest = await newPage(t);
  await Promise.all([open(host), open(guest)]);
  await button(host, "Ghép nhanh").click();
  await expect(host.locator("#online-state")).toHaveText("Đang tìm đối thủ 1v1…");
  assert.equal(await host.locator("#online-state").evaluate(node => getComputedStyle(node, "::before").animationName), "room-search");
  await button(host, "Hủy tìm trận").click();
  await expect(button(host, "Tạo phòng")).toBeVisible();
  await button(guest, "Ghép nhanh").click();
  await expect(guest.locator("#online-state")).toHaveText("Đang tìm đối thủ 1v1…");
  await button(host, "Ghép nhanh").click();
  await expect(room(host)).toBeHidden({ timeout: 6000 });
  await expect(room(guest)).toBeHidden({ timeout: 6000 });
  await expect(turn(host)).toHaveText("LƯỢT 1 · ĐỘI LÁ");
  await expect(button(guest, "Bắn")).toBeEnabled();
  await expect(button(host, "Bắn")).toBeDisabled();
});

test("quick 2v2 replaces a canceled player and starts only with four compatible sessions", async t => {
  const first = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  const second = await newPage(t);
  const third = await newPage(t);
  const fourth = await newPage(t);
  const waiting = [first, second, third];
  const clients = [...waiting, fourth];
  const search = page => button(page, "Ghép nhanh");
  const cancel = page => button(page, "Hủy tìm trận");
  const status = page => page.locator("#online-state");
  await Promise.all(clients.map(open));
  for (const control of [quickSize(first), search(first), first.getByLabel("Cỡ phòng riêng"), button(first, "Tạo phòng")]) {
    await expect(control).toBeInViewport({ ratio: 1 });
  }
  const evidence = process.env.SKY_EVIDENCE_DIR;
  await selectQuickSizes(first, 2);
  if (evidence) await first.screenshot({ path: join(evidence, "quick-2v2-setup-320.png"), animations: "disabled" });
  for (const [index, page] of waiting.entries()) {
    await selectQuickSizes(page, 2);
    await search(page).click();
    await expect(status(page)).toHaveText(`Đang tìm 2v2 · ${index + 1}/4 người.`);
  }
  await search(fourth).click();
  await expect(status(fourth)).toHaveText("Đang tìm đối thủ 1v1…");
  await expect(status(first)).toHaveText("Đang tìm 2v2 · 3/4 người.");
  await cancel(fourth).click();
  await expect(search(fourth)).toBeFocused();

  await first.reload();
  await expect(first.locator("#online-dialog")).toBeVisible();
  await expect(status(first)).toHaveText("Đang tìm 2v2 · 3/4 người.");
  await expect(cancel(first)).toBeInViewport({ ratio: 1 });
  if (evidence) await first.screenshot({ path: join(evidence, "quick-2v2-waiting-320.png"), animations: "disabled" });
  await selectQuickSizes(fourth, 1, 2);
  await search(fourth).click();
  await expect(status(fourth)).toContainText("Vào trận sau");
  await expect(button(fourth, "Sẵn sàng")).toBeHidden();
  await cancel(fourth).click();
  for (const page of waiting) await expect(status(page)).toHaveText("Đang tìm 2v2 · 3/4 người.");
  await expect(quickSize(fourth)).toHaveText("1v1 + 2v2");

  await search(fourth).click();
  for (const page of clients) {
    await expect(page.locator("#online-dialog")).toBeHidden({ timeout: 6000 });
    await expect(turn(page)).toHaveText("LƯỢT 1 · ĐỘI LÁ 1");
    await expect(hp(page)).toHaveText(["100/100", "100/100", "100/100", "100/100"]);
  }
  await expect(button(first, "Bắn")).toBeEnabled();
  await expect(button(second, "Bắn")).toBeDisabled();
  await first.locator("#angle").fill("35");
  await shoot(first, 66);
  for (const page of clients) {
    await expect(turn(page)).toHaveText("LƯỢT 2 · ĐỘI MÂY 1");
    await expect(hp(page)).toHaveText(["100/100", "66/100", "100/100", "100/100"]);
  }
});

test("tactical damage, remaining turns and use limits sync to both players", async t => {
  const host = await newPage(t);
  const guest = await newPage(t);
  await Promise.all([open(host), open(guest)]);
  await button(host, "Ghép nhanh").click();
  await button(guest, "Ghép nhanh").click();
  await expect(room(host)).toBeHidden({ timeout: 6000 });
  await button(host, "Hiệu ứng").click();
  await host.getByRole("button", { name: /^Tàn Hồng/ }).click();
  await expect(button(guest, "Hiệu ứng")).toBeDisabled();
  await shoot(host, 65);
  const status = page => page.locator(".team-b .team-effects");
  await expect(status(guest)).toContainText("Tàn Hồng · 2 lượt");
  await guest.reload();
  await expect(status(guest)).toContainText("Tàn Hồng · 2 lượt");
  await shoot(guest, 65);
  for (const page of [host, guest]) {
    await expect(status(page)).toContainText("Tàn Hồng · 1 lượt");
    await expect(hp(page)).toHaveText(["66/100", "60/100"]);
  }
  await button(host, "Hiệu ứng").click();
  await expect(host.getByRole("button", { name: /^Tàn Hồng/ })).toBeDisabled();
});

test("a private host selects Hẻm Cánh Diều and both browsers resolve shots on its terrain", async t => {
  const host = await newPage(t, { viewport: { width: 1366, height: 768 } });
  const guest = await newPage(t, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await open(host);
  await button(host, "Tạo phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Đang chờ người thứ hai.");
  const invite = await host.getByLabel("Link mời").inputValue();
  await guest.goto(invite);
  await button(guest, "Vào phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Hai người xác nhận sẵn sàng để bắt đầu.");
  await room(host).getByLabel("Bản đồ").selectOption("ravine");
  await expect(guest.locator("#online-intro")).toContainText("Hẻm Cánh Diều");
  await expect(room(guest).getByLabel("Bản đồ")).toBeHidden();
  await expect(guest.locator(".online-dialog .room-map-preview")).toHaveAttribute("data-map", "ravine");
  await start(host, guest);
  for (const page of [host, guest]) {
    await expect(page.locator("#arena")).toHaveAttribute("data-map", "ravine");
    await expect(page.locator("#power")).toHaveValue("73");
    await expect(page.locator("#wind-forecast")).toHaveText("Gió vòng sau: → phải 3");
  }
  await shoot(host, 73);
  await expect(hp(guest)).toHaveText(["100/100", "66/100"]);
  await guest.reload();
  await expect(guest.locator("#arena")).toHaveAttribute("data-map", "ravine");
  await shoot(guest, 73);
  for (const page of [host, guest]) {
    await expect(hp(page)).toHaveText(["66/100", "66/100"]);
    await expect(page.locator("#wind-label")).toContainText("→ phải 3");
    await expect(page.locator("#wind-forecast")).toHaveText("Gió vòng sau: ← trái 3");
  }
  const evidence = process.env.SKY_EVIDENCE_DIR;
  if (evidence) await host.screenshot({ path: join(evidence, "kite-ravine-online-desktop.png") });
});

test("the private calm wind preset cancels countdown and survives reload at the next round", async t => {
  const host = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  const guest = await newPage(t);
  await open(host);
  await button(host, "Tạo phòng").click();
  await expect(host.getByLabel("Link mời")).toHaveValue(/room=/);
  await guest.goto(await host.getByLabel("Link mời").inputValue());
  await button(guest, "Vào phòng").click();
  await button(host, "Sẵn sàng").click();
  await button(guest, "Sẵn sàng").click();
  await button(host, "Vào trận").click();
  await room(host).getByLabel("Gió ngang").selectOption("calm");
  await expect(guest.locator("#online-intro")).toContainText("Bình lặng");
  await expect(button(host, "Sẵn sàng")).toHaveAttribute("aria-pressed", "false");
  await expect(button(guest, "Sẵn sàng")).toHaveAttribute("aria-pressed", "false");
  await expect(room(guest).getByLabel("Gió ngang")).toBeHidden();
  await start(host, guest);
  await expect(host.locator("#wind-forecast")).toHaveText("Gió vòng sau: lặng");
  await expect(button(host, "Bắn")).toBeInViewport({ ratio: 1 });
  await shoot(host, 65);
  await shoot(guest, 65);
  await guest.reload();
  for (const page of [host, guest]) {
    await expect(hp(page)).toHaveText(["66/100", "66/100"]);
    await expect(page.locator("#wind-label")).toHaveText("Gió: lặng");
    await expect(page.locator("#wind-forecast")).toHaveText("Gió vòng sau: lặng");
  }
  const evidence = process.env.SKY_EVIDENCE_DIR;
  if (evidence) await host.screenshot({ path: join(evidence, "calm-wind-online-320.png"), animations: "disabled" });
});

test("Bình Xung Mây damage and remaining ammunition persist online and after reload", async t => {
  const host = await newPage(t);
  const guest = await newPage(t);
  await Promise.all([open(host), open(guest)]);
  await button(host, "Ghép nhanh").click();
  await button(guest, "Ghép nhanh").click();
  await expect(room(host)).toBeHidden({ timeout: 6000 });
  const weapon = page => page.locator("#weapon-toggle");
  await expect(weapon(guest)).toBeDisabled();
  await weapon(host).click();
  await host.getByRole("dialog", { name: "Chọn vũ khí" }).locator('button[data-weapon="cloud"]').click();
  await shoot(host, 68);
  for (const page of [host, guest]) {
    await expect(hp(page)).toHaveText(["100/100", "93/100"]);
    await expect(page.locator("#shot-status")).toContainText("Bình Xung Mây nổ sát Đội Mây");
  }
  await host.reload();
  await expect(hp(host)).toHaveText(["100/100", "93/100"]);
  await expect(weapon(host)).toHaveAttribute("title", /Bình Xung Mây còn 1 phát/);
  await expect(weapon(guest)).toHaveAttribute("title", /Bình Xung Mây còn 2 phát/);
});

test("Ống Mũi Diều resolves 39 damage and retains its separate ammunition online", async t => {
  const host = await newPage(t);
  const guest = await newPage(t);
  await Promise.all([open(host), open(guest)]);
  await room(host).getByLabel("Vũ khí phụ của bạn").selectOption("dart");
  await button(host, "Ghép nhanh").click();
  await button(guest, "Ghép nhanh").click();
  await expect(room(host)).toBeHidden({ timeout: 6000 });
  const weapon = page => page.locator("#weapon-toggle");
  await weapon(host).click();
  await expect(host.locator("#weapon-options button[data-weapon]")).toHaveCount(2);
  await host.getByRole("dialog", { name: "Chọn vũ khí" }).locator('button[data-weapon="dart"]').click();
  await expect(host.locator("#angle")).toHaveAttribute("max", "60");
  await shoot(host, 56);
  for (const page of [host, guest]) {
    await expect(hp(page)).toHaveText(["100/100", "61/100"]);
    await expect(page.locator("#shot-status")).toContainText("Ống Mũi Diều trúng Đội Mây");
  }
  await host.reload();
  await expect(hp(host)).toHaveText(["100/100", "61/100"]);
  await expect(weapon(host)).toHaveAttribute("title", "Ống Mũi Diều còn 1 phát");
  await expect(weapon(guest)).toHaveAttribute("title", "Bình Xung Mây còn 2 phát");
});

test("Bến Mây Vỡ keeps broken panels synchronized online and after reload", async t => {
  const host = await newPage(t);
  const guest = await newPage(t);
  await open(host);
  await button(host, "Tạo phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Đang chờ người thứ hai.");
  await guest.goto(await host.getByLabel("Link mời").inputValue());
  await button(guest, "Vào phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Hai người xác nhận sẵn sàng để bắt đầu.");
  await room(host).getByLabel("Bản đồ").selectOption("pier");
  await expect(guest.locator("#online-intro")).toContainText("Bến Mây Vỡ");
  await start(host, guest);
  const panels = page => page.locator("#arena [data-cover-panel]");
  const cloudShot = async (page, power) => {
    await page.locator("#weapon-toggle").click();
    await page.getByRole("dialog", { name: "Chọn vũ khí" }).locator('button[data-weapon="cloud"]').click();
    await page.locator("#angle").fill("27");
    await shoot(page, power);
  };
  await expect(panels(host)).toHaveCount(2);
  await expect(panels(guest)).toHaveCount(2);
  await cloudShot(host, 93);
  await expect(panels(host)).toHaveCount(1);
  await expect(panels(guest)).toHaveCount(1);
  await guest.reload();
  await expect(guest.locator("#arena")).toHaveAttribute("data-map", "pier");
  await expect(panels(guest)).toHaveCount(1);
  await cloudShot(guest, 93);
  await expect(panels(host)).toHaveCount(0);
  await expect(panels(guest)).toHaveCount(0);
  await cloudShot(host, 88);
  for (const page of [host, guest]) await expect(hp(page)).toHaveText(["100/100", "76/100"]);
});

test("Bulông Tách Mái keeps the lower deck and player position after an online reload", async t => {
  const host = await newPage(t);
  const guest = await newPage(t);
  await open(host);
  await button(host, "Tạo phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Đang chờ người thứ hai.");
  await guest.goto(await host.getByLabel("Link mời").inputValue());
  await button(guest, "Vào phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Hai người xác nhận sẵn sàng để bắt đầu.");
  await room(host).getByLabel("Bản đồ").selectOption("pier");
  await expect(guest.locator("#online-intro")).toContainText("Bến Mây Vỡ");
  await room(host).getByLabel("Vũ khí phụ của bạn").selectOption("bolt");
  await expect(guest.locator("[data-online-secondary]")).toHaveText(["Bulông Tách Mái", "Bình Xung Mây"]);
  await start(host, guest);
  const cloudPlayer = page => page.locator('#arena [data-player="1"]');
  await host.locator("#weapon-toggle").click();
  await host.getByRole("dialog", { name: "Chọn vũ khí" }).locator('button[data-weapon="bolt"]').click();
  await shoot(host, 74);
  for (const page of [host, guest]) {
    await expect(page.locator('#arena [data-deck-panel="deck-right"]')).toHaveCount(0);
    await expect(cloudPlayer(page)).toHaveAttribute("data-feet-y", "448");
  }
  await guest.reload();
  await expect(cloudPlayer(guest)).toHaveAttribute("data-feet-y", "448");
  await expect(guest.locator("#arena [data-deck-panel]")).toHaveCount(1);
  await shoot(guest, 76);
  for (const page of [host, guest]) await expect(hp(page)).toHaveText(["66/100", "100/100"]);
});

test("loadout changes during private countdown synchronize and restore the ready check", async t => {
  const host = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  const guest = await newPage(t);
  await open(host);
  const ownWeapon = page => room(page).getByLabel("Vũ khí phụ của bạn");
  await expect(ownWeapon(host)).toBeInViewport({ ratio: 1 });
  await button(host, "Tạo phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Đang chờ người thứ hai.");
  await guest.goto(await host.getByLabel("Link mời").inputValue());
  await button(guest, "Vào phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Hai người xác nhận sẵn sàng để bắt đầu.");
  await button(host, "Sẵn sàng").click();
  await button(guest, "Sẵn sàng").click();
  await button(host, "Vào trận").click();
  await expect(guest.locator("#online-state")).toContainText("Vào trận sau");
  await ownWeapon(guest).selectOption("bolt");
  await expect(button(host, "Vào trận")).toBeDisabled();
  await expect(button(host, "Sẵn sàng")).toHaveAttribute("aria-pressed", "true");
  await expect(button(guest, "Sẵn sàng")).toHaveAttribute("aria-pressed", "false");
  await expect(ownWeapon(host)).toHaveValue("cloud");
  await expect(host.locator("[data-online-secondary]")).toHaveText(["Bình Xung Mây", "Bulông Tách Mái"]);
  await expect(button(host, "Vào trận")).toBeInViewport({ ratio: 1 });
  const evidence = process.env.SKY_EVIDENCE_DIR;
  if (evidence) await host.screenshot({ path: join(evidence, "loadout-private-320.png"), animations: "disabled" });
  await button(guest, "Sẵn sàng").click();
  await button(host, "Vào trận").click();
  await expect(room(guest)).toBeHidden({ timeout: 6000 });
  await expect(host.locator("#weapon-toggle")).toHaveAttribute("title", "Bình Xung Mây còn 2 phát");
  await expect(guest.locator("#weapon-toggle")).toHaveAttribute("title", "Bulông Tách Mái còn 2 phát");
});

test("private 2v2 plays through elimination, reconnect and a rematch in four browsers", async t => {
  const mobile = { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true };
  const leaf = await newPage(t, mobile);
  const cloud = await newPage(t, mobile);
  // Cover Ubuntu's wider system font on one phone, keeping the other on its default.
  // The init script also preserves this coverage through the reconnect reload.
  await leaf.addInitScript(() => document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.style.fontFamily = '"DejaVu Sans"';
  }));
  const partner = await newPage(t);
  const last = await newPage(t);
  const players = [leaf, cloud, partner, last];
  const squadRoom = page => page.getByRole("dialog", { name: "Đấu online 2v2" });
  await open(leaf);
  await room(leaf).getByLabel("Cỡ phòng riêng").selectOption("2");
  await button(leaf, "Tạo phòng").click();
  await expect(squadRoom(leaf)).toBeVisible();
  await expect(leaf.locator("#online-state")).toHaveText("Đang chờ người chơi · 1/4.");
  await expect(button(leaf, "Vào trận")).toBeDisabled();
  const invite = await leaf.getByLabel("Link mời").inputValue();
  for (const [index, page] of players.entries()) {
    if (index === 0) continue;
    await page.goto(invite);
    await button(page, "Vào phòng").click();
    await expect(squadRoom(page)).toBeVisible();
    await expect(page.locator(`[data-online-seat="${index}"]`)).toContainText("Bạn");
  }
  await expect(leaf.locator("#online-state")).toHaveText("Bốn người xác nhận sẵn sàng để bắt đầu.");
  await expect(leaf.locator("[data-online-seat]")).toHaveCount(4);
  await expect(leaf.locator('[data-online-seat="2"]')).toContainText("Đồng đội");
  await expect(button(leaf, "Vào trận")).toBeInViewport({ ratio: 1 });
  const evidence = process.env.SKY_EVIDENCE_DIR;
  if (evidence) await leaf.screenshot({ path: join(evidence, "two-v-two-room-320.png"), animations: "disabled" });
  for (const page of players) await button(page, "Sẵn sàng").click();
  await button(leaf, "Vào trận").click();
  for (const page of players) {
    await expect(squadRoom(page)).toBeHidden({ timeout: 6000 });
    await expect(turn(page)).toHaveText("LƯỢT 1 · ĐỘI LÁ 1");
    await expect(page.locator("#arena [data-player]")).toHaveCount(4);
    await expect(hp(page)).toHaveText(["100/100", "100/100", "100/100", "100/100"]);
    await expect(button(page, "Bắn")).toHaveAttribute("aria-disabled", String(page !== leaf));
  }
  if (evidence) await leaf.screenshot({ path: join(evidence, "two-v-two-arena-320.png"), animations: "disabled" });
  await expect(button(leaf, "Bắn")).toBeInViewport({ ratio: 1 });
  await expect(button(cloud, "Bắn")).toBeInViewport({ ratio: 1 });
  const shots = [[leaf, 66], [cloud, 1], [partner, 55], [last, 1], [leaf, 61], [partner, 41], [last, 1], [leaf, 64], [partner, 51]];
  for (const [index, [page, power]] of shots.entries()) {
    await expect(button(page, "Bắn")).toBeEnabled();
    await page.locator("#angle").fill("35");
    await shoot(page, power);
    if (index === 4) {
      for (const client of players) {
        await expect(turn(client)).toHaveText("LƯỢT 6 · ĐỘI LÁ 2");
        await expect(client.locator('[data-seat="1"]')).toContainText("Đội Mây 1 · Hạ");
      }
      await cloud.reload();
      await expect(cloud.locator("#online-turn")).toContainText("Đã bị loại");
      await expect(button(cloud, "Bắn")).toBeDisabled();
    }
  }
  for (const [index, page] of players.entries()) {
    await expect(turn(page)).toHaveText("ĐỘI LÁ THẮNG");
    await expect(hp(page)).toHaveText(["100/100", "0/100", "100/100", "0/100"]);
    await expect(page.locator("#online-turn")).toHaveText(index % 2 === 0 ? "Bạn thắng trận." : "Đối thủ thắng trận.");
    await button(page, "Phòng online").click();
  }
  await button(leaf, "Đấu lại").click();
  for (const page of players) await button(page, "Sẵn sàng").click();
  await button(leaf, "Vào trận").click();
  await expect(turn(cloud)).toHaveText("LƯỢT 1 · ĐỘI MÂY 1", { timeout: 6000 });
  await expect(hp(cloud)).toHaveText(["100/100", "100/100", "100/100", "100/100"]);
  await expect(button(cloud, "Bắn")).toBeEnabled();
});

test("2v2 round limit displays the final round and a draw consistently after reload", async t => {
  const first = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  const players = [first, await newPage(t), await newPage(t), await newPage(t)];
  for (const page of players) {
    await open(page);
    await selectQuickSizes(page, 2);
    await button(page, "Ghép nhanh").click();
  }
  const badge = first.locator("#round-count");
  await expect(first.locator("#online-dialog")).toBeHidden({ timeout: 6000 });
  await expect(badge).toHaveText("Vòng 1/4");
  await expect(first.locator("#arena")).toHaveAttribute("aria-describedby", /round-count/);
  const evidence = process.env.SKY_EVIDENCE_DIR;
  for (let index = 0; index < 16; index++) {
    const page = players[index % players.length];
    if (index === 12) {
      await expect(badge).toHaveText("Vòng 4/4");
      await expect(badge).toHaveAttribute("data-final", "");
      await expect(button(first, "Bắn")).toBeInViewport({ ratio: 1 });
      if (evidence) await first.screenshot({ path: join(evidence, "round-limit-final-round-320.png"), animations: "disabled" });
    }
    await shoot(page, 1);
  }
  const score = "Hết 4 vòng · Lá 200/200 HP · Mây 200/200 HP";
  for (const page of players) {
    await expect(turn(page)).toHaveText("HÒA TRẬN");
    await expect(page.locator(".arena-result strong")).toHaveText("Hòa trận");
    await expect(page.locator(".arena-result small")).toHaveText(score);
    await expect(page.locator(".arena-result")).toHaveAttribute("data-tone", "draw");
    await expect(page.locator("#online-clock")).toBeHidden();
    await expect(button(page, "Bắn")).toBeDisabled();
  }
  await expect(badge).toBeHidden();
  if (evidence) await first.screenshot({ path: join(evidence, "round-limit-draw-320.png"), animations: "disabled" });
  await first.reload();
  await expect(turn(first)).toHaveText("HÒA TRẬN");
  await expect(first.locator("#shot-status")).toContainText(score);
  await button(first, "Phòng online").click();
  await expect(first.locator("#online-state")).toHaveText(`Hòa trận. ${score}.`);
  await expect(button(first, "Đấu lại")).toBeEnabled();
});

test("quick 3v3 starts with six players and preserves the match on reconnect", async t => {
  const players = [];
  for (let seat = 0; seat < 6; seat++) {
    const page = await newPage(t);
    players.push(page);
    await open(page);
    await selectQuickSizes(page, ...(seat === 5 ? [3, 4] : [3]));
    await button(page, "Ghép nhanh").click();
    if (seat < 5) await expect(page.locator("#online-state")).toHaveText(`Đang tìm 3v3 · ${seat + 1}/6 người.`);
  }
  for (const page of players) {
    await expect(turn(page)).toHaveText("LƯỢT 1 · ĐỘI LÁ 1", { timeout: 6000 });
    await expect(page.locator("#arena [data-player]")).toHaveCount(6);
    await expect(page.locator("#round-count")).toHaveText("Vòng 1/4");
  }
  await players[1].locator("#angle").fill("35");
  await players[1].locator("#power").fill("66");
  await expect(button(players[1], "Bắn")).toBeDisabled();
  await players[1].locator("#arena").press("f");
  await expect(turn(players[1])).toHaveText("LƯỢT 1 · ĐỘI LÁ 1");
  await players[0].locator("#angle").fill("35");
  await shoot(players[0], 66);
  await expect(turn(players[5])).toHaveText("LƯỢT 2 · ĐỘI MÂY 1");
  await expect(button(players[1], "Bắn")).toBeEnabled();
  await expect(players[1].locator("#angle")).toHaveValue("35");
  await expect(players[1].locator("#power")).toHaveValue("66");
  await players[5].reload();
  await expect(hp(players[5])).toHaveText(["100/100", "66/100", "100/100", "100/100", "100/100", "100/100"]);
  await expect(button(players[5], "Bắn")).toBeDisabled();
});

test("private 4v4 plays four rounds on Bến Mây Vỡ with eight browser sessions", async t => {
  const host = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  const players = [host];
  const names = ["Gió Sớm", "Mây Nâu", "Lá Đỏ", "Mây Sáng", "Lá Hạ", "Mây Chiều", "Lá Tre", "Mây Nhỏ"];
  const setName = async (page, index) => {
    await page.locator("#online-profile summary").click();
    await page.getByLabel("Tên hiển thị").fill(names[index]);
    if (index & 1) await page.getByLabel("Pet", { exact: true }).selectOption("paper-bird");
    if (index & 2) await page.getByLabel("Cánh", { exact: true }).selectOption("copper");
    if (index & 4) await page.getByLabel("Trang phục").selectOption("copper-coat");
    await button(page, "Lưu hồ sơ").click();
  };
  await open(host);
  await setName(host, 0);
  await host.getByLabel("Cỡ phòng riêng").selectOption("3");
  await button(host, "Tạo phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Đang chờ người chơi · 1/6.");
  await host.getByLabel("Đổi cỡ phòng").selectOption("4");
  await expect(host.locator("#online-state")).toHaveText("Đang chờ người chơi · 1/8.");
  await host.locator("#online-map").selectOption("pier");
  await expect(host.locator("#online-intro")).toContainText("Bến Mây Vỡ");
  const invite = await host.getByLabel("Link mời").inputValue();
  for (let seat = 1; seat < 8; seat++) {
    const page = await newPage(t);
    players.push(page);
    await page.goto(invite);
    await setName(page, seat);
    await button(page, "Vào phòng").click();
    await expect(page.locator(`[data-online-seat="${seat}"]`)).toContainText("Bạn");
  }
  await expect(host.locator("#online-state")).toContainText("Đủ 8 người");
  await expect(button(host, "Vào trận")).toBeInViewport({ ratio: 1 });
  const evidence = process.env.SKY_EVIDENCE_DIR;
  if (evidence) await host.screenshot({ path: join(evidence, "online-4v4-room-320.png"), animations: "disabled" });
  await Promise.all(players.map(page => button(page, "Sẵn sàng").click()));
  await expect(button(host, "Vào trận")).toBeEnabled();
  await button(host, "Vào trận").click();
  await expect(turn(host)).toHaveText("LƯỢT 1 · ĐỘI LÁ 1", { timeout: 6000 });
  await expect(host.locator("#arena [data-player]")).toHaveCount(8);
  await expect(hp(host)).toHaveCount(8);
  await expect(host.locator("#teams .team-nickname")).toHaveText(names);
  await expect(host.locator('#arena [data-wardrobe-layer]')).toHaveCount(12);
  await expect(host.locator("#wind-forecast")).toHaveText("Gió vòng sau: → phải 1");
  if (evidence) await host.screenshot({ path: join(evidence, "online-4v4-arena-320.png"), animations: "disabled" });
  await expect(button(host, "Bắn")).toBeInViewport({ ratio: 1 });
  await host.locator("#angle").fill("30");
  await shoot(host, 77);
  for (let index = 1; index < 32; index++) {
    await shoot(players[index % 8], 1);
    if (index === 23) await expect(host.locator("#wind-forecast")).toBeHidden();
  }
  for (const [seat, page] of players.entries()) {
    await expect(turn(page)).toHaveText("ĐỘI LÁ THẮNG");
    await expect(page.locator(".arena-result small")).toHaveText("Hết 4 vòng · Lá 400/400 HP · Mây 366/400 HP");
    await expect(page.locator(".arena-result strong")).toHaveText(seat % 2 === 0 ? "Bạn thắng trận" : "Bạn thua trận");
  }
  if (evidence) await host.screenshot({ path: join(evidence, "online-4v4-result-320.png"), animations: "disabled" });
  await button(host, "Phòng online").click();
  await expect(host.locator("[data-summary-seat]")).toHaveCount(8);
  await expect(host.locator('[data-summary-seat="0"] th')).toHaveText("Gió Sớm · Bạn");
  await expect(host.locator('[data-summary-seat="0"] td')).toHaveText(["4", "34", "0"]);
  await expect(host.locator('[data-summary-seat="7"] td')).toHaveText(["4", "0", "0"]);
  await expect(button(host, "Đấu lại")).toBeInViewport({ ratio: 1 });
  assert.ok(await host.locator("#online-scoreboards").evaluate(node => node.scrollWidth <= node.clientWidth));
  if (evidence) await host.screenshot({ path: join(evidence, "match-summary-4v4-320.png"), animations: "disabled" });
  await host.locator('[data-summary-seat="7"]').scrollIntoViewIfNeeded();
  await expect(host.locator('[data-summary-seat="7"]')).toBeInViewport({ ratio: 1 });
  await expect(button(host, "Đấu lại")).toBeInViewport({ ratio: 1 });
  if (evidence) await host.screenshot({ path: join(evidence, "match-summary-4v4-bottom-320.png"), animations: "disabled" });

});

test("match profiles sync names, wardrobe and trail colors and restore them after reload", async t => {
  const host = await newPage(t, { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
  const guest = await newPage(t);
  const profile = page => page.locator("#online-profile summary");
  const setProfile = async (page, nickname, trail, wardrobe = {}) => {
    await profile(page).click();
    await page.getByLabel("Tên hiển thị").fill(nickname);
    await page.getByLabel("Màu vệt đạn").selectOption(trail);
    for (const [slot, item] of Object.entries(wardrobe)) await page.locator(`#online-slot-${slot}`).selectOption(item);
    if (Object.keys(wardrobe).length) await expect(page.locator('#online-look-preview [data-wardrobe-layer]')).toHaveCount(Object.keys(wardrobe).length);
    await button(page, "Lưu hồ sơ").click();
    await expect(profile(page)).toContainText(nickname);
  };
  await open(host);
  await setProfile(host, "Gió Sớm", "jade", { wing: "copper", pet: "paper-bird", weaponSkin: "sunrise", outfit: "copper-coat" });
  await host.reload();
  await open(host);
  await expect(profile(host)).toContainText("Gió Sớm");
  await profile(host).click();
  await expect(host.getByLabel("Skin pháo")).toHaveValue("sunrise");
  const evidence = process.env.SKY_EVIDENCE_DIR;
  if (evidence) await host.locator('#online-wardrobe').screenshot({ path: join(evidence, "wardrobe-preview-320.png"), animations: "disabled" });
  await profile(host).click();
  await button(host, "Tạo phòng").click();
  await expect(host.locator("#online-state")).toHaveText("Đang chờ người thứ hai.");
  await guest.goto(await host.getByLabel("Link mời").inputValue());
  await setProfile(guest, "Mây Nhỏ", "amber", { pet: "paper-bird" });
  await button(guest, "Vào phòng").click();
  await expect(host.locator('[data-online-seat="1"]')).toContainText("Mây Nhỏ");
  await expect(guest.locator('[data-online-seat="0"]')).toContainText("Vệt Lam Ngọc");
  await expect(guest.locator('[data-online-seat="0"] .room-look [data-wardrobe-layer]')).toHaveCount(4);
  await button(guest, "Sẵn sàng").click();
  await setProfile(guest, "Mây Nâu", "amber");
  await expect(button(guest, "Sẵn sàng")).toHaveAttribute("aria-pressed", "false");
  await expect(host.locator('[data-online-seat="1"]')).toContainText("Mây Nâu");
  await expect(button(host, "Vào trận")).toBeInViewport({ ratio: 1 });
  if (evidence) {
    await host.locator("#online-teams").scrollIntoViewIfNeeded();
    await host.screenshot({ path: join(evidence, "wardrobe-room-320.png"), animations: "disabled" });
  }
  await start(host, guest);
  await expect(guest.locator('#arena [data-wardrobe-seat="0"]')).toHaveCount(4);
  await expect(host.locator('#arena [data-wardrobe-seat="1"][data-wardrobe-layer="pet"] i')).toHaveCSS("animation-name", "paper-bird-hover");
  await guest.evaluate(() => {
    const arena = document.getElementById("arena");
    const observer = new MutationObserver(() => {
      const wake = arena.querySelector('.projectile-wake[data-trail="jade"]');
      if (!wake) return;
      arena.dataset.testTrailColor = getComputedStyle(wake).backgroundColor;
      observer.disconnect();
    });
    observer.observe(arena, { childList: true, subtree: true });
  });
  await shoot(host, 65);
  await expect(guest.locator("#arena")).toHaveAttribute("data-test-trail-color", "rgb(126, 232, 255)");
  await expect(hp(guest)).toHaveText(["100/100", "66/100"]);
  const guestName = host.locator('#teams [data-seat="1"] .team-nickname');
  await expect(guestName).toHaveText("Mây Nâu");
  assert.ok(await guestName.evaluate(name => name.scrollWidth <= name.clientWidth));
  await guest.reload();
  await expect(guest.locator("#online-turn")).toContainText("Mây Nâu");
  await expect(hp(guest)).toHaveText(["100/100", "66/100"]);
  await expect(guest.locator('#arena [data-wardrobe-seat="0"]')).toHaveCount(4);
  await expect(guest.locator('#arena [data-wardrobe-seat="1"]')).toHaveCount(1);
  await expect(guest.locator("#online-profile")).toHaveAttribute("hidden", "");
  if (evidence) await host.screenshot({ path: join(evidence, "wardrobe-arena-320.png"), animations: "disabled" });
  await guest.getByLabel("Giảm chuyển động").check();
  await expect(guest.locator('#arena [data-wardrobe-seat="1"][data-wardrobe-layer="pet"] i')).toHaveCSS("animation-name", "none");
});
