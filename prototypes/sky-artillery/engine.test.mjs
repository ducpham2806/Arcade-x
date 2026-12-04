import assert from 'node:assert/strict';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const source = process.env.SKY_ENGINE_MUTANT ?
  pathToFileURL(process.env.SKY_ENGINE_MUTANT) : new URL('./engine.mjs', import.meta.url);
const g = await import(source.href);
const aim = (angle, power, turnNumber) => ({ angle, power, turnNumber });
const shots = (mode, list, options) =>
  list.reduce((state, command) => g.fire(state, command), g.createMatch(mode, options));
const within = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('map contract is 960x480, mirrored, with a central berm and pinned column', () => {
  assert.deepEqual([g.WIDTH, g.HEIGHT, g.GROUND_Y], [960,480,400]);
  assert.deepEqual(g.SPAWNS, [{ x: 144, y: 380, facing: 1 }, { x: 816, y: 380, facing: -1 }]);
  assert.deepEqual(g.COLUMN, { x: 448, y: 120, w: 64, h: 280 });
  assert.deepEqual(g.TERRAIN, [[0,400],[400,400],[460,342],[500,342],[560,400],[960,400]]);
  for (let x = 0; x <= g.WIDTH; x += 2.5) within(g.groundYAt(x), g.groundYAt(g.WIDTH - x));
  assert.equal(g.groundYAt(430), 371);
});

test('fresh practice and local state begin with correct HP, turn, wind, and names', () => {
  for (const mode of ['practice', 'local']) {
    const s = g.createMatch(mode);
    assert.deepEqual(s.players.map(p => p.id), [0,1]);
    assert.deepEqual(s.players.map(p => p.hp), [100,100]);
    assert.deepEqual(s.players.map(p => p.maxHp), [100,100]);
    assert.equal(s.players[1].name, mode === 'practice' ? 'Bia tập' : 'Đội B');
    assert.equal(s.turn, 0);
    assert.equal(s.turnNumber, 1);
    assert.equal(s.wind, 0);
    assert.equal(s.withColumn, true);
    assert.equal(s.lastShot, null);
    assert.equal(s.winner, null);
  }
  assert.throws(() => g.createMatch('4v4'), RangeError);
  assert.throws(() => g.createMatch('local', { seed: -1 }), RangeError);
  assert.throws(() => g.createMatch('local', { seed: 1.5 }), RangeError);
});

test('the next wind matches the next round on every map and the calm preset survives a restart', () => {
  assert.equal(g.nextRoundWind(g.createMatch('practice')), null);
  assert.throws(() => g.createMatch('local', { windPreset: ['calm'] }), RangeError);
  for (const map of Object.keys(g.MAPS)) {
    for (const teamSize of g.ONLINE_TEAM_SIZES) {
      for (const windPreset of Object.keys(g.WIND_PRESETS)) {
        let match = g.createMatch('local', { map, teamSize, windPreset, opener: 1, seed: 2 });
        for (let round = 0; round < 3; round++) {
          const forecast = g.nextRoundWind(match);
          for (let turn = 0; turn < teamSize * 2; turn++) {
            assert.equal(g.nextRoundWind(match), forecast);
            match = g.expireLocalTurn(match);
          }
          const expected = windPreset === 'calm' ? 0 : g.MAPS[map].wind[(3 + round) % g.MAPS[map].wind.length];
          assert.equal(match.wind, expected);
          assert.equal(match.wind, forecast);
        }
        if (teamSize > 1) assert.equal(g.nextRoundWind(match), null);
        assert.equal(g.resetMatch(match).windPreset, windPreset);
      }
    }
  }
  const calm = g.createMatch('local', { windPreset: 'calm', seed: 3 });
  assert.ok(calm.withColumn);
  assert.equal(g.fire(calm, aim(45, 65, 1)).lastShot.damage, 34);
});

test('2v2 on the workshop can target both opponents in every wind without hitting friendly seats', () => {
  assert.throws(() => g.createMatch('practice', { teamSize: 2 }), RangeError);
  assert.throws(() => g.createMatch('local', { teamSize: 5 }), RangeError);
  const match = g.createMatch('local', { teamSize: 2 });
  for (const wind of [0, 2, -2, 1, -1]) {
    for (const player of match.players) {
      const hit = new Set();
      for (let power = 40; power <= 80; power++) {
        const result = g.simulateShot({ player: player.id, angle: 35, power, wind, players: match.players });
        if (result.outcome === 'hit') hit.add(result.hitIndex);
      }
      assert.deepEqual([...hit].sort(), player.id % 2 === 0 ? [1, 3] : [0, 2]);
    }
  }
});

test('team maps seat eight mirrored players and each seat can hit every opponent in calm wind', () => {
  for (const map of Object.keys(g.MAPS)) {
    const { players } = g.createMatch('local', { teamSize: 4, map });
    assert.equal(new Set(players.map(player => player.x)).size, players.length);
    for (const player of players) {
      const mirror = players[player.id ^ 1];
      assert.equal(player.x + mirror.x, g.WIDTH);
      assert.equal(player.y, mirror.y);
      if (player.id > 1 || map !== 'pier') assert.equal(player.y + g.PLAYER_FOOT_OFFSET, g.groundYAt(player.x, map));
      const hits = new Set();
      for (let angle = 25; angle <= 70 && hits.size < 4; angle += 5) {
        for (let power = 30; power <= 100; power++) {
          const shot = g.simulateShot({ player: player.id, angle, power, map, players });
          if (shot.outcome === 'hit') hits.add(shot.hitIndex);
        }
      }
      assert.deepEqual([...hits].sort(), player.id % 2 === 0 ? [1, 3, 5, 7] : [0, 2, 4, 6]);
    }
  }
});

test('a 4v4 pier collapse affects only the occupant of the broken deck and changes their next launch', () => {
  const match = g.createMatch('local', { teamSize: 4, map: 'pier' });
  const next = g.fire(match, { angle: 33, power: 78, weapon: 'bolt' });
  assert.deepEqual(next.lastShot.drop, { player: 1, fromY: 372, toY: 428 });
  assert.deepEqual(next.players.map(({ y }, seat) => y - match.players[seat].y), [0, 56, 0, 0, 0, 0, 0, 0]);
  assert.equal(g.fire(next, aim(45, 76)).lastShot.points[0][1], 419);
});

test('2v2 advances past defeated seats and an early win requires eliminating both opponents', () => {
  let match = g.createMatch('local', { teamSize: 2 });
  const powers = [66, 1, 55, 1, 61, 41, 1, 64, 51];
  const seats = [0, 1, 2, 3, 0, 2, 3, 0, 2];
  const wind = [0, 0, 0, 0, 2, 2, 2, -2, -2];
  for (const [index, power] of powers.entries()) {
    assert.equal(match.turn, seats[index]);
    assert.equal(match.wind, wind[index]);
    assert.equal(match.winner, null);
    match = g.fire(match, aim(35, power, index + 1));
    if (index === 4) {
      assert.deepEqual(match.players.map(player => player.hp), [100, 0, 100, 100]);
      assert.equal(match.winner, null);
    }
  }
  assert.deepEqual(match.players.map(player => player.hp), [100, 0, 100, 0]);
  assert.equal(match.winner, 0);
  assert.equal(g.fire(match, aim(35, 55)), match);
  const rematch = g.createMatch('local', { teamSize: 2, opener: 1 });
  assert.equal(rematch.turn, 1);
  assert.equal(g.expireLocalTurn(rematch).turn, 0);
  assert.equal(g.expireLocalTurn(g.expireLocalTurn(rematch)).turn, 3);
});

test('2v2 settles the fourth round after its final action and keeps a draw terminal', () => {
  let match = g.createMatch('local', { teamSize: 2 });
  for (let index = 0; index < 15; index++) {
    assert.equal(match.windRound, Math.floor(index / 4));
    assert.equal(g.isMatchOver(match), false);
    match = g.expireLocalTurn(match);
  }
  assert.equal(match.turn, 3);
  assert.equal(match.roundLimit, 4);
  const scored = g.fire(match, aim(35, 57, 16));
  assert.equal(scored.lastShot.damage, 34);
  assert.equal(scored.lastShot.turnNumber, 16);
  assert.equal(scored.roundLimitReached, true);
  assert.equal(scored.winner, 1);
  assert.deepEqual(g.teamHealth(scored.players), [{ hp: 166, maxHp: 200 }, { hp: 200, maxHp: 200 }]);

  const tied = g.expireLocalTurn(match);
  assert.equal(tied.roundLimitReached, true);
  assert.equal(g.isMatchOver(tied), true);
  assert.equal(tied.winner, null);
  assert.equal(tied.windRound, 3);
  assert.equal(tied.wind, match.wind);
  assert.equal(g.fire(tied, aim(35, 57)), tied);
  assert.equal(g.expireLocalTurn(tied), tied);
  assert.equal(g.forfeitTeamSeat(tied, 0), tied);
  assert.equal(g.canUseTactic(tied, 'resin'), false);
  assert.deepEqual(g.resetMatch(tied), g.createMatch('local', { teamSize: 2 }));
});

test('2v2 settles at the round boundary even if its last seat leaves or is skipped', () => {
  let match = g.createMatch('local', { teamSize: 2 });
  for (let index = 0; index < 14; index++) match = g.expireLocalTurn(match);
  assert.equal(match.turn, 2);
  const skipped = g.forfeitTeamSeat(match, 3);
  assert.equal(g.isMatchOver(skipped), false);
  assert.equal(skipped.turn, 2);
  const endAfterSkip = g.expireLocalTurn(skipped);
  assert.equal(endAfterSkip.roundLimitReached, true);
  assert.equal(endAfterSkip.winner, 0);
  assert.equal(endAfterSkip.turnNumber, 16);

  const lastSeat = g.expireLocalTurn(match);
  const settled = g.forfeitTeamSeat(lastSeat, 3);
  assert.equal(settled.roundLimitReached, true);
  assert.equal(settled.winner, 0);
  assert.deepEqual(g.teamHealth(settled.players), [{ hp: 200, maxHp: 200 }, { hp: 100, maxHp: 200 }]);
});

test('fixed updraft changes the result of the same neutral shot', () => {
  const field = g.simulateShot({ player: 0, angle: 45, power: 65, wind: 0 });
  const removed = g.simulateShot({ player: 0, angle: 45, power: 65, wind: 0, withColumn: false });
  assert.equal(field.outcome, 'hit');
  assert.equal(field.hitIndex, 1);
  assert.equal(field.usedColumn, true);
  assert.deepEqual(field.impact, [803.261,368.079]);
  assert.equal(removed.outcome, 'terrain');
  assert.equal(removed.hitIndex, null);
  assert.equal(removed.usedColumn, false);
  assert.deepEqual(removed.impact, [735.204,400.716]);
});

test('low shot is stopped by the berm and high-power miss is cleanly clipped', () => {
  const low = g.simulateShot({ player: 0, angle: 15, power: 65 });
  assert.equal(low.outcome, 'terrain');
  assert.equal(low.usedColumn, false);
  const [x,y] = low.impact;
  assert.ok(x > 400 && x < 460 && y >= g.groundYAt(x));
  for (const [u,v] of low.points.slice(0,-1)) assert.ok(v < g.groundYAt(u));
  const far = g.simulateShot({ player: 0, angle: 45, power: 100 });
  assert.equal(far.outcome, 'offboard');
  assert.equal(far.hitIndex, null);
  assert.ok(far.impact[0] > g.WIDTH);
  assert.ok(far.points.slice(0,-1).every(([px]) => px < g.WIDTH));
});

test('constant aim demonstrates horizontal wind without affecting the pull mid-shot', () => {
  for (const [wind, landing] of [[-2,703.573],[2,955.016]]) {
    const p = g.simulateShot({ player: g.SPAWNS[0], angle: 45, power: 65, wind });
    assert.equal(p.outcome, 'terrain');
    assert.equal(p.hitIndex, null);
    assert.equal(p.impact[0], landing);
  }
});

test('both sides have mirrored trace and hit opportunities across the preview wind values', () => {
  for (const wind of [0,2,-2,1,-1]) for (const [angle,power] of [[15,1],[15,65],[45,65],[45,100],[85,100]]) {
    const a = g.simulateShot({ player: 0, angle, power, wind });
    const b = g.simulateShot({ player: 1, angle, power, wind: -wind });
    assert.equal(a.outcome, b.outcome);
    assert.equal(a.hitIndex, b.hitIndex === null ? null : 1 - b.hitIndex);
    assert.equal(a.usedColumn, b.usedColumn);
    assert.equal(a.points.length, b.points.length);
    for (let k = 0; k < a.points.length; k++) {
      within(a.points[k][0] + b.points[k][0], g.WIDTH);
      assert.equal(a.points[k][1], b.points[k][1]);
    }
  }
});

test('hotseat alternates every valid action including misses and shares wind each pair', () => {
  let s = g.createMatch('local');
  const seen = [];
  for (let i = 0; i < 6; i++) {
    const before = s;
    s = g.fire(s, aim(15, 1, i + 1));
    assert.notStrictEqual(s, before);
    seen.push([s.lastShot.player, s.lastShot.turnNumber, s.lastShot.wind]);
    assert.equal(s.lastShot.outcome, 'terrain');
    assert.equal(s.lastShot.damage, 0);
  }
  assert.deepEqual(seen, [[0,1,0],[1,2,0],[0,3,2],[1,4,2],[0,5,-2],[1,6,-2]]);
  assert.deepEqual(s.players.map(p => p.hp), [100,100]);
});

test('local direct hits reduce only opponent HP, stop on a 0-index winner, and reset cleanly', () => {
  const list = [aim(45,65,1),aim(45,65,2),aim(45,59,3),aim(45,74,4),aim(45,74,5)];
  const s = shots('local', list);
  assert.equal(s.winner, 0);
  assert.equal(s.turn, 0);
  assert.deepEqual(s.players.map(p => p.hp), [32,0]);
  assert.equal(s.lastShot.damage, 32);
  assert.strictEqual(g.fire(s, aim(45,65,6)), s);
  assert.deepEqual(g.resetMatch(s), g.createMatch('local'));
});

test('hotseat B can also win and practice stays on A against dummy', () => {
  const sb = shots('local', [15,65,15,74,15,59].map((power,i) => aim(i%2 ? 45 : 15,power,i+1)));
  assert.equal(sb.winner, 1);
  assert.deepEqual(sb.players.map(p => p.hp), [0,100]);
  const a = shots('practice', [aim(45,65,1),aim(45,59,2),aim(45,74,3)]);
  assert.equal(a.winner, 0);
  assert.equal(a.turn, 0);
  assert.equal(a.players[1].hp, 0);
  assert.equal(g.resetMatch(a).mode, 'practice');
});

test('same seed and commands replay byte-identically after serializing snapshot', () => {
  const commands = Array.from({length:14}, (_, i) => aim(15 + (i * 13) % 71, 1 + (i * 31) % 100, i + 1));
  const first = shots('local', commands, {seed: 13});
  const snap = shots('local', commands.slice(0, 5), {seed: 13});
  const restarted = commands.slice(5).reduce(g.fire, JSON.parse(JSON.stringify(snap)));
  const second = shots('local', commands, {seed: 13});
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.equal(JSON.stringify(first), JSON.stringify(restarted));
  assert.notEqual(g.createMatch('local', {seed: 13}).wind, g.createMatch('local', {seed: 12}).wind);
  assert.equal(g.resetMatch(first).seed, 13);
});

test('command validation, stale turns, and source snapshots remain unchanged', () => {
  const state = g.createMatch('local');
  for (const p of [undefined,null,{},aim(45,0),aim(45,101),aim(45,10.5),aim(14,50),aim(86,50),aim(45.5,50),aim(45,NaN),aim(45,Infinity),aim('45',65),aim(45,65,2)])
    assert.strictEqual(g.fire(state, p), state);
  for (const bad of [undefined,null,{player:-1,angle:45,power:65},{player:0,angle:45,power:65,wind:4}])
    assert.throws(() => g.simulateShot(bad), RangeError);
  const text = JSON.stringify(state), next = g.fire(state, aim(45,65,1));
  assert.equal(g.DIRECT_DAMAGE, 34);
  assert.equal(next.players[1].hp, 66);
  assert.equal(next.players[0].hp, 100);
  assert.equal(next.lastShot.damage, 34);
  assert.equal(JSON.stringify(state), text);
  assert.strictEqual(g.fire(next, aim(45,65,1)), next);
});

test('shot preview is an exact read-only projection of the committed command', () => {
  for (const withColumn of [true,false]) {
    const state = {...g.createMatch('practice'),withColumn};
    const command = aim(45,65,1);
    const pre = g.simulateShot({player:state.players[state.turn],...command,wind:state.wind,withColumn});
    const down = g.fire(state,command).lastShot;
    for (const key of ['points','hitIndex','outcome','usedColumn','impact']) assert.deepEqual(down[key],pre[key]);
    assert.equal(down.wind,state.wind);
    assert.equal(down.withColumn,withColumn);
    assert.equal(state.lastShot,null);
  }
});

test('range of legal aim combinations has bounded paths and consistent endpoint/hit', () => {
  for (const player of [0,1]) for (const angle of [15,31,45,63,85])
    for (const power of [1,25,45,65,85,100]) for (const wind of [-3,0,3]) {
      const p = g.simulateShot({player,angle,power,wind});
      assert.ok(p.points.length >= 2 && p.points.length <= 261);
      assert.deepEqual(p.impact,p.points.at(-1));
      assert.equal(p.points.every(([x,y])=>Number.isFinite(x) && Number.isFinite(y)), true);
      assert.equal(p.hitIndex,p.outcome === 'hit' ? 1-player : null);
    }
});

test('bot produces a deterministic, legal command using public conditions', () => {
  const state = g.fire(g.createMatch('local'), aim(45, 65, 1));
  const { wind, withColumn, seed, turnNumber } = state;
  const publicState = Object.freeze({ wind, withColumn, seed, turnNumber });
  const firstAim = g.planBotShot(publicState, 'normal');
  assert.deepEqual(g.planBotShot({ ...publicState }, 'normal'), firstAim);
  const next = g.fire(state, { ...firstAim, turnNumber });
  assert.notStrictEqual(next, state);
  assert.equal(next.lastShot.player, 1);
  assert.equal(next.lastShot.wind, wind);
  assert.equal(next.turn, 0);
  assert.throws(() => g.planBotShot(publicState, 'invalid'), RangeError);
});

test('easy bot takes longer to aim and hits less often across fixed wind rounds', () => {
  let easyHits = 0;
  let normalHits = 0;
  const winds = [0, 2, -2, 1, -1];
  for (const seed of [0, 1]) {
    for (let round = 0; round < 16; round += 1) {
      const wind = winds[(seed + round) % winds.length];
      const field = { wind, withColumn: true, seed, turnNumber: round * 2 + 2 };
      for (const level of ['easy', 'normal']) {
        const command = g.planBotShot(field, level);
        const result = g.simulateShot({ ...field, player: 1, ...command });
        if (result.outcome !== 'hit') continue;
        if (level === 'easy') easyHits += 1;
        else normalHits += 1;
      }
    }
  }
  assert.ok(g.BOT_LEVELS.easy.aimMs > g.BOT_LEVELS.normal.aimMs);
  assert.ok(easyHits > 0);
  assert.ok(normalHits > easyHits);
  assert.ok(normalHits < 32);
});
