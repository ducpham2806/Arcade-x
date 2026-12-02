/** Pháo Đài Gió, Mốc A. Fictional arcade units, detached from Arcade-X services. */
export const WIDTH = 960;
export const HEIGHT = 480;
export const GROUND_Y = 400;
export const SPAWNS = Object.freeze([
  Object.freeze({ x: 144, y: 380, facing: 1 }),
  Object.freeze({ x: 816, y: 380, facing: -1 }),
]);
export const COLUMN = Object.freeze({ x: 448, y: 120, w: 64, h: 280 });
export const TERRAIN = Object.freeze(
  [[0,400],[400,400],[460,342],[500,342],[560,400],[960,400]].map(Object.freeze),
);
export const AIM = Object.freeze({ minAngle: 15, maxAngle: 85, minPower: 1, maxPower: 100 });
export const MAX_HP = 100;
export const DIRECT_DAMAGE = 34;

const VERSION = 1;
const SCALE = 1000; // Integer position units within the fictional canvas coordinate system.
const STEPS = 260;
const RADIUS = 19 * SCALE;
const WIND_CYCLE = Object.freeze([0, 2, -2, 1, -1]);
const VALID_MODES = new Set(['practice', 'local']);
const ANGLES = new Map(
  Array.from({ length: AIM.maxAngle - AIM.minAngle + 1 }, (_, offset) => {
    const angle = AIM.minAngle + offset;
    const theta = angle * (Math.PI / 180);
    return [angle, [Math.round(Math.cos(theta) * 1e6), Math.round(Math.sin(theta) * 1e6)]];
  }),
);

const validAim = (angle, power) => ANGLES.has(angle) &&
  Number.isInteger(power) && power >= AIM.minPower && power <= AIM.maxPower;
const validWind = wind => Number.isInteger(wind) && Math.abs(wind) <= 3;

export function groundYAt(x) {
  if (!Number.isFinite(x)) throw new RangeError('Invalid canvas position');
  if (x <= TERRAIN[0][0]) return TERRAIN[0][1];
  for (let i = 1; i < TERRAIN.length; i++) {
    const [b, end] = TERRAIN[i];
    const [a, start] = TERRAIN[i - 1];
    if (x <= b) return start + (end - start) * ((x - a) / (b - a));
  }
  return TERRAIN.at(-1)[1];
}

function playerIndex(player) {
  if (player === 0 || player === 1) return player;
  if (player && typeof player === 'object') {
    const index = SPAWNS.findIndex(s =>
      s.x === player.x && s.y === player.y && s.facing === player.facing);
    if (index >= 0) return index;
  }
  throw new RangeError('Choose one of the two map spawns');
}

function fixedGroundYAt(x) {
  for (let i = 1; i < TERRAIN.length; i++) {
    const [b, end] = TERRAIN[i];
    const [a, start] = TERRAIN[i - 1];
    if (x <= b * SCALE) {
      const span = (b - a) * SCALE;
      return Math.round((start * SCALE * span + (end - start) * SCALE * (x - a * SCALE)) / span);
    }
  }
  return GROUND_Y * SCALE;
}

const segmentOffset = (component, part, parts) =>
  Math.sign(component) * Math.round(Math.abs(component) * part / parts);

export function simulateShot(aim = {}) {
  const { player, angle, power, wind = 0, withColumn = true } = aim ?? {};
  if (!validAim(angle, power) || !validWind(wind) || typeof withColumn !== 'boolean')
    throw new RangeError('Aim or wind is outside the prototype controls');
  const shooter = playerIndex(player);
  const start = SPAWNS[shooter], opponent = SPAWNS[1 - shooter];
  const [cos, sin] = ANGLES.get(angle);
  const speed = 1600 + power * 110;
  let x = (start.x + start.facing * 22) * SCALE, y = (start.y - 9) * SCALE;
  let vx = Math.round(speed * cos / 1e6) * start.facing, vy = -Math.round(speed * sin / 1e6);
  let usedColumn = false;
  const points = [[x / SCALE, y / SCALE]];
  function finish(outcome, px, py, hitIndex = null) {
    const impact = [px / SCALE, py / SCALE];
    const last = points.at(-1);
    if (impact[0] !== last[0] || impact[1] !== last[1]) points.push(impact);
    return { points, hitIndex, outcome, impact, usedColumn };
  }
  for (let tick = 0; tick < STEPS; tick++) {
    const inColumn = withColumn &&
      x >= COLUMN.x * SCALE && x <= (COLUMN.x + COLUMN.w) * SCALE &&
      y >= COLUMN.y * SCALE && y <= (COLUMN.y + COLUMN.h) * SCALE;
    usedColumn ||= inColumn;
    vx += wind * 12;
    vy += inColumn ? -80 : 140;

    // Clip each fixed-step segment at the first contact; do not skip the thin berm or a player.
    const parts = Math.max(1, Math.ceil(Math.max(Math.abs(vx), Math.abs(vy)) / (4 * SCALE)));
    for (let part = 1; part <= parts; part++) {
      const px = x + segmentOffset(vx, part, parts);
      const py = y + segmentOffset(vy, part, parts);
      if (px < 0 || px > WIDTH * SCALE || py < -HEIGHT * SCALE || py > HEIGHT * SCALE)
        return finish('offboard', px, py);
      // Spawn centers are above the deck; direct has no splash or friendly hits in Mốc A.
      const dx = px - opponent.x * SCALE, dy = py - opponent.y * SCALE;
      if (dx * dx + dy * dy <= RADIUS * RADIUS)
        return finish('hit', px, py, 1 - shooter);
      if (py >= fixedGroundYAt(px))
        return finish('terrain', px, py);
    }
    x += vx;
    y += vy;
    points.push([x / SCALE, y / SCALE]);
  }
  return finish('limit', x, y);
}

function windFor(seed, mode, turnNumber) {
  const round = mode === 'local' ? Math.floor((turnNumber - 1) / 2) : turnNumber - 1;
  return WIND_CYCLE[(seed % WIND_CYCLE.length + round % WIND_CYCLE.length) % WIND_CYCLE.length];
}

export function createMatch(mode = 'practice', { seed = 0 } = {}) {
  if (!VALID_MODES.has(mode)) throw new RangeError('Mode is practice or local');
  if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError('Seed must be a nonnegative safe integer');
  const players = SPAWNS.map((spawn, id) => ({
    ...spawn, id, name: id === 0 ? 'Đội A' : mode === 'practice' ? 'Bia tập' : 'Đội B',
    hp: MAX_HP, maxHp: MAX_HP,
  }));
  return {
    version: VERSION, mode, seed, players, turn: 0, turnNumber: 1,
    wind: windFor(seed, mode, 1), withColumn: true, lastShot: null, winner: null,
  };
}

export function fire(state, shot = {}) {
  const { angle, power, turnNumber } = shot ?? {};
  if (!state || state.version !== VERSION || !VALID_MODES.has(state.mode) ||
      state.winner !== null || (state.turn !== 0 && state.turn !== 1) ||
      !Number.isSafeInteger(state.turnNumber) || state.turnNumber >= Number.MAX_SAFE_INTEGER ||
      (turnNumber !== undefined && turnNumber !== state.turnNumber) ||
      !validAim(angle, power) || !validWind(state.wind)) return state;
  const from = state.turn;
  const path = simulateShot({ player: from, angle, power, wind: state.wind, withColumn: state.withColumn });
  const hit = path.hitIndex;
  const damage = hit === null ? 0 : Math.min(DIRECT_DAMAGE, state.players[hit].hp);
  const players = hit === null ? state.players : state.players.map((p, i) =>
    i === hit ? { ...p, hp: p.hp - damage } : p);
  const winner = hit !== null && players[hit].hp === 0 ? from : null;
  const nextNumber = state.turnNumber + 1;
  return {
    ...state, players, turn: winner !== null || state.mode === 'practice' ? from : 1 - from,
    turnNumber: nextNumber, wind: winner === null ? windFor(state.seed, state.mode, nextNumber) : state.wind,
    lastShot: { ...path, player: from, angle, power, wind: state.wind, withColumn: state.withColumn, turnNumber: state.turnNumber, damage },
    winner,
  };
}

export function resetMatch(state) {
  return createMatch(state.mode, { seed: state.seed });
}

export function expireLocalTurn(state) {
  if (state.mode !== 'local' || state.winner !== null) return state;
  const turnNumber = state.turnNumber + 1;
  return { ...state, turn: 1 - state.turn, turnNumber, wind: windFor(state.seed, state.mode, turnNumber), lastShot: null };
}

export const BOT_LEVELS = Object.freeze({
  easy: Object.freeze({ label: 'Dễ', aimMs: 1350, angleError: 4, powerError: 8 }),
  normal: Object.freeze({ label: 'Tiêu chuẩn', aimMs: 800, angleError: 2, powerError: 3 }),
});

export function planBotShot({ wind, withColumn, seed, turnNumber }, level) {
  if (!Object.hasOwn(BOT_LEVELS, level)) throw new RangeError('Unknown bot difficulty');
  const profile = BOT_LEVELS[level];

  const target = SPAWNS[0];
  let bestAngle = 45;
  let bestPower = 65;
  let bestScore = Infinity;
  for (let angle = 30; angle <= 65; angle += 5) {
    for (let power = 31; power <= 94; power += 3) {
      const shot = simulateShot({ player: 1, angle, power, wind, withColumn });
      const [x, y] = shot.impact;
      const aimChange = Math.abs(angle - 45) + Math.abs(power - 65) / 10;
      const score = shot.outcome === 'hit' ? aimChange : 1000 + Math.hypot(x - target.x, y - target.y);
      if (score >= bestScore) continue;
      bestScore = score;
      bestAngle = angle;
      bestPower = power;
    }
  }

  // Apply reproducible error after choosing an aim. A good prediction can still miss.
  let sample = Math.imul(seed, 2654435761) ^ Math.imul(turnNumber, 1013904223);
  function error(radius) {
    sample = (Math.imul(sample, 1664525) + 1013904223) >>> 0;
    const mixed = Math.imul(sample ^ (sample >>> 16), 0x45d9f3b);
    return ((mixed ^ (mixed >>> 16)) >>> 0) % (radius * 2 + 1) - radius;
  }
  return {
    angle: Math.max(AIM.minAngle, Math.min(AIM.maxAngle, bestAngle + error(profile.angleError))),
    power: Math.max(AIM.minPower, Math.min(AIM.maxPower, bestPower + error(profile.powerError))),
  };
}
