import { randomBytes } from "node:crypto";
import { DEFAULT_MAP, MAPS, DEFAULT_SECONDARY, SECONDARY_WEAPONS, createMatch, expireLocalTurn, fire, forfeitTeamSeat, teamFor } from "./engine.mjs";

const COUNTDOWN_MS = 3_000;
const TURN_MS = 18_000;
const TEAM_TURN_MS = 15_000;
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

const turnDuration = room => room.teamSize === 2 ? TEAM_TURN_MS : TURN_MS;

export function createOnlineService(now = Date.now) {
  const rooms = new Map();
  const sessions = new Map();
  const queue = new Set();
  let playerSequence = 0;

  function makePlayer(secondary) {
    if (sessions.size >= ROOM_LIMIT * 4) throw new OnlineError(503, "Máy chủ thử nghiệm đã đầy.");
    const player = { token: randomBytes(24).toString("hex"), room: null, ready: false,
      seen: now(), secondary, joinOrder: playerSequence++ };
    sessions.set(player.token, player);
    return player;
  }

  function makeRoom(player, { quick = false, teamSize = 1 } = {}) {
    if (rooms.size >= ROOM_LIMIT) throw new OnlineError(503, "Máy chủ thử nghiệm đã đầy.");
    let code;
    do {
      code = randomBytes(3).toString("hex").toUpperCase();
    } while (rooms.has(code));
    const room = {
      code, quick, teamSize, owner: player, seats: Array(teamSize * 2).fill(null), phase: "lobby", map: DEFAULT_MAP,
      startsAt: null, opensAt: null, deadline: null, round: 0, match: null, result: null,
    };
    room.seats[0] = player;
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
    room.match = createMatch("local", { map: room.map, loadout, teamSize: room.teamSize, opener: (room.round - 1) % 2 });
    room.startsAt = null;
    room.phase = "playing";
    room.opensAt = time;
    room.deadline = time + turnDuration(room);
  }

  function finish(room, reason) {
    room.phase = "finished";
    room.result = reason;
    room.opensAt = room.deadline = null;
  }

  function remove(player, time) {
    sessions.delete(player.token);
    queue.delete(player);
    const room = player.room;
    if (!room) return;

    const side = room.seats.indexOf(player);
    room.seats[side] = null;
    if (room.owner === player) room.owner = room.seats.reduce((first, seat) =>
      seat && (!first || seat.joinOrder < first.joinOrder) ? seat : first, null);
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
      const turn = room.match.turnNumber;
      room.match = room.teamSize === 2 ? forfeitTeamSeat(room.match, side) :
        { ...room.match, turn: 1 - side, winner: 1 - side, lastShot: null };
      if (room.match.winner !== null) finish(room, "forfeit");
      else if (room.match.turnNumber !== turn) {
        room.opensAt = Math.max(time, room.opensAt);
        room.deadline = room.opensAt + turnDuration(room);
      }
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
    const room = makeRoom(first, { quick: true });
    room.seats[1] = second;
    second.room = room;
    first.ready = second.ready = true;
    queue.delete(first);
    queue.delete(second);
    beginCountdown(room, time);
  }

  function tick(time = now()) {
    for (const player of sessions.values()) {
      if (time - player.seen >= GRACE_MS) remove(player, time);
    }
    for (const room of rooms.values()) {
      if (room.phase === "countdown" && !room.seats.every(player => connected(player, time))) {
        openLobby(room);
      }
      if (room.phase === "countdown" && time >= room.startsAt) beginMatch(room, time);
      if (room.phase === "playing" && time >= room.deadline) {
        room.match = expireLocalTurn(room.match);
        room.opensAt = time;
        room.deadline = time + turnDuration(room);
      }
    }
  }

  function view(player, time) {
    const room = player.room;
    if (!room) return { phase: "queue", serverNow: time };
    return {
      phase: room.phase, serverNow: time, code: room.code, quick: room.quick, teamSize: room.teamSize,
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
    const teamSize = action === "create" ? body.teamSize ?? 1 : 1;
    if (teamSize !== 1 && teamSize !== 2) throw new OnlineError(400, "Chọn phòng 1v1 hoặc 2v2.");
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
      makeRoom(player, { teamSize });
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
      remove(player, time);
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
      if (typeof body.map !== "string" || !Object.hasOwn(MAPS, body.map) ||
          (room.teamSize === 2 && body.map !== DEFAULT_MAP)) {
        throw new OnlineError(400, "Bản đồ không hợp lệ.");
      }
      if (body.map !== room.map) {
        room.map = body.map;
        openLobby(room);
      }
    } else if (beforeMatch && action === "swap") {
      const side = room.seats.indexOf(player);
      const destination = room.seats.findIndex((guest, seat) => !guest && teamFor(seat) !== teamFor(side));
      if (room.teamSize === 2 && destination >= 0) {
        room.seats[destination] = player;
        room.seats[side] = null;
      } else if (room.teamSize === 1 && room.owner === player && room.seats.every(Boolean)) {
        room.seats.reverse();
      } else throw new OnlineError(409, "Không có ghế để đổi đội lúc này.");
      openLobby(room);
    } else if (action === "start" && room.phase === "lobby" && room.owner === player) {
      if (!room.seats.every(guest => guest?.ready && connected(guest, time))) {
        throw new OnlineError(409, `Cần đủ ${room.seats.length} người đang kết nối và sẵn sàng.`);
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
        room.deadline = room.opensAt + turnDuration(room);
      }
    } else {
      throw new OnlineError(409, "Thao tác này hiện chưa thực hiện được.");
    }
    return { state: view(player, time) };
  }

  return { command, tick };
}
