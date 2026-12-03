/** Pháo Đài Gió, Mốc A. Fictional arcade units, detached from Arcade-X services. */
export const WIDTH = 960;
export const HEIGHT = 480;
export const GROUND_Y = 400;
export const PLAYER_FOOT_OFFSET = 20;
export const SPAWNS = Object.freeze([
  Object.freeze({ x: 144, y: 380, facing: 1 }),
  Object.freeze({ x: 816, y: 380, facing: -1 }),
]);
export const ONLINE_TEAM_SIZES = Object.freeze([1, 2, 3, 4]);
export const teamFor = seat => seat % 2;
export const COLUMN = Object.freeze({ x: 448, y: 120, w: 64, h: 280 });
export const TERRAIN = Object.freeze(
  [[0,400],[400,400],[460,342],[500,342],[560,400],[960,400]].map(Object.freeze),
);
export const DEFAULT_MAP = 'workshop';
export const MAPS = Object.freeze({
  workshop: Object.freeze({
    name: 'Xưởng Mái Nổi', description: 'Sàn phẳng, gò giữa và cột khí nâng đạn.',
    terrain: TERRAIN, spawns: SPAWNS, column: COLUMN, startPower: 65,
    extraSpawns: Object.freeze([259, 68, 348]),
    wind: Object.freeze([0, 2, -2, 1, -1]),
  }),
  ravine: Object.freeze({
    name: 'Hẻm Cánh Diều', description: 'Hai sườn cao bao quanh hẻm thấp.',
    terrain: Object.freeze([[0,326],[208,326],[288,376],[344,376],[416,426],
      [544,426],[616,376],[672,376],[752,326],[960,326]].map(Object.freeze)),
    spawns: Object.freeze([{ x: 144, y: 306, facing: 1 }, { x: 816, y: 306, facing: -1 }].map(Object.freeze)),
    extraSpawns: Object.freeze([240, 65, 335]),
    column: null, startPower: 73,
    wind: Object.freeze([0, 3, -3, 2, -2]),
  }),
  pier: Object.freeze({
    name: 'Bến Mây Vỡ', description: 'Đạn mây phá mái chắn. Bulông có thể làm sập cả tấm sàn có dấu nứt.',
    terrain: Object.freeze([[0,392],[86,392],[92,448],[196,448],[202,392],[235,392],
      [300,410],[660,410],[725,392],[758,392],[764,448],[868,448],[874,392],[960,392]].map(Object.freeze)),
    spawns: Object.freeze([{ x: 144, y: 372, facing: 1 }, { x: 816, y: 372, facing: -1 }].map(Object.freeze)),
    extraSpawns: Object.freeze([235, 64, 308]),
    column: null, startPower: 73,
    wind: Object.freeze([0, 1, -1, 2, -2]),
    panels: Object.freeze([
      Object.freeze({ id: 'left', x: 344, y: 294, w: 72, h: 34 }),
      Object.freeze({ id: 'right', x: 544, y: 294, w: 72, h: 34 }),
      Object.freeze({ id: 'deck-left', seat: 0, x: 86, y: 392, w: 116, h: 56 }),
      Object.freeze({ id: 'deck-right', seat: 1, x: 758, y: 392, w: 116, h: 56 }),
    ]),
  }),
});

export function getMap(id = DEFAULT_MAP) {
  if (typeof id !== 'string' || !Object.hasOwn(MAPS, id)) throw new RangeError('Unknown arena');
  return MAPS[id];
}
export const AIM = Object.freeze({ minAngle: 15, maxAngle: 85, minPower: 1, maxPower: 100 });
export const MAX_HP = 100;
export const TEAM_ROUND_LIMIT = 4;
export const MOVEMENT = Object.freeze({ step: 12, steps: 2, radius: 24, clearance: 38, maxRise: 12 });
export const DIRECT_DAMAGE = 34;
export const DEFAULT_WEAPON = 'seed';
export const DEFAULT_SECONDARY = 'cloud';
export const DEFAULT_WIND_PRESET = 'map';
export const WIND_PRESETS = Object.freeze({ map: 'Theo bản đồ', calm: 'Bình lặng' });
export const MAX_NICKNAME_LENGTH = 18;
export const MATCH_TRAILS = Object.freeze({
  base: Object.freeze({ name: 'Mặc định', color: '' }),
  amber: Object.freeze({ name: 'Hổ Phách', color: '#ffb057' }),
  jade: Object.freeze({ name: 'Lam Ngọc', color: '#7ee8ff' }),
});
export const MATCH_WARDROBE = Object.freeze({
  wing: Object.freeze({ label: 'Cánh', item: 'copper', name: 'Cánh Đồng' }),
  pet: Object.freeze({ label: 'Pet', item: 'paper-bird', name: 'Chim Giấy' }),
  weaponSkin: Object.freeze({ label: 'Skin pháo', item: 'sunrise', name: 'Nòng Rạng Đông' }),
  outfit: Object.freeze({ label: 'Trang phục', item: 'copper-coat', name: 'Áo Rạng Đồng' }),
});

export function normalizeMatchProfile(profile = {}) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return null;
  const { nickname: raw = '', trail = 'base' } = profile;
  if (typeof raw !== 'string' || typeof trail !== 'string' || !Object.hasOwn(MATCH_TRAILS, trail)) return null;
  const nickname = raw.trim().normalize('NFC').replace(/ +/g, ' ');
  if ([...nickname].length > MAX_NICKNAME_LENGTH ||
      (nickname && !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]*$/u.test(nickname))) return null;
  const normalized = { nickname, trail };
  for (const [slot, { item }] of Object.entries(MATCH_WARDROBE)) {
    const choice = profile[slot];
    if (choice === undefined || choice === 'base') continue;
    if (choice !== item) return null;
    normalized[slot] = choice;
  }
  return normalized;
}

export function sameMatchProfile(left, right) {
  return left.nickname === right.nickname && left.trail === right.trail &&
    Object.keys(MATCH_WARDROBE).every(slot => left[slot] === right[slot]);
}

export const WEAPONS = Object.freeze({
  seed: Object.freeze({
    name: 'Pháo Hạt Gió', speedPercent: 100, damage: DIRECT_DAMAGE,
    description: 'Đạn thường. Gây 34 sát thương khi trúng.',
  }),
  cloud: Object.freeze({
    name: 'Bình Xung Mây', shortName: 'Đạn mây', speedPercent: 91, damage: 24, radius: 72, capacity: 2,
    roleHint: 'Nổ lan gần mục tiêu',
    description: 'Đạn chậm. Nổ lan khi chạm sàn gần mục tiêu.',
  }),
  dart: Object.freeze({
    name: 'Ống Mũi Diều', shortName: 'Mũi diều', speedPercent: 114, damage: 39,
    hitRadius: 12, maxAngle: 60, capacity: 2,
    roleHint: 'Nhanh · tối đa 60°',
    description: 'Đạn nhanh, vùng trúng nhỏ. Gây 39 sát thương, góc tối đa 60°.',
  }),
  bolt: Object.freeze({
    name: 'Bulông Tách Mái', shortName: 'Bulông', speedPercent: 95, damage: 24,
    radius: 56, splashDamage: 18, capacity: 2,
    roleHint: 'Phá mái và sàn nứt',
    description: 'Phá mái chắn hoặc sàn có vết nứt khi chạm trực tiếp. Gây 24 sát thương khi trúng pháo.',
  }),
});
export const SECONDARY_WEAPONS = Object.freeze(Object.keys(WEAPONS).filter(id => id !== DEFAULT_WEAPON));
const validWeapon = weapon => typeof weapon === 'string' && Object.hasOwn(WEAPONS, weapon);

export function weaponAmmo(player, weapon) {
  if (weapon === DEFAULT_WEAPON) return Infinity;
  if (player?.secondary && player.secondary !== weapon) return 0;
  return player?.ammo?.[weapon] ?? WEAPONS[weapon].capacity;
}

export function weaponAngleLimit(weapon) {
  return WEAPONS[weapon].maxAngle ?? AIM.maxAngle;
}

function canUseWeapon(state, weapon) {
  return weapon === DEFAULT_WEAPON ||
    (validWeapon(weapon) && state.mode === 'local' && weaponAmmo(state.players[state.turn], weapon) > 0);
}
export const TACTICS = Object.freeze(Object.fromEntries([
  ['bamboo', 'Giáp Tre', '◇', 'buff', 18, 'Giảm tối đa 18 sát thương từ phát đáp trả.'],
  ['resin', 'Nhựa Lá', '+', 'buff', 18, 'Hồi tối đa 18 HP khi bắn, kể cả bắn trượt.'],
  ['amber', 'Tụ Lực', '✦', 'buff', 12, 'Phát này gây thêm 12 sát thương nếu trúng trực tiếp.'],
  ['rust', 'Rỉ Đồng', '⌁', 'debuff', 10, 'Nếu trúng trực tiếp, phát tiếp theo của đội bạn có thể gây thêm 10 sát thương.'],
  ['ember', 'Tàn Hồng', '▲', 'debuff', 6, 'Nếu trúng trực tiếp, đối thủ mất tối đa 6 HP cuối mỗi lượt của họ, trong 2 lượt. Chừa ít nhất 1 HP.'],
  ['drag', 'Nặng Nòng', '▼', 'debuff', 8, 'Nếu trúng trực tiếp, lực thực tế ở phát tiếp theo của đối thủ giảm 8 điểm.'],
].map(([id, label, icon, tone, value, description]) => [id, Object.freeze({ label, icon, tone, value, description })])));
export const EMBER_TURNS = 2;

export function effectivePower(player, power) {
  return Math.max(AIM.minPower, power - (player?.effects?.drag ? TACTICS.drag.value : 0));
}

export function canUseTactic(state, id) {
  return state.mode === 'local' && !isMatchOver(state) && Object.hasOwn(TACTICS, id) &&
    !state.players[state.turn]?.usedTactics?.includes(id);
}

const VERSION = 1;
const SCALE = 1000; // Integer position units within the fictional canvas coordinate system.
const STEPS = 260;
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

export function groundYAt(x, map) {
  if (!Number.isFinite(x)) throw new RangeError('Invalid canvas position');
  return terrainHeight(x, getMap(map).terrain);
}

function terrainHeight(x, terrain) {
  if (x <= terrain[0][0]) return terrain[0][1];
  for (let i = 1; i < terrain.length; i++) {
    const [b, end] = terrain[i];
    const [a, start] = terrain[i - 1];
    if (x <= b) return start + (end - start) * ((x - a) / (b - a));
  }
  return terrain.at(-1)[1];
}

function playerIndex(player, spawns) {
  if (Number.isInteger(player) && spawns[player]) return player;
  if (player && typeof player === 'object') {
    const index = spawns.findIndex(s =>
      s.x === player.x && s.y === player.y && s.facing === player.facing);
    if (index >= 0) return index;
  }
  throw new RangeError('Choose a map spawn');
}

function positionsFor(arena, brokenPanels = [], teamSize = 1) {
  const spawns = [...arena.spawns];
  for (const x of arena.extraSpawns.slice(0, teamSize - 1)) {
    const y = terrainHeight(x, arena.terrain) - PLAYER_FOOT_OFFSET;
    spawns.push({ x, y, facing: 1 }, { x: WIDTH - x, y, facing: -1 });
  }
  if (!arena.panels || !brokenPanels.length) return spawns;
  return spawns.map((spawn, seat) => {
    const deck = arena.panels.find(panel => panel.seat === seat && brokenPanels.includes(panel.id));
    return deck ? { ...spawn, y: deck.y + deck.h - PLAYER_FOOT_OFFSET } : spawn;
  });
}

function standingY(x, arena, brokenPanels = []) {
  let ground = terrainHeight(x, arena.terrain);
  for (const panel of arena.panels ?? []) {
    if (panel.seat !== undefined && !brokenPanels.includes(panel.id) && x >= panel.x && x <= panel.x + panel.w)
      ground = Math.min(ground, panel.y);
  }
  return Math.round((ground - PLAYER_FOOT_OFFSET) * 1000) / 1000;
}

export function movePlayer(state, { direction, turnNumber = state?.turnNumber, step = state?.moveStep ?? 0 } = {}) {
  if (!state || state.version !== VERSION || state.mode !== 'local' || isMatchOver(state) ||
      ![-1, 1].includes(direction) || turnNumber !== state.turnNumber || step !== (state.moveStep ?? 0) ||
      step >= MOVEMENT.steps || !(state.players[state.turn]?.hp > 0)) return state;
  const actor = state.players[state.turn];
  const arena = getMap(state.map);
  const home = positionsFor(arena, [], state.teamSize ?? 1)[state.turn];
  const x = actor.x + direction * MOVEMENT.step;
  if (Math.abs(x - home.x) > MOVEMENT.radius ||
      state.players.some((other, seat) => seat !== state.turn && other.hp > 0 && Math.abs(other.x - x) < MOVEMENT.clearance)) return state;
  const y = standingY(x, arena, state.brokenPanels);
  if (Math.abs(y - actor.y) > MOVEMENT.maxRise) return state;
  const players = state.players.map((player, seat) => seat === state.turn ? { ...player, x, y } : player);
  return { ...state, players, moveStep: step + 1 };
}

function fixedGroundYAt(x, terrain) {
  for (let i = 1; i < terrain.length; i++) {
    const [b, end] = terrain[i];
    const [a, start] = terrain[i - 1];
    if (x <= b * SCALE) {
      const span = (b - a) * SCALE;
      return Math.round((start * SCALE * span + (end - start) * SCALE * (x - a * SCALE)) / span);
    }
  }
  return terrain.at(-1)[1] * SCALE;
}

const segmentOffset = (component, part, parts) =>
  Math.sign(component) * Math.round(Math.abs(component) * part / parts);

export function simulateShot(aim = {}) {
  const { player, angle, power, wind = 0, withColumn = true, map,
    brokenPanels = [], weapon = DEFAULT_WEAPON, players } = aim ?? {};
  if (!validWeapon(weapon) || !validAim(angle, power) || angle > weaponAngleLimit(weapon) ||
      !validWind(wind) || typeof withColumn !== 'boolean')
    throw new RangeError('Aim, wind or weapon is outside the prototype controls');
  const arena = getMap(map);
  const { terrain, column, panels = [] } = arena;
  const spawns = players ?? positionsFor(arena, brokenPanels);
  const covers = panels.filter(panel => !brokenPanels.includes(panel.id)).map(({ id, seat, x, y, w, h }) => ({
    id, seat, left: x * SCALE, right: (x + w) * SCALE, top: y * SCALE, bottom: (y + h) * SCALE,
  }));
  const shooter = playerIndex(player, spawns);
  const start = spawns[shooter];
  const opponents = spawns.flatMap(({ x, y }, seat) => teamFor(seat) === teamFor(shooter) || players?.[seat]?.hp === 0
    ? [] : [{ seat, x: x * SCALE, y: y * SCALE }]);
  const [cos, sin] = ANGLES.get(angle);
  const profile = WEAPONS[weapon];
  const hitRadius = (profile.hitRadius ?? 19) * SCALE;
  const speed = Math.round((1600 + power * 110) * profile.speedPercent / 100);
  let x = (start.x + start.facing * 22) * SCALE, y = (start.y - 9) * SCALE;
  let vx = Math.round(speed * cos / 1e6) * start.facing, vy = -Math.round(speed * sin / 1e6);
  let usedColumn = false;
  const points = [[x / SCALE, y / SCALE]];
  function finish(outcome, px, py, hitIndex = null, splashDamage = 0) {
    const impact = [px / SCALE, py / SCALE];
    const last = points.at(-1);
    if (impact[0] !== last[0] || impact[1] !== last[1]) points.push(impact);
    return { points, hitIndex, outcome, impact, usedColumn, ...(splashDamage ? { splashDamage } : {}) };
  }
  for (let tick = 0; tick < STEPS; tick++) {
    const inColumn = Boolean(withColumn && column &&
      x >= column.x * SCALE && x <= (column.x + column.w) * SCALE &&
      y >= column.y * SCALE && y <= (column.y + column.h) * SCALE);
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
      // Direct contact takes precedence over a terrain burst.
      for (const { seat, x: tx, y: ty } of opponents) {
        const dx = px - tx, dy = py - ty;
        if (dx * dx + dy * dy <= hitRadius * hitRadius) return finish('hit', px, py, seat);
      }
      const cover = covers.length && covers.find(p => px >= p.left && px <= p.right && py >= p.top && py <= p.bottom);
      if (cover && (weapon === 'bolt' || cover.seat === undefined))
        return { ...finish('cover', px, py), panel: cover.id };
      if (cover || py >= fixedGroundYAt(px, terrain)) {
        if (profile.radius) {
          let nearest;
          let distance = profile.radius;
          for (const opponent of opponents) {
            const gap = Math.hypot(px - opponent.x, py - opponent.y) / SCALE;
            if (gap >= distance) continue;
            nearest = opponent.seat;
            distance = gap;
          }
          if (nearest !== undefined)
            return finish('splash', px, py, nearest,
              Math.ceil((profile.splashDamage ?? profile.damage) * (profile.radius - distance) / profile.radius));
        }
        return finish('terrain', px, py);
      }
    }
    x += vx;
    y += vy;
    points.push([x / SCALE, y / SCALE]);
  }
  return finish('limit', x, y);
}

function windFor(seed, mode, turnNumber, map, windPreset) {
  const round = mode === 'local' ? Math.floor((turnNumber - 1) / 2) : turnNumber - 1;
  return windAtRound(seed, map, round, windPreset);
}

function windAtRound(seed, map, round, windPreset) {
  if (windPreset === 'calm') return 0;
  const { wind } = getMap(map);
  return wind[(seed % wind.length + round % wind.length) % wind.length];
}

export function nextRoundWind(state) {
  if (state.mode !== 'local' || isMatchOver(state)) return null;
  if (!(state.teamSize > 1)) return windFor(state.seed, state.mode, state.turnNumber + 2, state.map, state.windPreset);
  const nextRound = state.windRound + 1;
  return nextRound < (state.roundLimit ?? TEAM_ROUND_LIMIT) ?
    windAtRound(state.seed, state.map, nextRound, state.windPreset) : null;
}

export function createMatch(mode = 'practice', { seed = 0, map = DEFAULT_MAP, loadout, teamSize = 1, opener = 0, windPreset = DEFAULT_WIND_PRESET } = {}) {
  if (!VALID_MODES.has(mode)) throw new RangeError('Mode is practice or local');
  if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError('Seed must be a nonnegative safe integer');
  if (typeof windPreset !== 'string' || !Object.hasOwn(WIND_PRESETS, windPreset)) throw new RangeError('Unknown wind preset');
  const arena = getMap(map);
  if (!ONLINE_TEAM_SIZES.includes(teamSize) || (teamSize > 1 && mode !== 'local'))
    throw new RangeError('Unsupported team size');
  if ((opener !== 0 && opener !== 1) || (mode === 'practice' && opener !== 0)) throw new RangeError('Unknown opener');
  const spawns = positionsFor(arena, [], teamSize);
  if (loadout !== undefined && (mode !== 'local' || !Array.isArray(loadout) ||
      loadout.length !== spawns.length || ![...loadout].every(id => SECONDARY_WEAPONS.includes(id))))
    throw new RangeError('Choose one secondary weapon per player');
  const players = spawns.map((spawn, id) => ({
    ...spawn, id, name: teamFor(id) === 0 ? 'Đội A' : mode === 'practice' ? 'Bia tập' : 'Đội B',
    hp: MAX_HP, maxHp: MAX_HP, effects: {}, usedTactics: [],
    ...(loadout ? { secondary: loadout[id] } : {}),
    ...(mode === 'local' ? { ammo: Object.fromEntries((loadout ? [loadout[id]] : SECONDARY_WEAPONS)
      .map(weapon => [weapon, WEAPONS[weapon].capacity])) } : {}),
  }));
  return {
    version: VERSION, mode, seed, map, players, turn: opener, turnNumber: 1, windPreset,
    wind: windFor(seed, mode, 1, map, windPreset), withColumn: Boolean(arena.column), lastShot: null, winner: null, effectEvents: [],
    ...(teamSize > 1 ? { teamSize, opener, windRound: 0, roundLimit: TEAM_ROUND_LIMIT } : {}),
    ...(arena.panels ? { brokenPanels: [] } : {}),
  };
}

export function isMatchOver(state) {
  return state.winner !== null || state.roundLimitReached === true;
}

export function teamHealth(players) {
  const totals = [{ hp: 0, maxHp: 0 }, { hp: 0, maxHp: 0 }];
  for (const player of players) {
    const team = totals[teamFor(player.id)];
    team.hp += player.hp;
    team.maxHp += player.maxHp;
  }
  return totals;
}

function nextTeamTurn(state, players) {
  const order = players.map(({ id }) => state.opener === 1 ? id ^ 1 : id);
  const index = order.indexOf(state.turn);
  for (let step = 1; step <= order.length; step++) {
    const turn = order[(index + step) % order.length];
    const windRound = state.windRound + Number(index + step >= order.length);
    if (players[turn].hp <= 0) continue;
    const roundLimit = state.roundLimit ?? TEAM_ROUND_LIMIT;
    if (windRound >= roundLimit) {
      const [leaf, cloud] = teamHealth(players);
      const difference = leaf.hp * cloud.maxHp - cloud.hp * leaf.maxHp;
      const winner = difference === 0 ? null : difference > 0 ? 0 : 1;
      return { roundLimit, roundLimitReached: true, winner };
    }
    return { turn, windRound, wind: windAtRound(state.seed, state.map, windRound, state.windPreset) };
  }
  return {};
}

export function forfeitTeamSeat(state, seat) {
  if (!(state.teamSize > 1) || isMatchOver(state) || !state.players[seat]?.hp) return state;
  const players = state.players.map(player => player.id === seat ? { ...player, hp: 0, effects: {} } : player);
  const team = teamFor(seat);
  if (!players.some(player => teamFor(player.id) === team && player.hp > 0)) {
    return { ...state, players, winner: 1 - team, lastShot: null, effectEvents: [] };
  }
  if (state.turn !== seat) return { ...state, players };
  return { ...state, players, ...nextTeamTurn(state, players), turnNumber: state.turnNumber + 1, lastShot: null, effectEvents: [],
    ...(state.moveStep !== undefined ? { moveStep: 0 } : {}) };
}

function resolveTurn(state, command, path) {
  const from = state.turn;
  const attackingTeam = teamFor(from);
  const to = path?.hitIndex ?? state.players.findIndex(player => teamFor(player.id) !== attackingTeam && player.hp > 0);
  const shooter = state.players[from], target = state.players[to];
  const own = { ...shooter.effects }, other = { ...target.effects };
  const tactic = command?.tactic;
  const weapon = command?.weapon ?? DEFAULT_WEAPON;
  const arena = getMap(state.map);
  const brokenPanel = weapon === 'cloud' || weapon === 'bolt' ? path?.panel : undefined;
  const brokenPanels = brokenPanel ? [...(state.brokenPanels ?? []), brokenPanel] : state.brokenPanels;
  const events = [];
  const event = (id, type, player, amount) => events.push({ id, type, player, amount });
  const heal = tactic === 'resin' ? Math.min(TACTICS.resin.value, shooter.maxHp - shooter.hp) : 0;
  if (tactic) event(tactic, 'used', from, tactic === 'resin' ? heal : 0);
  let damage = 0;
  if (path?.hitIndex === to) {
    const boost = tactic === 'amber' && path.outcome === 'hit' ? TACTICS.amber.value : 0;
    const exposed = other.rust ? TACTICS.rust.value : 0;
    const incoming = (path.splashDamage ?? WEAPONS[weapon].damage) + boost + exposed;
    const blocked = other.bamboo ? Math.min(incoming, TACTICS.bamboo.value) : 0;
    damage = Math.min(incoming - blocked, target.hp);
    if (blocked) event('bamboo', 'blocked', to, blocked);
    if (exposed) event('rust', 'exposed', to, exposed);
  }
  // These effects cover one turn by the relevant player, even if that turn is skipped.
  delete other.rust;
  delete other.bamboo;
  delete own.drag;
  const remaining = own.ember ?? 0;
  const burn = remaining ? Math.min(TACTICS.ember.value, shooter.hp + heal - 1) : 0;
  if (remaining > 1) own.ember = remaining - 1;
  else delete own.ember;
  if (burn) event('ember', 'burn', from, burn);
  if (tactic === 'bamboo') own.bamboo = 1;
  const targetHp = target.hp - damage;
  if (path?.outcome === 'hit' && targetHp > 0 && TACTICS[tactic]?.tone === 'debuff') {
    other[tactic] = tactic === 'ember' ? EMBER_TURNS : 1;
    event(tactic, 'applied', to, 0);
  }
  const players = [...state.players];
  if (tactic || burn || remaining || shooter.effects?.drag || weapon !== DEFAULT_WEAPON)
    players[from] = { ...shooter, hp: shooter.hp + heal - burn, effects: own,
      usedTactics: tactic ? [...(shooter.usedTactics ?? []), tactic] : shooter.usedTactics,
      ...(weapon !== DEFAULT_WEAPON ? { ammo: { ...shooter.ammo, [weapon]: weaponAmmo(shooter, weapon) - 1 } } : {}) };
  if (damage || target.effects?.rust || target.effects?.bamboo)
    players[to] = { ...target, hp: targetHp, effects: other };
  if (state.teamSize > 1) {
    // The next enemy action consumes a shield or exposure even when it misses that seat.
    for (const enemy of state.players) {
      if (teamFor(enemy.id) === attackingTeam || enemy.id === to || !(enemy.effects?.rust || enemy.effects?.bamboo)) continue;
      const effects = { ...enemy.effects };
      delete effects.rust;
      delete effects.bamboo;
      players[enemy.id] = { ...enemy, effects };
    }
  }
  const deck = brokenPanel && arena.panels.find(panel => panel.id === brokenPanel);
  let drop;
  if (deck && deck.seat !== undefined) {
    for (const [seat, player] of players.entries()) {
      if (player.x < deck.x || player.x > deck.x + deck.w) continue;
      const y = standingY(player.x, arena, brokenPanels);
      if (y <= player.y) continue;
      if (!drop || seat === deck.seat) drop = { player: seat, fromY: player.y, toY: y };
      players[seat] = { ...player, y };
    }
  }
  const turnNumber = state.turnNumber + 1;
  const winner = players.some(player => teamFor(player.id) !== attackingTeam && player.hp > 0) ? null : attackingTeam;
  const next = winner !== null ? { turn: from, wind: state.wind } : state.teamSize > 1 ? nextTeamTurn(state, players) : {
    turn: state.mode === 'practice' ? from : to,
    wind: windFor(state.seed, state.mode, turnNumber, state.map, state.windPreset),
  };
  return {
    ...state, winner, ...next, players, effectEvents: events, turnNumber,
    ...(state.moveStep !== undefined ? { moveStep: 0 } : {}),
    ...(brokenPanel ? { brokenPanels } : {}),
    lastShot: path ? { ...path, ...command, player: from, wind: state.wind,
      ...(brokenPanel ? { brokenPanel } : {}),
      ...(drop ? { drop } : {}),
      map: state.map ?? DEFAULT_MAP, withColumn: state.withColumn, turnNumber: state.turnNumber, damage } : null,
  };
}

export function fire(state, shot = {}) {
  const { angle, power, turnNumber, tactic, weapon = DEFAULT_WEAPON } = shot ?? {};
  if (!state || state.version !== VERSION || !VALID_MODES.has(state.mode) ||
      isMatchOver(state) || !Number.isInteger(state.turn) || !(state.players?.[state.turn]?.hp > 0) ||
      !Number.isSafeInteger(state.turnNumber) || state.turnNumber >= Number.MAX_SAFE_INTEGER ||
      (turnNumber !== undefined && turnNumber !== state.turnNumber) ||
      !validAim(angle, power) || !validWind(state.wind) || !canUseWeapon(state, weapon) ||
      angle > weaponAngleLimit(weapon) ||
      (tactic !== undefined && (typeof tactic !== 'string' || !canUseTactic(state, tactic)))) return state;
  const actualPower = effectivePower(state.players[state.turn], power);
  const path = simulateShot({ player: state.turn, angle, power: actualPower, wind: state.wind,
    withColumn: state.withColumn, map: state.map, brokenPanels: state.brokenPanels, weapon, players: state.players });
  return resolveTurn(state, { angle, power, actualPower, weapon, ...(tactic ? { tactic } : {}) }, path);
}

export function resetMatch(state) {
  const loadout = state.players[0].secondary ? state.players.map(player => player.secondary) : undefined;
  return createMatch(state.mode, { seed: state.seed, map: state.map, loadout, teamSize: state.teamSize, windPreset: state.windPreset });
}

export function expireLocalTurn(state) {
  if (state.mode !== 'local' || isMatchOver(state)) return state;
  return resolveTurn(state);
}

export const BOT_LEVELS = Object.freeze({
  easy: Object.freeze({ label: 'Dễ', aimMs: 1350, angleError: 4, powerError: 8 }),
  normal: Object.freeze({ label: 'Tiêu chuẩn', aimMs: 800, angleError: 2, powerError: 3 }),
});

function searchBotAim(state, weapon) {
  const { wind, withColumn, players, map, brokenPanels } = state;
  const arena = getMap(map);
  const target = players?.[0] ?? positionsFor(arena, brokenPanels)[0];
  const { startPower } = arena;
  let bestAngle = 45;
  let bestPower = startPower;
  let bestScore = Infinity;
  for (let angle = 30; angle <= Math.min(65, weaponAngleLimit(weapon)); angle += 5) {
    for (let power = 31; power <= 94; power += 3) {
      const shot = simulateShot({ player: 1, angle, power: effectivePower(players?.[1], power), wind, withColumn, map, weapon, brokenPanels, players });
      const [x, y] = shot.impact;
      const aimChange = Math.abs(angle - 45) + Math.abs(power - startPower) / 10;
      const score = shot.outcome === 'hit' ? aimChange :
        shot.splashDamage ? 100 + WEAPONS[weapon].damage - shot.splashDamage + aimChange :
        1000 + Math.hypot(x - target.x, y - target.y);
      if (score >= bestScore) continue;
      bestScore = score;
      bestAngle = angle;
      bestPower = power;
    }
  }
  return { angle: bestAngle, power: bestPower, score: bestScore };
}

export function planBotShot(state, level) {
  if (!Object.hasOwn(BOT_LEVELS, level)) throw new RangeError('Unknown bot difficulty');
  const profile = BOT_LEVELS[level];
  const { wind, withColumn, seed, turnNumber, players, map, brokenPanels } = state;
  const bot = players?.[1], opponent = players?.[0];
  const preferred = searchBotAim(state, DEFAULT_WEAPON);

  // Apply reproducible error after choosing an aim. A good prediction can still miss.
  let sample = Math.imul(seed, 2654435761) ^ Math.imul(turnNumber, 1013904223);
  function error(radius) {
    sample = (Math.imul(sample, 1664525) + 1013904223) >>> 0;
    const mixed = Math.imul(sample ^ (sample >>> 16), 0x45d9f3b);
    return ((mixed ^ (mixed >>> 16)) >>> 0) % (radius * 2 + 1) - radius;
  }
  const angleError = error(profile.angleError), powerError = error(profile.powerError);
  const applyError = ({ angle, power }, weapon = DEFAULT_WEAPON) => ({
    angle: Math.max(AIM.minAngle, Math.min(weaponAngleLimit(weapon), angle + angleError)),
    power: Math.max(AIM.minPower, Math.min(AIM.maxPower, power + powerError)),
  });
  const aim = applyError(preferred);
  const available = SECONDARY_WEAPONS.filter(id => weaponAmmo(bot, id) > 0 &&
    (bot?.secondary || weaponAmmo(opponent, id) < WEAPONS[id].capacity));
  if (level === 'normal' && state.mode === 'local' && state.turn === 1 && available.length) {
    const predict = ({ angle, power }, weapon) =>
      simulateShot({ player: 1, angle, power: effectivePower(bot, power), wind, withColumn, map, weapon, brokenPanels, players });
    const shield = opponent.effects?.bamboo ? TACTICS.bamboo.value : 0;
    const standardHits = predict(aim, DEFAULT_WEAPON).outcome === 'hit';
    for (const weapon of available) {
      if (standardHits && (opponent.hp <= DIRECT_DAMAGE - shield || opponent.hp > WEAPONS[weapon].damage - shield)) continue;
      const alternative = applyError(searchBotAim(state, weapon), weapon);
      const shot = predict(alternative, weapon);
      if (shot.hitIndex === 0 && (shot.splashDamage ?? WEAPONS[weapon].damage) > shield) {
        return { ...alternative, weapon };
      }
    }
  }
  // The bot joins the tactics exchange after the player introduces it.
  if (!opponent?.usedTactics?.length) return aim;
  const choices = [];
  if (bot.hp <= bot.maxHp - TACTICS.resin.value) choices.push('resin');
  if (bot.hp <= DIRECT_DAMAGE) choices.push('bamboo');
  if (level === 'normal' && preferred.score < 1000) {
    if (opponent.hp > DIRECT_DAMAGE && opponent.hp <= DIRECT_DAMAGE + TACTICS.amber.value) choices.push('amber');
    choices.push('ember', 'drag', 'rust');
  }
  const tactic = choices.find(id => canUseTactic(state, id));
  return tactic ? { ...aim, tactic } : aim;
}
