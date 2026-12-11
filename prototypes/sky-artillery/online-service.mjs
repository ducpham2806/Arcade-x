import { randomBytes } from "node:crypto";
import { DEFAULT_MAP, MAPS, DEFAULT_SECONDARY, DEFAULT_WIND_PRESET, WIND_PRESETS, ONLINE_TEAM_SIZES, SECONDARY_WEAPONS, createMatch, movePlayer, expireLocalTurn, fire, forfeitTeamSeat, isMatchOver, normalizeMatchProfile, sameMatchProfile, teamFor } from "./engine.mjs";

const COUNTDOWN_MS = 3_000;
const TURN_MS = Object.freeze([0, 18_000, 15_000, 12_000, 12_000]);
const FLIGHT_MS = 750;
const CONNECTED_MS = 3_000;
const GRACE_MS = 30_000;
const ROOM_LIMIT = 128;
const QUICK_TEAM_SIZES = ONLINE_TEAM_SIZES.toReversed(); // Prefer the larger group on an equal wait.

export class OnlineError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function checkSecondary(secondary) {
  if (!SECONDARY_WEAPONS.includes(secondary)) throw new OnlineError(400, "Vũ khí phụ không hợp lệ.");
}

function checkProfile(value) {
  const profile = normalizeMatchProfile(value);
  if (!profile) throw new OnlineError(400, "Hồ sơ trận không hợp lệ.");
  return Object.freeze(profile);
}

const turnDuration = room => TURN_MS[room.teamSize];
const quickCountdown = room => room?.quick && room.round === 0 && room.phase === "countdown";

export function createOnlineService(now = Date.now) {
  const rooms = new Map();
  const sessions = new Map();
  const queue = new Set();
  let playerSequence = 0;

  function makePlayer(secondary, profile) {
    if (sessions.size >= ROOM_LIMIT * ONLINE_TEAM_SIZES.at(-1) * 2) throw new OnlineError(503, "Máy chủ thử nghiệm đã đầy.");
    const player = { token: randomBytes(24).toString("hex"), room: null, ready: false,
      seen: now(), secondary, profile };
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
      startsAt: null, opensAt: null, deadline: null, round: 0, match: null, result: null, windPreset: DEFAULT_WIND_PRESET,
    };
    room.seats[0] = player;
    player.room = room;
    rooms.set(code, room);
    return room;
  }

  function openLobby(room, resetReady = true) {
    room.phase = "lobby";
    room.startsAt = room.opensAt = room.deadline = null;
    room.match = room.result = room.summary = null;
    if (resetReady) for (const player of room.seats) if (player) player.ready = false;
  }

  function resizeRoom(room, teamSize) {
    if (!ONLINE_TEAM_SIZES.includes(teamSize)) throw new OnlineError(400, "Chọn cỡ phòng từ 1v1 đến 4v4.");
    if (teamSize === room.teamSize) return;
    const teams = [0, 1].map(team => room.seats.filter((player, seat) => player && teamFor(seat) === team));
    if (teams.some(team => team.length > teamSize)) {
      throw new OnlineError(409, "Một đội có nhiều người hơn cỡ mới. Hãy chuyển đội hoặc để người chơi rời ghế trước.");
    }
    const capacity = teamSize * 2;
    room.seats = teamSize > room.teamSize ? [...room.seats, ...Array(capacity - room.seats.length).fill(null)] :
      Array.from({ length: capacity }, (_, seat) => teams[teamFor(seat)][Math.floor(seat / 2)] ?? null);
    room.teamSize = teamSize;
    openLobby(room);
  }

  function beginCountdown(room, time) {
    room.phase = "countdown";
    room.startsAt = time + COUNTDOWN_MS;
  }

  function beginMatch(room, time) {
    room.round += 1;
    const loadout = room.seats.map(player => player.secondary);
    room.match = {
      ...createMatch("local", {
        map: room.map, loadout, teamSize: room.teamSize, opener: (room.round - 1) % 2, windPreset: room.windPreset,
      }),
      profiles: room.seats.map(player => player.profile),
    };
    room.startedAt = time;
    room.stats = room.seats.map(() => ({ shots: 0, damage: 0, knockouts: 0 }));
    room.summary = null;
    room.startsAt = null;
    room.phase = "playing";
    room.opensAt = time;
    room.deadline = time + turnDuration(room);
  }

  function finish(room, reason, time) {
    room.summary = { elapsedMs: Math.max(0, time - room.startedAt), players: room.stats.map(stats => ({ ...stats })) };
    room.phase = "finished";
    room.result = room.match.roundLimitReached ? "roundLimit" : reason;
    room.opensAt = room.deadline = null;
  }

  function enqueue(player) {
    player.room = null;
    player.ready = false;
    queue.add(player);
  }

  function requeueRoom(room) {
    rooms.delete(room.code);
    for (const player of room.seats) if (player) enqueue(player);
  }

  function vacate(room, player) {
    const side = room.seats.indexOf(player);
    room.seats[side] = null;
    player.room = null;
    if (room.owner === player) room.owner = room.seats.reduce((first, seat) =>
      seat && (!first || seat.joinOrder < first.joinOrder) ? seat : first, null);
    if (!room.owner) rooms.delete(room.code);
    return side;
  }

  function remove(player, time) {
    sessions.delete(player.token);
    queue.delete(player);
    const room = player.room;
    if (!room) return;

    const side = vacate(room, player);
    if (!room.owner) return;
    if (room.quick && (room.phase === "lobby" || room.phase === "countdown")) {
      requeueRoom(room);
      return;
    }
    if (room.phase === "playing") {
      const turn = room.match.turnNumber;
      room.match = room.teamSize > 1 ? forfeitTeamSeat(room.match, side) :
        { ...room.match, turn: 1 - side, winner: 1 - side, lastShot: null };
      if (isMatchOver(room.match)) finish(room, "forfeit", time);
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

  function findQuickGroup(waiting) {
    let best;
    for (const teamSize of QUICK_TEAM_SIZES) {
      const seats = waiting.filter(player => player.teamSizes.includes(teamSize)).slice(0, teamSize * 2);
      if (seats.length === teamSize * 2 && (!best || seats[0].joinOrder < best.seats[0].joinOrder)) {
        best = { teamSize, seats };
      }
    }
    return best;
  }

  function matchQueue(time) {
    if (queue.size < 2 || rooms.size >= ROOM_LIMIT) return;
    let waiting = [...queue].filter(player => connected(player, time)).sort((a, b) => a.joinOrder - b.joinOrder);
    while (waiting.length >= 2 && rooms.size < ROOM_LIMIT) {
      const group = findQuickGroup(waiting);
      if (!group) break;
      const room = makeRoom(group.seats[0], { quick: true, teamSize: group.teamSize });
      room.seats = group.seats;
      for (const player of room.seats) {
        player.room = room;
        player.ready = true;
        queue.delete(player);
      }
      beginCountdown(room, time);
      waiting = waiting.filter(player => queue.has(player));
    }
  }

  function tick(time = now()) {
    for (const player of sessions.values()) {
      if (time - player.seen >= GRACE_MS) remove(player, time);
    }
    for (const room of rooms.values()) {
      if (room.phase === "countdown" && !room.seats.every(player => connected(player, time))) {
        if (quickCountdown(room)) {
          requeueRoom(room);
          continue;
        }
        openLobby(room);
      }
      if (room.phase === "countdown" && time >= room.startsAt) beginMatch(room, time);
      if (room.phase === "playing" && time >= room.deadline) {
        room.match = expireLocalTurn(room.match);
        if (isMatchOver(room.match)) finish(room, "timeout", time);
        else {
          room.opensAt = time;
          room.deadline = time + turnDuration(room);
        }
      }
    }
    matchQueue(time);
  }

  function view(player, time) {
    const room = player.room;
    if (!room) {
      if (!queue.has(player)) return null; // Prepared session has not taken a seat yet.
      const waiting = [...queue].filter(other => connected(other, time));
      const search = player.teamSizes.map(teamSize => ({
        teamSize, connected: Math.min(teamSize * 2, waiting.filter(other => other.teamSizes.includes(teamSize)).length),
      }));
      return { phase: "queue", serverNow: time, teamSizes: player.teamSizes, search, secondary: player.secondary, profile: player.profile };
    }
    return {
      phase: room.phase, serverNow: time, code: room.code, quick: room.quick, teamSize: room.teamSize,
      role: room.owner === player ? "host" : "guest", side: room.seats.indexOf(player),
      seats: room.seats.map(guest => guest && ({
        host: room.owner === guest, ready: guest.ready, connected: connected(guest, time), secondary: guest.secondary,
        profile: guest.profile,
      })),
      startsAt: room.startsAt, opensAt: room.opensAt, deadline: room.deadline,
      round: room.round, map: room.map, match: room.match, summary: room.summary ?? null, result: room.result, windPreset: room.windPreset,
      ...(player.shotReceipt?.code === room.code && player.shotReceipt.round === room.round ?
        { shotReceipt: player.shotReceipt.id } : {}),
      ...(room.quick ? { teamSizes: player.teamSizes } : {}),
    };
  }

  function join(action, body, time, existingPlayer) {
    const profile = checkProfile(body.profile);
    const { secondary = DEFAULT_SECONDARY } = body;
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const key = JSON.stringify([action, action === "join" ? code : null,
      action === "create" ? body.teamSize ?? 1 : null,
      action === "queue" ? body.teamSizes ?? [1] : null, secondary, profile]);
    if (existingPlayer?.admission) {
      if (existingPlayer.admission !== key) throw new OnlineError(409, "Phiên đã nhận một yêu cầu vào trận khác.");
      return { token: existingPlayer.token, state: view(existingPlayer, time) };
    }
    if (action === "create" && rooms.size >= ROOM_LIMIT) throw new OnlineError(503, "Máy chủ thử nghiệm đã đầy.");
    const room = action === "join" ? rooms.get(code) : null;
    if (action === "join" && (!room || room.quick)) throw new OnlineError(404, "Mã phòng không tồn tại.");
    if (room && (room.phase !== "lobby" || room.seats.every(Boolean))) {
      throw new OnlineError(409, "Phòng đã đủ người hoặc đang đấu.");
    }

    const teamSize = action === "create" ? body.teamSize ?? 1 : 1;
    if (!ONLINE_TEAM_SIZES.includes(teamSize)) throw new OnlineError(400, "Chọn cỡ phòng từ 1v1 đến 4v4.");
    checkSecondary(secondary);
    const teamSizes = body.teamSizes === undefined ? [1] : body.teamSizes;
    if (action === "queue" && (!Array.isArray(teamSizes) || !teamSizes.length ||
        teamSizes.length !== new Set(teamSizes).size || ![...teamSizes].every(size => QUICK_TEAM_SIZES.includes(size)))) {
      throw new OnlineError(400, "Chọn cỡ ghép nhanh từ 1v1 đến 4v4.");
    }
    const player = existingPlayer ?? makePlayer(secondary, profile);
    player.secondary = secondary;
    player.profile = profile;
    player.joinOrder = playerSequence++;
    player.admission = key;
    if (action === "queue") {
      player.teamSizes = [...teamSizes];
      enqueue(player);
      matchQueue(time);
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
    if (!token && action === "prepare") {
      const player = makePlayer(DEFAULT_SECONDARY, checkProfile());
      return { token: player.token, state: null };
    }
    if (!token && ["create", "join", "queue"].includes(action)) return join(action, body, time);
    const player = sessions.get(token);
    if (!player) throw new OnlineError(401, "Phiên đã hết. Hãy vào phòng lại.");
    player.seen = time;
    if (["create", "join", "queue"].includes(action)) return join(action, body, time, player);
    const room = player.room;
    if (action === "cancel" || action === "leave") {
      if (action === "cancel" && room && !quickCountdown(room)) throw new OnlineError(409, "Trận đã bắt đầu.");
      remove(player, time);
      matchQueue(time);
      return { state: null };
    }
    if (action === "state") {
      if (!room) matchQueue(time);
      return { state: view(player, time) };
    }
    if (!room) throw new OnlineError(409, "Đang chờ đối thủ.");

    if (action === "shot" && body.shotId !== undefined) {
      if (typeof body.shotId !== "string" || !/^[a-f0-9]{16}$/.test(body.shotId)) {
        throw new OnlineError(400, "Mã phát bắn không hợp lệ.");
      }
      const receipt = player.shotReceipt;
      if (receipt?.id === body.shotId && receipt.code === room.code && receipt.round === room.round) {
        if (body.round !== room.round || body.turn !== receipt.turn) {
          throw new OnlineError(409, "Mã phát bắn thuộc lượt khác.");
        }
        return { state: view(player, time) };
      }
    }

    const beforeMatch = room.phase === "lobby" || (room.phase === "countdown" && !quickCountdown(room));
    if (beforeMatch && action === "ready" && typeof body.ready === "boolean") {
      if (room.phase === "countdown" && !body.ready) openLobby(room);
      player.ready = body.ready;
    } else if (beforeMatch && action === "profile") {
      if (body.profile === undefined) throw new OnlineError(400, "Thiếu hồ sơ trận.");
      const profile = checkProfile(body.profile);
      if (!sameMatchProfile(profile, player.profile)) {
        player.profile = profile;
        player.ready = false;
        if (room.phase === "countdown") openLobby(room, false);
      }
    } else if (beforeMatch && action === "loadout" && !(room.quick && room.phase === "countdown")) {
      checkSecondary(body.secondary);
      if (body.secondary !== player.secondary) {
        player.secondary = body.secondary;
        player.ready = false;
        if (room.phase === "countdown") openLobby(room, false);
      }
    } else if (beforeMatch && action === "size" && room.owner === player && !room.quick) {
      resizeRoom(room, body.teamSize);
    } else if (beforeMatch && action === "map" && room.owner === player && !room.quick) {
      if (typeof body.map !== "string" || !Object.hasOwn(MAPS, body.map)) {
        throw new OnlineError(400, "Bản đồ không hợp lệ.");
      }
      if (body.map !== room.map) {
        room.map = body.map;
        openLobby(room);
      }
    } else if (beforeMatch && action === "wind" && room.owner === player && !room.quick) {
      if (typeof body.windPreset !== "string" || !Object.hasOwn(WIND_PRESETS, body.windPreset)) {
        throw new OnlineError(400, "Gió ngang không hợp lệ.");
      }
      if (body.windPreset !== room.windPreset) {
        room.windPreset = body.windPreset;
        openLobby(room);
      }
    } else if (beforeMatch && action === "swap") {
      const side = room.seats.indexOf(player);
      const destination = room.seats.findIndex((guest, seat) => !guest && teamFor(seat) !== teamFor(side));
      if (room.teamSize > 1 && destination >= 0) {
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
      if (room.quick && room.seats.some(seat => !seat)) {
        vacate(room, player);
        enqueue(player);
        matchQueue(time);
      } else {
        openLobby(room);
      }
    } else if (action === "move" && room.phase === "playing") {
      if (body.round !== room.round || body.turn !== room.match.turnNumber ||
          room.seats[room.match.turn] !== player || time < room.opensAt || !Number.isInteger(body.step)) {
        throw new OnlineError(409, "Chưa tới lượt di chuyển hoặc lượt đã đổi.");
      }
      const next = movePlayer(room.match, { direction: body.direction, turnNumber: body.turn, step: body.step });
      if (next === room.match) throw new OnlineError(409, "Không thể đi thêm bước này. Hãy kiểm vị trí và số bước còn lại.");
      room.match = next;
    } else if (action === "shot" && room.phase === "playing") {
      if (body.round !== room.round || body.turn !== room.match.turnNumber ||
          room.seats[room.match.turn] !== player || time < room.opensAt) {
        throw new OnlineError(409, "Lượt bắn đã đổi hoặc chưa tới lượt của bạn.");
      }
      const next = fire(room.match, {
        angle: body.angle, power: body.power, turnNumber: body.turn, tactic: body.tactic, weapon: body.weapon,
      });
      if (next === room.match) throw new OnlineError(400, "Góc, lực bắn, hiệu ứng hoặc vũ khí không hợp lệ.");
      player.shotReceipt = body.shotId === undefined ? undefined :
        { id: body.shotId, code: room.code, round: room.round, turn: body.turn };
      const shot = next.lastShot;
      const stats = room.stats[shot.player];
      stats.shots += 1;
      // Use resolved projectile damage: armor, healing, burn and forfeits must not inflate it.
      stats.damage += shot.damage;
      if (shot.damage > 0 && next.players[shot.hitIndex].hp === 0) stats.knockouts += 1;
      room.match = next;
      if (isMatchOver(next)) finish(room, "hit", time);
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
