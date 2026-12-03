import { DEFAULT_MAP, MAPS, getMap, DEFAULT_SECONDARY, SECONDARY_WEAPONS, WEAPONS, DEFAULT_WIND_PRESET, WIND_PRESETS } from "./engine.mjs";

const COUNTDOWN_SECONDS = 3;
const BOT_SECONDARY = { ravine: "dart", pier: "bolt" };

export function populateMapSelect(select) {
  select.replaceChildren(...Object.entries(MAPS).map(([id, { name }]) => {
    const option = select.ownerDocument.createElement("option");
    option.value = id;
    option.textContent = name;
    return option;
  }));
}

export function populateSecondarySelect(select) {
  select.replaceChildren(...SECONDARY_WEAPONS.map(id => {
    const option = select.ownerDocument.createElement("option");
    option.value = id;
    option.textContent = WEAPONS[id].name;
    return option;
  }));
}

export function populateWindSelect(select) {
  select.replaceChildren(...Object.entries(WIND_PRESETS).map(([id, name]) => {
    const option = select.ownerDocument.createElement("option");
    option.value = id;
    option.textContent = name;
    return option;
  }));
}

export function mountLocalRoom(dialog, onStart, onStartBot) {
  const renderPlayer = [...dialog.querySelectorAll("[data-room-player]")];
  const secondarySelects = [...dialog.querySelectorAll("[data-room-secondary]")];
  const secondaryDetails = [...dialog.querySelectorAll("[data-room-secondary-detail]")];
  const readyButtons = [...dialog.querySelectorAll("[data-room-ready]")];
  const start = dialog.querySelector("#room-start");
  const status = dialog.querySelector("#room-status");
  const content = dialog.querySelector(".room-content");
  const mapSelect = dialog.querySelector("#room-map");
  const mapDetail = dialog.querySelector("#room-map-detail");
  const windSelect = dialog.querySelector("#room-wind");
  const mapPreview = dialog.querySelector(".room-map-preview");
  const botWeapon = dialog.querySelector("#bot-weapon");
  populateMapSelect(mapSelect);
  populateWindSelect(windSelect);
  secondarySelects.forEach(populateSecondarySelect);
  const players = [1, 2];
  const ready = [false, false];
  const secondaries = [DEFAULT_SECONDARY, DEFAULT_SECONDARY];
  let map = DEFAULT_MAP;
  let windPreset = DEFAULT_WIND_PRESET;
  let remaining = 0;
  let timer;
  let opener;

  function render() {
    mapSelect.value = map;
    windSelect.value = windPreset;
    mapDetail.textContent = getMap(map).description;
    mapPreview.dataset.map = map;
    botWeapon.textContent = `Bot Mây dùng ${WEAPONS[BOT_SECONDARY[map] ?? DEFAULT_SECONDARY].name}.`;
    for (const [side, player] of players.entries()) {
      renderPlayer[side].textContent = `Người chơi ${player}`;
      const select = secondarySelects[side];
      select.value = secondaries[player - 1];
      secondaryDetails[side].textContent = WEAPONS[select.value].roleHint;
      readyButtons[side].setAttribute("aria-label", `Người chơi ${player} sẵn sàng`);
      readyButtons[side].setAttribute("aria-pressed", String(ready[side]));
    }
    const count = Number(ready[0]) + Number(ready[1]);
    dialog.toggleAttribute("data-countdown", remaining > 0);
    start.setAttribute("aria-disabled", String(count !== players.length || remaining > 0));
    const message = remaining > 0 ? `Vào trận sau ${remaining} giây.` : `${count}/2 người đã sẵn sàng.`;
    if (status.textContent !== message) status.textContent = message;
  }

  function stopCountdown() {
    if (timer !== undefined) clearInterval(timer);
    timer = undefined;
    remaining = 0;
  }

  function closeForMatch() {
    stopCountdown();
    opener = undefined;
    dialog.close();
  }

  for (const [side, button] of readyButtons.entries()) {
    button.addEventListener("click", () => {
      stopCountdown();
      ready[side] = !ready[side];
      render();
    });
  }
  for (const [side, select] of secondarySelects.entries()) {
    select.addEventListener("change", () => {
      const player = players[side] - 1;
      if (!dialog.open || !SECONDARY_WEAPONS.includes(select.value) || select.value === secondaries[player]) return;
      stopCountdown();
      secondaries[player] = select.value;
      ready[side] = false;
      render();
    });
  }
  mapSelect.addEventListener("change", () => {
    if (!dialog.open || !Object.hasOwn(MAPS, mapSelect.value) || mapSelect.value === map) return;
    stopCountdown();
    map = mapSelect.value;
    ready.fill(false);
    render();
  });
  windSelect.addEventListener("change", () => {
    if (!dialog.open || !Object.hasOwn(WIND_PRESETS, windSelect.value) || windSelect.value === windPreset) return;
    stopCountdown();
    windPreset = windSelect.value;
    ready.fill(false);
    render();
  });
  dialog.querySelector("#room-swap").addEventListener("click", () => {
    stopCountdown();
    players.reverse();
    ready.fill(false);
    render();
  });
  start.addEventListener("click", () => {
    if (!dialog.open || remaining > 0 || !ready.every(Boolean)) return;
    remaining = COUNTDOWN_SECONDS;
    render();
    timer = setInterval(() => {
      if (!dialog.open) {
        stopCountdown();
        return;
      }
      remaining -= 1;
      if (remaining > 0) {
        render();
        return;
      }
      closeForMatch();
      onStart([...players], map, players.map(player => secondaries[player - 1]), windPreset);
    }, 1000);
  });
  dialog.querySelector("#bot-start").addEventListener("click", () => {
    if (!dialog.open) return;
    const level = dialog.querySelector("#bot-level").value;
    closeForMatch();
    onStartBot(level, map, [secondaries[players[0] - 1], BOT_SECONDARY[map] ?? DEFAULT_SECONDARY], windPreset);
  });
  dialog.querySelector("#room-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    stopCountdown();
    opener?.focus({ preventScroll: true });
    opener = undefined;
  });

  return function openRoom(trigger) {
    if (dialog.open) return;
    opener = trigger;
    ready.fill(false);
    stopCountdown();
    render();
    dialog.showModal();
    content.scrollTop = 0;
  };
}
