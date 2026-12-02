import { DEFAULT_MAP, MAPS, getMap } from "./engine.mjs";

const COUNTDOWN_SECONDS = 3;

export function populateMapSelect(select) {
  select.replaceChildren(...Object.entries(MAPS).map(([id, { name }]) => {
    const option = select.ownerDocument.createElement("option");
    option.value = id;
    option.textContent = name;
    return option;
  }));
}

export function mountLocalRoom(dialog, onStart, onStartBot) {
  const renderPlayer = [...dialog.querySelectorAll("[data-room-player]")];
  const readyButtons = [...dialog.querySelectorAll("[data-room-ready]")];
  const start = dialog.querySelector("#room-start");
  const status = dialog.querySelector("#room-status");
  const content = dialog.querySelector(".room-content");
  const mapSelect = dialog.querySelector("#room-map");
  const mapDetail = dialog.querySelector("#room-map-detail");
  const mapPreview = dialog.querySelector(".room-map-preview");
  populateMapSelect(mapSelect);
  const players = [1, 2];
  const ready = [false, false];
  let map = DEFAULT_MAP;
  let remaining = 0;
  let timer;
  let opener;

  function render() {
    mapSelect.value = map;
    mapDetail.textContent = getMap(map).description;
    mapPreview.dataset.map = map;
    for (const [side, player] of players.entries()) {
      renderPlayer[side].textContent = player === 1 ? "Người chơi 1 · Chủ phòng" : "Người chơi 2";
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
  mapSelect.addEventListener("change", () => {
    if (!dialog.open || !Object.hasOwn(MAPS, mapSelect.value) || mapSelect.value === map) return;
    stopCountdown();
    map = mapSelect.value;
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
      onStart([...players], map);
    }, 1000);
  });
  dialog.querySelector("#bot-start").addEventListener("click", () => {
    if (!dialog.open) return;
    const level = dialog.querySelector("#bot-level").value;
    closeForMatch();
    onStartBot(level, map);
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
