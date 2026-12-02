import { randomBytes } from "node:crypto";
import { DEFAULT_MAP, MAPS, DEFAULT_SECONDARY, SECONDARY_WEAPONS, createMatch, expireLocalTurn, fire } from "./engine.mjs";

const COUNTDOWN_MS = 3_000;
const TURN_MS = 18_000;
const FLIGHT_MS = 750;
const CONNECTED_MS = 3_000;
const GRACE_MS = 30_000;
const ROOM_LIMIT = 128;

export class OnlineError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function checkSecondary(secondary) {
  if (!SECONDARY_WEAPONS.includes(secondary)) throw new OnlineError(400, "Vũ khí phụ không hợp lệ.");
}

export function createOnlineService(now = Date.now) {
  const rooms = new Map();
  const sessions = new Map();
  const queue = new Set();

  function makePlayer(secondary) {
    if (sessions.size >= ROOM_LIMIT * 2) throw new OnlineError(503, "Máy chủ thử nghiệm đã đầy.");
    const player = { token: randomBytes(24).toString("hex"), room: null, ready: false, seen: now(), secondary };
    sessions.set(player.token, player);
    return player;
  }

  function makeRoom(player, quick = false) {
    if (rooms.size >= ROOM_LIMIT) throw new OnlineError(503, "Máy chủ thử nghiệm đã đầy.");
    let code;
    do {
      code = randomBytes(3).toString("hex").toUpperCase();
    } while (rooms.has(code));
    const room = {
      code, quick, owner: player, seats: [player, null], phase: "lobby", map: DEFAULT_MAP,
      startsAt: null, opensAt: null, deadline: null, round: 0, match: null, result: null,
    };
    player.room = room;
    rooms.set(code, room);
    return room;
  }

  function openLobby(room, resetReady = true) {
    room.phase = "lobby";
    room.startsAt = room.opensAt = room.deadline = null;
    room.match = room.result = null;
    if (resetReady) for (const player of room.seats) if (player) player.ready = false;
  }

  function beginCountdown(room, time) {
    room.phase = "countdown";
    room.startsAt = time + COUNTDOWN_MS;
  }

  function beginMatch(room, time) {
    room.round += 1;
    const loadout = room.seats.map(player => player.secondary);
    room.match = { ...createMatch("local", { map: room.map, loadout }), turn: (room.round - 1) % 2 };
    room.startsAt = null;
    room.phase = "playing";
    room.opensAt = time;
    room.deadline = time + TURN_MS;
  }

  function finish(room, reason) {
    room.phase = "finished";
    room.result = reason;
    room.opensAt = room.deadline = null;
  }

  function remove(player) {
    sessions.delete(player.token);
    queue.delete(player);
    const room = player.room;
    if (!room) return;

    const side = room.seats.indexOf(player);
    room.seats[side] = null;
    if (room.owner === player) room.owner = room.seats[1 - side];
    if (!room.owner) {
      rooms.delete(room.code);
      return;
    }
    if (room.quick && room.round === 0) {
      rooms.delete(room.code);
      room.owner.room = null;
      room.owner.ready = false;
      queue.add(room.owner);
      return;
    }
    if (room.phase === "playing") {
      // A leaving player forfeits. The surviving seat can return and invite again.
      room.match = { ...room.match, turn: 1 - side, winner: 1 - side, lastShot: null };
      finish(room, "forfeit");
    } else if (room.phase !== "finished") {
      openLobby(room);
    }
  }

  function connected(player, time) {
    return player !== null && time - player.seen < CONNECTED_MS;
  }

  function pairQueue(time) {
    if (rooms.size >= ROOM_LIMIT) return;
    const pair = [];
    for (const player of queue) {
      if (connected(player, time)) pair.push(player);
      if (pair.length === 2) break;
    }
    const [first, second] = pair;
    if (!second) return;
    const room = makeRoom(first, true);
    room.seats[1] = second;
    second.room = room;
    first.ready = second.ready = true;
    queue.delete(first);
    queue.delete(second);
    beginCountdown(room, time);
  }

  function tick(time = now()) {
    for (const player of sessions.values()) {
      if (time - player.seen >= GRACE_MS) remove(player);
    }
    for (const room of rooms.values()) {
      if (room.phase === "countdown" && !room.seats.every(player => connected(player, time))) {
        openLobby(room);
      }
      if (room.phase === "countdown" && time >= room.startsAt) beginMatch(room, time);
      if (room.phase === "playing" && time >= room.deadline) {
        room.match = expireLocalTurn(room.match);
        room.opensAt = time;
        room.deadline = time + TURN_MS;
      }
    }
  }

  function view(player, time) {
    const room = player.room;
    if (!room) return { phase: "queue", serverNow: time };
    return {
      phase: room.phase, serverNow: time, code: room.code, quick: room.quick,
      role: room.owner === player ? "host" : "guest", side: room.seats.indexOf(player),
      seats: room.seats.map(guest => guest && ({
        host: room.owner === guest, ready: guest.ready, connected: connected(guest, time), secondary: guest.secondary,
      })),
      startsAt: room.startsAt, opensAt: room.opensAt, deadline: room.deadline,
      round: room.round, map: room.map, match: room.match, result: room.result,
    };
  }

  function join(action, body, time) {
    if (action === "create" && rooms.size >= ROOM_LIMIT) throw new OnlineError(503, "Máy chủ thử nghiệm đã đầy.");
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const room = action === "join" ? rooms.get(code) : null;
    if (action === "join" && (!room || room.quick)) throw new OnlineError(404, "Mã phòng không tồn tại.");
    if (room && (room.phase !== "lobby" || room.seats.every(Boolean))) {
      throw new OnlineError(409, "Phòng đã đủ người hoặc đang đấu.");
    }

    const { secondary = DEFAULT_SECONDARY } = body;
    checkSecondary(secondary);
    const player = makePlayer(secondary);
    if (action === "queue") {
      queue.add(player);
      pairQueue(time);
    } else if (room) {
      room.seats[room.seats.indexOf(null)] = player;
      player.room = room;
      openLobby(room);
    } else {
      makeRoom(player);
    }
    return { token: player.token, state: view(player, time) };
  }

  function command(body, token) {
    const time = now();
    tick(time);
    const { action } = body;
    if (!token && ["create", "join", "queue"].includes(action)) return join(action, body, time);
    const player = sessions.get(token);
    if (!player) throw new OnlineError(401, "Phiên đã hết. Hãy vào phòng lại.");
    player.seen = time;
    const room = player.room;
    if (action === "leave") {
      remove(player);
      return { state: null };
    }
    if (action === "state") {
      if (!room) pairQueue(time);
      return { state: view(player, time) };
    }
    if (!room) throw new OnlineError(409, "Đang chờ đối thủ.");

    const beforeMatch = room.phase === "lobby" || room.phase === "countdown";
    if (beforeMatch && action === "ready" && typeof body.ready === "boolean") {
      if (room.phase === "countdown" && !body.ready) openLobby(room);
      player.ready = body.ready;
    } else if (beforeMatch && action === "loadout" && !(room.quick && room.phase === "countdown")) {
      checkSecondary(body.secondary);
      if (body.secondary !== player.secondary) {
        player.secondary = body.secondary;
        player.ready = false;
        if (room.phase === "countdown") openLobby(room, false);
      }
    } else if (beforeMatch && action === "map" && room.owner === player && !room.quick) {
      if (typeof body.map !== "string" || !Object.hasOwn(MAPS, body.map)) {
        throw new OnlineError(400, "Bản đồ không hợp lệ.");
      }
      if (body.map !== room.map) {
        room.map = body.map;
        openLobby(room);
      }
    } else if (beforeMatch && action === "swap" && room.owner === player && room.seats.every(Boolean)) {
      room.seats.reverse();
      openLobby(room);
    } else if (action === "start" && room.phase === "lobby" && room.owner === player) {
      if (!room.seats.every(guest => guest?.ready && connected(guest, time))) {
        throw new OnlineError(409, "Cần hai người đang kết nối và sẵn sàng.");
      }
      beginCountdown(room, time);
    } else if (action === "return" && room.phase === "finished") {
      openLobby(room);
    } else if (action === "shot" && room.phase === "playing") {
      if (body.round !== room.round || body.turn !== room.match.turnNumber ||
          room.seats[room.match.turn] !== player || time < room.opensAt) {
        throw new OnlineError(409, "Lượt bắn đã đổi hoặc chưa tới lượt của bạn.");
      }
      const next = fire(room.match, {
        angle: body.angle, power: body.power, turnNumber: body.turn, tactic: body.tactic, weapon: body.weapon,
      });
      if (next === room.match) throw new OnlineError(400, "Góc, lực bắn, hiệu ứng hoặc vũ khí không hợp lệ.");
      room.match = next;
      if (next.winner !== null) finish(room, "hit");
      else {
        room.opensAt = time + FLIGHT_MS;
        room.deadline = room.opensAt + TURN_MS;
      }
    } else {
      throw new OnlineError(409, "Thao tác này hiện chưa thực hiện được.");
    }
    return { state: view(player, time) };
  }

  return { command, tick };
}
