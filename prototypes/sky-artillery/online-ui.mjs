import { clearOnlineMatch, matchLookMarkup, updateOnlineMatch, roundLimitSummary } from "./ui.mjs";
import { DEFAULT_MAP, DEFAULT_SECONDARY, DEFAULT_WIND_PRESET, WIND_PRESETS, MATCH_TRAILS, MATCH_WARDROBE, MAX_NICKNAME_LENGTH, ONLINE_TEAM_SIZES, TEAM_ROUND_LIMIT, WEAPONS, getMap, normalizeMatchProfile, sameMatchProfile, teamFor } from "./engine.mjs";
import { populateMapSelect, populateSecondarySelect, populateWindSelect } from "./room.mjs";

const entry = document.getElementById("online-entry");
const sizeLabel = teamSize => `${teamSize}v${teamSize}`;
const sizeOptions = ONLINE_TEAM_SIZES.map(size => `<option value="${size}">${sizeLabel(size)}</option>`).join("");
const wardrobeSlots = Object.entries(MATCH_WARDROBE);
document.body.insertAdjacentHTML("beforeend", `
  <dialog id="online-dialog" class="room-dialog card online-dialog" aria-labelledby="online-title">
    <header class="room-header">
      <div><h2 id="online-title">Đấu online</h2><p id="online-intro">Xưởng Mái Nổi · Đấu online</p></div>
      <button id="online-close" type="button" autofocus>Đóng</button>
    </header>
    <div class="room-content">
      <div class="secondary-field" id="online-secondary-control" hidden>
        <label for="online-secondary">Vũ khí phụ của bạn</label>
        <select id="online-secondary" aria-describedby="online-secondary-detail"></select>
        <p id="online-secondary-detail"></p>
      </div>
      <details id="online-profile">
        <summary><span id="online-profile-title">Hồ sơ trận</span></summary>
        <form id="online-profile-form" class="secondary-field">
          <label for="online-nickname">Tên hiển thị</label>
          <input id="online-nickname" maxlength="${MAX_NICKNAME_LENGTH}" placeholder="Tên trên sân" aria-describedby="online-profile-help" autocomplete="off">
          <label for="online-trail">Màu vệt đạn</label>
          <select id="online-trail">${Object.entries(MATCH_TRAILS).map(([id, { name }]) => `<option value="${id}">${name}</option>`).join("")}</select>
          <span id="online-trail-preview" aria-hidden="true"></span>
          <fieldset id="online-wardrobe">
            <legend>Tủ đồ</legend>
            <div id="online-look-preview" class="match-look" aria-hidden="true"></div>
            <div id="online-wardrobe-slots">${wardrobeSlots.map(([slot, { label, item, name }]) => `<div>
              <label for="online-slot-${slot}">${label}</label>
              <select id="online-slot-${slot}"><option value="base">Mặc định</option><option value="${item}">${name}</option></select>
            </div>`).join("")}</div>
          </fieldset>
          <p id="online-profile-help">Người trong phòng thấy tên, ngoại hình và màu vệt đạn của bạn.</p>
          <p id="online-profile-error" role="alert" hidden></p>
          <button id="online-profile-save" type="submit">Lưu hồ sơ</button>
        </form>
      </details>
      <div id="online-setup">
        <div class="room-actions online-entry-options">
          <div class="secondary-field">
            <label for="online-size">Cỡ phòng riêng</label>
            <select id="online-size">${sizeOptions}</select>
            <button id="online-create" type="button">Tạo phòng</button>
          </div>
          <div class="secondary-field">
            <span class="quick-size-label" id="quick-size-label">Cỡ ghép nhanh</span>
            <details id="online-quick-size">
              <summary aria-labelledby="quick-size-label quick-size-value"><span id="quick-size-value">1v1</span></summary>
              <div class="quick-size-options" role="group" aria-labelledby="quick-size-label">
                ${ONLINE_TEAM_SIZES.map(size => `<label><input type="checkbox" value="${size}"${size === 1 ? " checked" : ""}>${sizeLabel(size)}</label>`).join("")}
              </div>
            </details>
            <button id="online-queue" type="button">Ghép nhanh</button>
          </div>
        </div>
        <form id="online-join">
          <label for="online-code">Mã phòng</label>
          <div class="online-input-row">
            <input id="online-code" name="code" placeholder="ABC123" maxlength="6" autocomplete="off"
              autocapitalize="characters" spellcheck="false" pattern="[0-9A-Fa-f]{6}" required>
            <button type="submit">Vào phòng</button>
          </div>
        </form>
      </div>
      <section id="online-summary" aria-labelledby="online-summary-title" hidden>
        <h3 id="online-summary-title">Tổng kết trận</h3>
        <p id="online-duration"></p>
        <div id="online-scoreboards"></div>
        <p class="summary-note">Sát thương và Hạ chỉ tính đạn trúng, sau giáp và giới hạn HP; không tính Tàn Hồng hay bỏ cuộc.</p>
      </section>
      <section id="online-room" aria-label="Hai đội trong phòng" hidden>
        <div class="room-arena" id="online-map-control" hidden>
          <label for="online-room-size">Đổi cỡ phòng</label>
          <select id="online-room-size">${sizeOptions}</select>
          <label for="online-map">Bản đồ</label>
          <select id="online-map" aria-describedby="online-map-detail"></select>
          <p id="online-map-detail"></p>
          <label for="online-wind">Gió ngang</label>
          <select id="online-wind"></select>
        </div>
        <div id="online-invite" hidden>
          <label for="online-link">Link mời</label>
          <div class="online-input-row">
            <input id="online-link" readonly>
            <button id="online-copy" type="button">Sao chép</button>
          </div>
        </div>
        <div id="online-teams" class="room-teams"></div>
      </section>
      <div class="room-map-preview" aria-hidden="true" hidden></div>
      <p id="online-feedback" role="status" hidden></p>
    </div>
    <div class="room-footer">
      <p id="online-state" role="status"></p>
      <div class="online-actions">
        <button id="online-ready" type="button" aria-pressed="false" hidden>Sẵn sàng</button>
        <button id="online-swap" type="button" hidden>Đổi đội</button>
        <button id="online-start" type="button" hidden>Vào trận</button>
        <button id="online-return" type="button" hidden>Đấu lại</button>
        <button id="online-leave" type="button" hidden>Rời phòng</button>
      </div>
    </div>
  </dialog>
`);
document.getElementById("shot-status").insertAdjacentHTML("afterend", `
  <div id="online-hud" hidden><p id="online-turn" role="status"></p><button id="online-open-room" type="button">Phòng online</button></div>
`);
document.getElementById("turn-label").insertAdjacentHTML("afterend", '<span id="online-clock" hidden></span>');

const el = id => document.getElementById(id);
const dialog = el("online-dialog");
const mapInput = el("online-map");
const windInput = el("online-wind");
const roomSize = el("online-size");
const activeRoomSize = el("online-room-size");
const quickSize = el("online-quick-size");
const profileDetails = el("online-profile");
const nicknameInput = el("online-nickname");
const trailInput = el("online-trail");
const wardrobeInputs = wardrobeSlots.map(([slot]) => [slot, el(`online-slot-${slot}`)]);
const wardrobeChoices = () => Object.fromEntries(wardrobeInputs.map(([slot, input]) => [slot, input.value]));
const quickChecks = [...quickSize.querySelectorAll("input")];
const selectedQuickSizes = () => quickChecks.filter(check => check.checked).map(check => Number(check.value));
const secondaryInput = el("online-secondary");
const mapPreview = dialog.querySelector(".room-map-preview");
populateMapSelect(mapInput);
populateWindSelect(windInput);
populateSecondarySelect(secondaryInput);
mapInput.addEventListener("change", () => runAction("map", { map: mapInput.value }));
windInput.addEventListener("change", () => runAction("wind", { windPreset: windInput.value }));
activeRoomSize.addEventListener("change", () => runAction("size", { teamSize: Number(activeRoomSize.value) }));
quickSize.addEventListener("change", render);
quickSize.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !quickSize.open) return;
  event.preventDefault();
  quickSize.open = false;
  quickSize.querySelector("summary").focus();
});
const onlineTeams = el("online-teams");
const sideNames = ["Đội Lá", "Đội Mây"];
const storageKey = "arcadex.sky-artillery.online-token";
const exitKey = "arcadex.sky-artillery.online-exit";
const entryKey = "arcadex.sky-artillery.online-entry";
const entryActions = ["create", "join", "queue"];
const profileKey = "arcadex.sky-artillery.match-profile";
let token;
try { token = sessionStorage.getItem(storageKey); } catch {}
let pendingEntry;
try {
  const saved = JSON.parse(sessionStorage.getItem(entryKey));
  if (entryActions.includes(saved?.action) && saved.fields && typeof saved.fields === "object" && !Array.isArray(saved.fields)) pendingEntry = saved;
  else sessionStorage.removeItem(entryKey);
} catch {}
let pendingExit;
try {
  const saved = JSON.parse(sessionStorage.getItem(exitKey));
  if (token && saved?.token === token && ["cancel", "leave"].includes(saved.action)) pendingExit = saved.action;
  else sessionStorage.removeItem(exitKey);
} catch {}
let state, actionPending, pendingPoll, timer;
let entrySecondary = DEFAULT_SECONDARY;
let localProfile = normalizeMatchProfile();
try { localProfile = normalizeMatchProfile(JSON.parse(localStorage.getItem(profileKey))) ?? localProfile; } catch {}
setProfileFields(localProfile);
let pageActive = true;
let connected = true;
let feedback = "";
let uncertainShot;

const quickCountdown = snapshot => snapshot?.quick && snapshot.round === 0 && snapshot.phase === "countdown";
const searching = snapshot => snapshot?.phase === "queue" || quickCountdown(snapshot);

function readProfileFields() {
  const profile = normalizeMatchProfile({ nickname: nicknameInput.value, trail: trailInput.value, ...wardrobeChoices() });
  const error = el("online-profile-error");
  error.hidden = Boolean(profile);
  if (!profile) {
    error.textContent = `Dùng tối đa ${MAX_NICKNAME_LENGTH} ký tự gồm chữ, số, dấu cách, chấm hoặc gạch.`;
    profileDetails.open = true;
    nicknameInput.focus();
  }
  return profile;
}

function setProfileFields(profile) {
  nicknameInput.value = profile.nickname;
  trailInput.value = profile.trail;
  for (const [slot, input] of wardrobeInputs) input.value = profile[slot] ?? "base";
}

function rememberProfile(profile) {
  if (!sameMatchProfile(localProfile, profile)) {
    localProfile = profile;
    try { localStorage.setItem(profileKey, JSON.stringify(profile)); } catch {}
  }
  setProfileFields(profile);
  el("online-profile-error").hidden = true;
}

function renderLook(element, profile, team) {
  const key = [team, ...wardrobeSlots.map(([slot]) => profile?.[slot])].join("|");
  if (element.dataset.look !== key) {
    element.dataset.look = key;
    element.innerHTML = matchLookMarkup(profile, team);
  }
}

function seatName(seat, teamSize) {
  return sideNames[teamFor(seat)] + (teamSize > 1 ? ` ${Math.floor(seat / 2) + 1}` : "");
}

function renderSeats(teamSize) {
  if (onlineTeams.dataset.size !== String(teamSize)) {
    onlineTeams.dataset.size = String(teamSize);
    onlineTeams.innerHTML = sideNames.map((name, team) => {
      const seats = Array.from({ length: teamSize }, (_, index) =>
        `<div data-online-seat="${index * 2 + team}"><div class="match-look room-look" aria-hidden="true" hidden></div><p data-online-side></p><p data-online-secondary></p><p data-online-trail hidden></p></div>`);
      return `<div class="room-team" role="group" aria-label="${name}"><h3>${name}</h3>${seats.join("")}</div>`;
    }).join("");
  }
  for (const [index, seat] of state.seats.entries()) {
    const node = onlineTeams.querySelector(`[data-online-seat="${index}"]`);
    const sideLabel = node.querySelector("[data-online-side]");
    const secondaryLabel = node.querySelector("[data-online-secondary]");
    const trailLabel = node.querySelector("[data-online-trail]");
    const portrait = node.querySelector(".room-look");
    portrait.hidden = !wardrobeSlots.some(([slot]) => seat?.profile?.[slot]);
    if (!portrait.hidden) renderLook(portrait, seat.profile, teamFor(index));
    const player = index === state.side ? "Bạn" : teamFor(index) === teamFor(state.side) ? "Đồng đội" : "Đối thủ";
    const readiness = seat?.ready ? "Sẵn sàng" : "Chưa sẵn sàng";
    const identity = teamSize > 1 ? `${seatName(index, teamSize)} · ` : "";
    const status = seat?.connected ? (state.match ? state.match.players[index].hp ? "Đang đấu" : "Đã bị hạ" : readiness) : "Đang kết nối lại";
    const nickname = seat?.profile?.nickname;
    const text = seat ? `${identity}${nickname ? `${nickname} · ` : ""}${player}${seat.host ? " · Chủ phòng" : ""} · ${status}` : `${identity}Ghế trống`;
    if (sideLabel.textContent !== text) sideLabel.textContent = text;
    const weapon = WEAPONS[seat?.secondary]?.name ?? "";
    if (secondaryLabel.textContent !== weapon) secondaryLabel.textContent = weapon;
    secondaryLabel.hidden = !weapon;
    const trail = MATCH_TRAILS[seat?.profile?.trail];
    const painted = trail?.color ? `Vệt ${trail.name}` : "";
    if (trailLabel.textContent !== painted) trailLabel.textContent = painted;
    trailLabel.hidden = !painted;
    if (painted) trailLabel.style.setProperty("--trail", trail.color);
  }
}

function saveToken(value) {
  token = value;
  try {
    if (value) sessionStorage.setItem(storageKey, value);
    else sessionStorage.removeItem(storageKey);
  } catch {}
}

function saveEntry(value) {
  pendingEntry = value;
  try {
    if (value) sessionStorage.setItem(entryKey, JSON.stringify(value));
    else sessionStorage.removeItem(entryKey);
  } catch {}
}

function saveExit(action) {
  pendingExit = action;
  try {
    if (action) sessionStorage.setItem(exitKey, JSON.stringify({ token, action }));
    else sessionStorage.removeItem(exitKey);
  } catch {}
}

function finishExit(action) {
  saveEntry(null);
  saveToken(null);
  saveExit(null);
  state = null;
  uncertainShot = undefined;
  connected = true;
  feedback = action === "cancel" ? "Đã hủy tìm trận." : "Đã rời phòng.";
}

function openDialog() {
  if (!dialog.open) dialog.showModal();
}
function disable(id, disabled) {
  el(id).setAttribute("aria-disabled", String(disabled));
}

function inviteLink(code) {
  const url = new URL(location.href);
  url.search = "";
  url.searchParams.set("room", code);
  url.hash = "";
  return url.href;
}

function renderSummary() {
  const summary = state?.phase === "finished" ? state.summary : null;
  const section = el("online-summary");
  section.hidden = !summary;
  if (!summary) {
    delete section.dataset.match;
    return;
  }
  const key = `${state.code}/${state.round}/${state.side}`;
  if (section.dataset.match === key) return;
  section.dataset.match = key;
  const seconds = Math.floor(summary.elapsedMs / 1000);
  el("online-duration").textContent = `Thời lượng trận · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const boards = el("online-scoreboards");
  boards.replaceChildren();
  for (const team of [0, 1]) {
    const table = document.createElement("table");
    table.innerHTML = `<caption>${sideNames[team]}</caption><thead><tr><th scope="col">Người chơi</th><th scope="col">Phát</th><th scope="col">Sát thương</th><th scope="col">Hạ</th></tr></thead><tbody></tbody>`;
    summary.players.forEach((stats, seat) => {
      if (teamFor(seat) !== team) return;
      const row = document.createElement("tr");
      row.dataset.summarySeat = seat;
      row.toggleAttribute("data-you", seat === state.side);
      const name = document.createElement("th");
      name.scope = "row";
      const nickname = state.match.profiles?.[seat]?.nickname;
      name.textContent = `${nickname || seatName(seat, state.teamSize)}${seat === state.side ? " · Bạn" : ""}`;
      row.append(name);
      for (const value of [stats.shots, stats.damage, stats.knockouts]) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      }
      table.tBodies[0].append(row);
    });
    boards.append(table);
  }
}

function roomText(snapshot) {
  if (globalThis.SKY_PUBLIC_API && !token && actionPending && !pendingEntry?.cancelRequested) return "Đang kết nối máy chủ… Lần đầu có thể mất một phút.";
  if (pendingEntry) return pendingEntry.cancelRequested
    ? "Đang hủy yêu cầu vào trận… Sẽ thử lại khi có mạng."
    : "Đang xác nhận vào trận… Sẽ thử lại khi có mạng.";
  if (pendingExit) return pendingExit === "cancel"
    ? "Đang xác nhận hủy tìm trận… Sẽ thử lại khi có mạng."
    : "Đang xác nhận rời phòng… Sẽ thử lại khi có mạng.";
  if (!connected) return "Đang kết nối lại…";
  if (!snapshot) return "Chọn cỡ trận trước khi tạo phòng hoặc ghép nhanh.";
  if (snapshot.phase === "queue") {
    const sizes = snapshot.teamSizes ?? [1];
    if (sizes.length > 1) return `Đang tìm ${sizes.toSorted().map(sizeLabel).join(" hoặc ")}…`;
    const [size] = sizes;
    return size === 1 ? "Đang tìm đối thủ 1v1…" : `Đang tìm ${sizeLabel(size)} · ${snapshot.search[0].connected}/${size * 2} người.`;
  }
  if (snapshot.phase === "countdown") {
    return `Vào trận sau ${Math.max(1, Math.ceil((snapshot.startsAt - snapshot.serverNow) / 1000))} giây.`;
  }
  if (snapshot.phase === "finished") {
    const { match } = snapshot;
    const winner = match.winner === null ? "Hòa trận." : match.winner === teamFor(snapshot.side) ? "Bạn thắng trận." : "Đối thủ thắng trận.";
    const score = roundLimitSummary(match);
    if (score) return `${winner} ${score}.`;
    if (snapshot.result !== "forfeit") return winner;
    return `${winner} ${snapshot.teamSize > 1 ? "Trận kết thúc do một đội hết người thi đấu." : "Trận kết thúc do một người rời phòng."}`;
  }
  if (snapshot.phase === "playing") return "Trận đang diễn ra.";
  if (snapshot.teamSize > 1) {
    const count = snapshot.seats.filter(Boolean).length;
    const capacity = snapshot.seats.length;
    if (count < capacity) return `Đang chờ người chơi · ${count}/${capacity}.`;
    return count === 4 ? "Bốn người xác nhận sẵn sàng để bắt đầu." : `Đủ ${count} người. Xác nhận sẵn sàng để bắt đầu.`;
  }
  return snapshot.seats.every(Boolean) ? "Hai người xác nhận sẵn sàng để bắt đầu." : "Đang chờ người thứ hai.";
}

function render() {
  const phase = state?.phase;
  const teamSize = state?.teamSize ?? (state?.teamSizes?.length === 1 ? state.teamSizes[0] : 1);
  dialog.dataset.phase = phase ?? "setup";
  dialog.toggleAttribute("data-countdown", phase === "countdown");
  const setup = !token && !pendingEntry;
  const room = Boolean(state?.code);
  const waiting = phase === "queue";
  const configuring = phase === "lobby" || (phase === "countdown" && !quickCountdown(state));
  const disabled = Boolean(actionPending || pendingExit || pendingEntry) || !connected;
  el("online-setup").hidden = !setup;
  profileDetails.hidden = !setup && !configuring;
  const ownProfile = state?.seats?.[state.side]?.profile ?? localProfile;
  const profileSummary = ownProfile.nickname ? `Hồ sơ trận · ${ownProfile.nickname}` : "Hồ sơ trận";
  if (el("online-profile-title").textContent !== profileSummary) el("online-profile-title").textContent = profileSummary;
  for (const input of [nicknameInput, trailInput, el("online-profile-save")]) input.disabled = disabled;
  el("online-wardrobe").disabled = disabled;
  if (profileDetails.open) renderLook(el("online-look-preview"), wardrobeChoices(), teamFor(state?.side ?? 0));
  el("online-trail-preview").style.setProperty("--trail", MATCH_TRAILS[trailInput.value]?.color || "#fff6d4");
  const hasSize = room || state?.teamSizes?.length === 1;
  el("online-title").textContent = hasSize ? `Đấu online ${teamSize}v${teamSize}` : "Đấu online";
  renderSummary();
  el("online-room").hidden = !room || (phase === "finished" && Boolean(state.summary));
  const ownSecondary = state?.secondary ?? state?.seats?.[state.side]?.secondary;
  el("online-secondary-control").hidden = !setup && !waiting && (!configuring || !ownSecondary ||
    (state.quick && phase === "countdown"));
  const secondary = actionPending === "loadout" ? secondaryInput.value : ownSecondary ?? entrySecondary;
  if (secondaryInput.value !== secondary) secondaryInput.value = secondary;
  secondaryInput.disabled = disabled || waiting;
  const detail = el("online-secondary-detail");
  const description = WEAPONS[secondary].description;
  if (detail.textContent !== description) detail.textContent = description;
  el("online-invite").hidden = !room || state.quick || !configuring;
  el("online-leave").hidden = setup;
  el("online-leave").textContent = pendingEntry ? (pendingEntry.cancelRequested ? "Đang hủy…" : "Hủy yêu cầu") : pendingExit === "cancel" ? "Đang hủy…" : pendingExit === "leave" ? "Đang rời…" : searching(state) ? "Hủy tìm trận" : "Rời phòng";
  el("online-leave").disabled = pendingEntry ? Boolean(pendingEntry.cancelRequested) : Boolean(actionPending || pendingExit);
  roomSize.disabled = Boolean(actionPending);
  for (const button of document.querySelectorAll("#online-setup button")) button.disabled = Boolean(actionPending);
  for (const check of quickChecks) check.disabled = Boolean(actionPending);
  const sizes = selectedQuickSizes();
  const quickLabel = sizes.length > 2 ? `${sizes.length} cỡ trận` : sizes.map(sizeLabel).join(" + ") || "Chọn cỡ";
  if (el("quick-size-value").textContent !== quickLabel) el("quick-size-value").textContent = quickLabel;
  el("online-queue").disabled = Boolean(actionPending) || !sizes.length;
  el("online-ready").hidden = !configuring;
  el("online-ready").setAttribute("aria-pressed", String(Boolean(state?.seats?.[state.side]?.ready)));
  disable("online-ready", disabled);
  const host = state?.role === "host";
  const canSwap = configuring && (teamSize > 1
    ? state.seats.some((seat, index) => !seat && teamFor(index) !== teamFor(state.side))
    : host && state.seats.every(Boolean));
  el("online-swap").hidden = !canSwap;
  disable("online-swap", disabled);
  el("online-start").hidden = !configuring || !host;
  disable("online-start", disabled || phase !== "lobby" || !state?.seats?.every(seat => seat?.ready && seat.connected));
  el("online-return").hidden = phase !== "finished";
  el("online-return").disabled = disabled;
  el("online-return").textContent = state?.quick && state.seats?.some(seat => !seat) ? "Tìm trận mới" : "Đấu lại";
  const map = state?.map ?? DEFAULT_MAP;
  const windPreset = state?.windPreset ?? DEFAULT_WIND_PRESET;
  const { name, description: mapDescription } = getMap(map);
  const activity = searching(state) || state?.quick ? "Ghép nhanh" : room ? `Phòng ${state.code}` : "Đấu online";
  const conditions = windPreset === DEFAULT_WIND_PRESET ? "" : ` · ${WIND_PRESETS[windPreset]}`;
  el("online-intro").textContent = `${name} · ${activity}${teamSize > 1 ? ` · ${TEAM_ROUND_LIMIT} vòng` : ""}${conditions}`;
  el("online-map-control").hidden = !configuring || !host || Boolean(state?.quick);
  activeRoomSize.disabled = disabled;
  if (activeRoomSize.value !== String(teamSize)) activeRoomSize.value = String(teamSize);
  mapInput.disabled = disabled;
  if (mapInput.value !== map) mapInput.value = map;
  windInput.disabled = disabled;
  if (windInput.value !== windPreset) windInput.value = windPreset;
  el("online-map-detail").textContent = mapDescription;
  mapPreview.dataset.map = map;
  mapPreview.hidden = !room && !waiting;
  const text = roomText(state);
  if (el("online-state").textContent !== text) el("online-state").textContent = text;
  if (el("online-feedback").textContent !== feedback) el("online-feedback").textContent = feedback;
  el("online-feedback").hidden = !feedback;

  if (room) {
    if (!state.quick && configuring) {
      const link = inviteLink(state.code);
      if (el("online-link").value !== link) el("online-link").value = link;
    }
    renderSeats(teamSize);
  }

  el("online-hud").hidden = !state?.match;
  const clock = el("online-clock");
  clock.hidden = phase !== "playing";
  if (!state?.match) {
    clearOnlineMatch();
    return;
  }
  if (!clock.hidden) {
    const seconds = Math.ceil((state.deadline - Math.max(state.opensAt, state.serverNow)) / 1000);
    clock.textContent = connected ? `${Math.max(0, seconds)}s` : "Nối lại…";
    clock.toggleAttribute("data-urgent", connected && seconds <= 5);
  }
  const yourTurn = state.match.turn === state.side;
  const readyToShoot = phase === "playing" && yourTurn && state.serverNow >= state.opensAt && !disabled && !uncertainShot;
  let hudText = text;
  if (connected && phase === "playing") {
    const turn = yourTurn ? "Lượt của bạn" : teamSize > 1
      ? (state.match.players[state.side].hp ? `Lượt ${seatName(state.match.turn, teamSize)}` : "Đã bị loại") : "Lượt đối thủ";
    const nickname = state.match.profiles?.[state.side]?.nickname;
    hudText = `Bạn · ${seatName(state.side, teamSize)}${nickname ? ` · ${nickname}` : ""} · ${turn}`;
  }
  const turnStatus = el("online-turn");
  if (turnStatus.textContent !== (feedback || hudText)) turnStatus.textContent = feedback || hudText;
  updateOnlineMatch(state.match, {
    id: `${state.code}/${state.round}`, side: state.side, canShoot: readyToShoot,
    move: direction => runAction("move", { direction, round: state.round, turn: state.match.turnNumber, step: state.match.moveStep ?? 0 }),
    send: aim => {
      const shotId = Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, "0")).join("");
      runAction("shot", { ...aim, round: state.round, turn: state.match.turnNumber, shotId });
    },
  });
}

async function request(action, fields) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(globalThis.SKY_PUBLIC_API ?? "/api/sky", {
    method: "POST", headers, body: JSON.stringify({ action, ...fields }),
    signal: AbortSignal.timeout(action === "prepare" && globalThis.SKY_PUBLIC_API ? 65000 : 4000),
  });
  const reply = await response.json();
  if (!response.ok) {
    const error = new Error(reply.error);
    error.status = response.status;
    throw error;
  }
  return reply;
}

function accept(reply) {
  const wasPlaying = state?.phase === "playing";
  const restoring = !state && !reply.token;
  if (reply.token) saveToken(reply.token);
  state = reply.state;
  connected = true;
  const profile = state?.profile ?? state?.seats?.[state.side]?.profile;
  if (profile && (reply.token || restoring || actionPending === "profile")) {
    rememberProfile(profile);
    profileDetails.open = false;
  }
  if (state?.teamSizes) {
    for (const check of quickChecks) check.checked = state.teamSizes.includes(Number(check.value));
    entrySecondary = state.secondary ?? state.seats[state.side].secondary;
  }
  if (restoring && searching(state)) openDialog();
  if (!wasPlaying && state?.phase === "playing" && dialog.open) {
    dialog.close();
    document.getElementById("arena").focus({ preventScroll: true });
  }
}

const connectionError = error => !error.status || error.status >= 500;

function showError(error, action) {
  if (pendingExit) {
    if (error.status === 401) {
      // A lost successful response and an expired seat both mean the exit is complete.
      finishExit(pendingExit);
      return;
    }
    if (connectionError(error)) {
      connected = false;
      return;
    }
    // A quick match may already have started. Keep its seat and recover its snapshot.
    saveExit(null);
  }
  if (error.status === 401) {
    saveToken(null);
    state = null;
    uncertainShot = undefined;
    connected = true;
    feedback = error.message;
    openDialog();
  } else if (!connectionError(error) || (!token && error.status)) {
    feedback = error.message;
  } else {
    connected = false;
    feedback = token ? "" : "Không kết nối được máy chủ. Thử lại.";
  }
}

function recoverShot() {
  if (!uncertainShot) return;
  const { code, fields, retried } = uncertainShot;
  if (state?.shotReceipt === fields.shotId) {
    feedback = "Máy chủ đã nhận phát bắn.";
  } else {
    const sameTurn = state?.phase === "playing" && state.code === code && state.round === fields.round &&
      state.match.turnNumber === fields.turn && state.match.turn === state.side;
    if (sameTurn && !retried) {
      uncertainShot.retried = true;
      runAction("shot", fields);
      return;
    }
    feedback = sameTurn ? "Chưa gửi được phát bắn. Bạn có thể bắn lại." : "Lượt đã qua trong lúc mất kết nối.";
  }
  uncertainShot = undefined;
}

function schedulePoll() {
  if (pageActive && (token || pendingEntry) && !actionPending) timer = setTimeout(poll, 450);
}

function stopPolling() {
  clearTimeout(timer);
  // Discard stale snapshots without aborting the fetch as the page unloads.
  pendingPoll = null;
}

async function poll() {
  if (!pageActive || (!token && !pendingEntry) || actionPending || pendingPoll) return;
  if (pendingEntry) {
    await runAction(pendingEntry.action, pendingEntry.fields);
    return;
  }
  if (pendingExit) {
    await runAction(pendingExit);
    return;
  }
  const current = {};
  pendingPoll = current;
  try {
    const reply = await request("state", {});
    if (pendingPoll === current) {
      accept(reply);
      recoverShot();
    }
  } catch (error) {
    if (pendingPoll === current) showError(error, "state");
  } finally {
    if (pendingPoll === current) {
      pendingPoll = null;
      render();
      schedulePoll();
    }
  }
}

async function runAction(action, fields = {}) {
  if (actionPending || (pendingExit && action !== pendingExit)) return;
  const entering = entryActions.includes(action);
  if (entering && pendingEntry?.cancelRequested) {
    const exit = action === "queue" ? "cancel" : "leave";
    saveEntry(null);
    if (token) return runAction(exit);
    finishExit(exit);
    render();
    return;
  }
  stopPolling();
  if (action === "leave" || action === "cancel") saveExit(action);
  actionPending = action;
  feedback = "";
  render();
  try {
    if (entering && !token) {
      // A lost prepare reply can only leave an idle session, never a room/queue seat.
      // Persist its token before sending the command that actually admits this player.
      accept(await request("prepare", {}));
      if (pendingEntry?.cancelRequested) {
        saveEntry(null);
        saveExit(action === "queue" ? "cancel" : "leave");
        return;
      }
    }
    accept(await request(action, fields));
    if (entering) {
      if (pendingEntry?.cancelRequested) saveExit(action === "queue" ? "cancel" : "leave");
      saveEntry(null);
    }
    if (action === "shot" && uncertainShot) {
      uncertainShot = undefined;
      feedback = "Máy chủ đã nhận phát bắn.";
    }
    if (action === "leave" || action === "cancel") {
      finishExit(action);
    }
  } catch (error) {
    if (action === "shot") {
      if (connectionError(error)) uncertainShot ??= { code: state?.code, fields, retried: false };
      else uncertainShot = undefined;
    }
    showError(error, action);
    if (entering && !connectionError(error)) {
      saveEntry(null);
      saveToken(null);
      state = null;
      connected = true;
    }
  } finally {
    actionPending = null;
    render();
    if (["cancel", "leave"].includes(action) && !token && dialog.open) {
      el(action === "cancel" ? "online-queue" : "online-create").focus({ preventScroll: true });
    }
    if (action === "profile" && !profileDetails.open && !profileDetails.hidden && dialog.open) {
      profileDetails.querySelector("summary").focus({ preventScroll: true });
    }
    schedulePoll();
  }
}

entry.hidden = false;
entry.addEventListener("click", openDialog);
el("online-open-room").addEventListener("click", openDialog);
el("online-close").addEventListener("click", () => dialog.close());
trailInput.addEventListener("change", render);
profileDetails.addEventListener("toggle", render);
el("online-wardrobe").addEventListener("change", render);
nicknameInput.addEventListener("input", () => { el("online-profile-error").hidden = true; });
el("online-profile-form").addEventListener("submit", event => {
  event.preventDefault();
  if (actionPending) return;
  const profile = readProfileFields();
  if (!profile) return;
  if (token) runAction("profile", { profile });
  else {
    rememberProfile(profile);
    profileDetails.open = false;
    profileDetails.querySelector("summary").focus();
    render();
  }
});
secondaryInput.addEventListener("change", () => {
  const secondary = secondaryInput.value;
  if (token) runAction("loadout", { secondary });
  else {
    entrySecondary = secondary;
    render();
  }
});
function enterOnline(action, fields) {
  if (pendingEntry || actionPending || token) return;
  const profile = readProfileFields();
  if (profile) {
    const entryFields = { ...fields, secondary: entrySecondary, profile };
    saveEntry({ action, fields: entryFields });
    runAction(action, entryFields);
  }
}
el("online-create").addEventListener("click", () => enterOnline("create", { teamSize: Number(roomSize.value) }));
el("online-queue").addEventListener("click", () => {
  quickSize.open = false;
  enterOnline("queue", { teamSizes: selectedQuickSizes() });
});
el("online-join").addEventListener("submit", event => {
  event.preventDefault();
  enterOnline("join", { code: el("online-code").value });
});
el("online-ready").addEventListener("click", event => {
  if (event.currentTarget.getAttribute("aria-disabled") !== "true") {
    runAction("ready", { ready: !state.seats[state.side].ready });
  }
});
for (const action of ["swap", "start", "return"]) {
  el(`online-${action}`).addEventListener("click", event => {
    if (event.currentTarget.getAttribute("aria-disabled") !== "true") runAction(action);
  });
}
el("online-leave").addEventListener("click", () => {
  if (pendingEntry) {
    saveEntry({ ...pendingEntry, cancelRequested: true });
    render();
    if (!actionPending) poll();
  } else runAction(searching(state) ? "cancel" : "leave");
});
el("online-copy").addEventListener("click", async () => {
  const link = el("online-link");
  try {
    await navigator.clipboard.writeText(link.value);
    feedback = "Đã sao chép link mời.";
  } catch {
    link.focus();
    link.select();
    feedback = "Link mời đã được chọn để sao chép.";
  }
  render();
});

window.addEventListener("pagehide", () => {
  pageActive = false;
  stopPolling();
});
window.addEventListener("pageshow", event => {
  if (event.persisted) {
    pageActive = true;
    schedulePoll();
  }
});

const invited = new URL(location.href).searchParams.get("room");
if (/^[0-9a-f]{6}$/i.test(invited ?? "")) {
  el("online-code").value = invited.toUpperCase();
  openDialog();
}
render();
if (pendingExit || pendingEntry) openDialog();
if (token || pendingEntry) poll();
