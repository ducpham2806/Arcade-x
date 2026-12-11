import assert from "node:assert/strict";
import test from "node:test";
import { createOnlineService } from "./online-service.mjs";
import { fire } from "./engine.mjs";

function fixture() {
  let time = 1_000;
  const service = createOnlineService(() => time);
  const command = (token, action, fields = {}) => service.command({ action, ...fields }, token);
  const create = () => command(null, "create");
  const read = token => command(token, "state").state;
  const ready = (token, value = true) => command(token, "ready", { ready: value }).state;
  const advance = ms => { time += ms; service.tick(); };
  const join = code => command(null, "join", { code });

  function start(host, ...guests) {
    const players = [host, ...guests];
    players.forEach(token => ready(token));
    command(host, "start");
    advance(1500);
    players.forEach(read);
    advance(1500);
    return read(host);
  }
  return { command, create, read, ready, advance, join, start };
}

test("match summary counts accepted projectiles once, caps damage at HP, freezes and resets on rematch", () => {
  const f = fixture(), host = f.create(), guest = f.join(host.state.code);
  const tokens = [host.token, guest.token];
  let current = f.start(...tokens);
  assert.equal(current.summary, null);
  const startedAt = current.serverNow;
  const powers = [65, 65, 59, 74, 74];
  for (const [index, power] of powers.entries()) {
    const fields = { angle: 45, power, round: current.round, turn: current.match.turnNumber,
      shotId: index.toString(16).padStart(16, "0") };
    const actor = tokens[current.match.turn];
    if (index === 0) {
      assert.throws(() => f.command(guest.token, "shot", fields), { status: 409 });
      assert.throws(() => f.command(actor, "shot", { ...fields, power: -1 }), { status: 400 });
    }
    current = f.command(actor, "shot", fields).state;
    assert.deepEqual(f.command(actor, "shot", fields).state.summary, current.summary);
    f.advance(750);
    tokens.forEach(f.read);
  }
  assert.equal(current.phase, "finished");
  assert.deepEqual(current.summary, { elapsedMs: current.serverNow - startedAt, players: [
    { shots: 3, damage: 100, knockouts: 1 }, { shots: 2, damage: 68, knockouts: 0 },
  ] });
  f.advance(1000);
  for (const token of tokens) assert.deepEqual(f.read(token).summary, current.summary);
  assert.equal(f.command(host.token, "return").state.summary, null);
  const next = f.start(...tokens);
  assert.equal(next.summary, null);
  f.command(guest.token, "leave");
  assert.deepEqual(f.read(host.token).summary, { elapsedMs: 0, players: [
    { shots: 0, damage: 0, knockouts: 0 }, { shots: 0, damage: 0, knockouts: 0 },
  ] });
});

test("authoritative movement rejects replays and wrong turns without extending the deadline", () => {
  const f=fixture(),host=f.create(),guest=f.join(host.state.code);
  const initial=f.start(host.token,guest.token);
  const command={round:initial.round,turn:1,step:0,direction:1};
  assert.throws(()=>f.command(guest.token,"move",command),{status:409});
  assert.throws(()=>f.command(host.token,"move",{...command,step:undefined}),{status:409});
  const moved=f.command(host.token,"move",command).state;
  assert.equal(moved.match.players[0].x,156);
  assert.equal(moved.deadline,initial.deadline);
  assert.throws(()=>f.command(host.token,"move",command),{status:409});
  assert.deepEqual(f.read(guest.token).match,moved.match);
  const second=f.command(host.token,"move",{...command,step:1}).state;
  assert.equal(second.match.players[0].x,168);
  assert.throws(()=>f.command(host.token,"move",{...command,step:2,direction:-1}),{status:409});
  const shot=f.command(host.token,"shot",{round:initial.round,turn:1,angle:45,power:65}).state;
  assert.deepEqual(shot.match.lastShot.points[0],[190,371]);
  assert.equal(shot.match.moveStep,0);
  assert.throws(()=>f.command(guest.token,"move",{...command,turn:2}),{status:409});
  f.advance(750);
  const other=f.command(guest.token,"move",{...command,turn:2,direction:-1}).state;
  assert.equal(other.match.players[1].x,804);
  f.advance(18000);
  assert.throws(()=>f.command(guest.token,"move",{...command,turn:2,step:1}),{status:409});
  assert.equal(f.read(host.token).match.moveStep,0);
});

test("2v2 rooms need four connected ready seats, allow moves into empty opponent slots and reject a fifth", () => {
  const f = fixture();
  assert.throws(() => f.command(null, "create", { teamSize: 5 }), { status: 400 });
  const host = f.command(null, "create", { teamSize: 2 });
  const code = host.state.code;
  assert.equal(host.state.teamSize, 2);
  assert.deepEqual(host.state.seats.map(Boolean), [true, false, false, false]);
  assert.throws(() => f.command(host.token, "map", { map: "missing" }), { status: 400 });
  const guest = f.join(code);
  f.ready(host.token);
  f.ready(guest.token);
  assert.throws(() => f.command(host.token, "start"), { status: 409 });
  const moved = f.command(guest.token, "swap").state;
  assert.equal(moved.side, 2);
  assert.deepEqual(moved.seats.map(Boolean), [true, false, true, false]);
  assert.ok(!moved.seats[0].ready);
  const opponent = f.join(code), second = f.join(code);
  assert.equal(opponent.state.side, 1);
  assert.equal(second.state.side, 3);
  assert.throws(() => f.join(code), { status: 409 });
  assert.throws(() => f.command(guest.token, "swap"), { status: 409 });

  const initial = f.start(host.token, guest.token, opponent.token, second.token);
  assert.equal(initial.deadline - initial.serverNow, 15000);
  assert.deepEqual(initial.match.players.map(player => player.hp), [100, 100, 100, 100]);
  assert.throws(() => f.join(code), { status: 409 });
  const shot = { round: initial.round, turn: 1, angle: 35, power: 66 };
  assert.throws(() => f.command(guest.token, "shot", shot), { status: 409 });
  const next = f.command(host.token, "shot", shot).state;
  assert.equal(next.match.turn, 1);
  for (const player of [guest, opponent, second]) assert.deepEqual(f.read(player.token).match, next.match);
});

test("an accepted shot receipt is private and acknowledges resends without repeating the shot", () => {
  const f = fixture();
  const host = f.create();
  const guest = f.join(host.state.code);
  f.start(host.token, guest.token);
  const shot = { round: 1, turn: 1, angle: 45, power: 65, shotId: "c0ffee0099abcdef" };
  assert.throws(() => f.command(host.token, "shot", { ...shot, shotId: "too-short" }), { status: 400 });
  const accepted = f.command(host.token, "shot", shot).state;
  assert.equal(accepted.shotReceipt, shot.shotId);
  assert.deepEqual(accepted.match.players.map(player => player.hp), [100, 66]);
  assert.ok(!Object.hasOwn(f.read(guest.token), "shotReceipt"));
  f.advance(750);
  const current = f.command(guest.token, "shot", { round: 1, turn: 2, angle: 45, power: 1 }).state;
  const replay = f.command(host.token, "shot", { ...shot, power: 99 }).state;
  assert.equal(replay.shotReceipt, shot.shotId);
  assert.deepEqual(replay.match, current.match);
  assert.throws(() => f.command(host.token, "shot", { ...shot, turn: 3 }), { status: 409 });
  assert.throws(() => f.command(host.token, "shot", { ...shot, shotId: "0000000000000001" }), { status: 409 });

  f.command(guest.token, "leave");
  const finished = f.command(host.token, "shot", shot).state;
  assert.equal(finished.phase, "finished");
  assert.equal(finished.shotReceipt, shot.shotId);
  f.command(host.token, "return");
  const replacement = f.join(host.state.code);
  const rematch = f.start(host.token, replacement.token);
  assert.equal(rematch.round, 2);
  assert.ok(!Object.hasOwn(rematch, "shotReceipt"));
  assert.throws(() => f.command(host.token, "shot", shot), { status: 409 });
});

test("only a private host can select calm wind and changing it invalidates the ready check", () => {
  const f = fixture();
  const host = f.create();
  const guest = f.join(host.state.code);
  assert.throws(() => f.command(guest.token, "wind", { windPreset: "calm" }), { status: 409 });
  assert.throws(() => f.command(host.token, "wind", { windPreset: "missing" }), { status: 400 });
  f.ready(host.token);
  f.ready(guest.token);
  f.command(host.token, "start");
  assert.equal(f.command(host.token, "wind", { windPreset: "map" }).state.phase, "countdown");
  const changed = f.command(host.token, "wind", { windPreset: "calm" }).state;
  assert.equal(changed.phase, "lobby");
  assert.ok(changed.seats.every(seat => !seat.ready));
  assert.equal(f.read(guest.token).windPreset, "calm");
  const initial = f.start(host.token, guest.token);
  assert.equal(initial.match.windPreset, "calm");
  assert.throws(() => f.command(host.token, "wind", { windPreset: "map" }), { status: 409 });
  f.command(host.token, "shot", { round: 1, turn: 1, angle: 45, power: 65 });
  f.advance(750);
  const next = f.command(guest.token, "shot", { round: 1, turn: 2, angle: 45, power: 65 }).state;
  assert.equal(next.match.wind, 0);
  assert.deepEqual(next.match.players.map(player => player.hp), [66, 66]);
  assert.deepEqual(f.read(host.token).match, next.match);

  const first = f.command(null, "queue");
  f.command(null, "queue");
  assert.throws(() => f.command(first.token, "wind", { windPreset: "calm" }), { status: 409 });
  assert.equal(f.read(first.token).windPreset, "map");
});

test("2v2 keeps the surviving teammate active after a disconnect expires and transfers the host", () => {
  const f = fixture();
  const a = f.command(null, "create", { teamSize: 2 });
  const [b, c, d] = Array.from({ length: 3 }, () => f.join(a.state.code));
  f.start(a.token, b.token, c.token, d.token);
  f.advance(15001);
  const skipped = f.read(b.token);
  assert.equal(skipped.match.turn, 1);
  assert.equal(skipped.seats[0].connected, false);
  f.read(c.token);
  f.read(d.token);
  f.advance(15000);
  assert.throws(() => f.read(a.token), { status: 401 });
  const after = f.read(b.token);
  assert.equal(after.role, "host");
  assert.equal(after.seats[0], null);
  assert.equal(after.match.players[0].hp, 0);
  assert.equal(after.match.players[2].hp, 100);
  assert.equal(after.match.winner, null);
  assert.equal(after.phase, "playing");
  assert.throws(() => f.join(a.state.code), { status: 409 });
  f.command(c.token, "leave");
  const result = f.read(d.token);
  assert.equal(result.phase, "finished");
  assert.equal(result.result, "forfeit");
  assert.equal(result.match.winner, 1);
  f.command(b.token, "return");
  assert.equal(f.join(a.state.code).state.side, 0);
});

test("2v2 publishes a final HP result for either a shot or an expired last turn", () => {
  for (const lastTurn of ["shot", "timeout", "leave"]) {
    const f = fixture();
    const host = f.command(null, "create", { teamSize: 2 });
    const code = host.state.code;
    const players = [host, f.join(code), f.join(code), f.join(code)].map(player => player.token);
    f.start(...players);
    for (let turn = 1; turn <= 15; turn++) {
      const current = f.read(players[0]);
      assert.equal(current.match.turnNumber, turn);
      assert.equal(current.phase, "playing");
      f.advance(current.deadline - current.serverNow);
      players.forEach(f.read);
    }
    const current = f.read(players[0]);
    assert.equal(current.match.turn, 3);
    const shot = { round: 1, turn: 16, angle: 35, power: 57 };
    if (lastTurn === "shot") f.command(players[3], "shot", shot);
    if (lastTurn === "timeout") f.advance(current.deadline - current.serverNow);
    if (lastTurn === "leave") f.command(players.pop(), "leave");
    const ended = f.read(players[0]);
    assert.equal(ended.phase, "finished");
    assert.equal(ended.result, "roundLimit");
    assert.equal(ended.deadline, null);
    assert.equal(ended.match.winner, { shot: 1, timeout: null, leave: 0 }[lastTurn]);
    for (const token of players) assert.deepEqual(f.read(token).match, ended.match);
    assert.throws(() => f.command(players[0], "shot", { ...shot, turn: 17 }), { status: 409 });
    f.command(players[0], "return");
    if (lastTurn === "leave") players.push(f.join(code).token);
    const rematch = f.start(...players);
    assert.equal(rematch.match.roundLimit, 4);
    assert.equal(rematch.match.windRound, 0);
    assert.equal(rematch.match.turn, 1);
    assert.deepEqual(rematch.match.players.map(player => player.hp), [100, 100, 100, 100]);
  }
});

test("private rooms resize within team capacities and cancel an active countdown", () => {
  const f = fixture();
  const { token: host, state: { code } } = f.command(null, "create", { teamSize: 2 });
  const guests = [f.join(code), f.join(code), f.join(code)].map(player => player.token);
  assert.throws(() => f.command(guests[0], "size", { teamSize: 4 }), { status: 409 });
  assert.throws(() => f.command(host, "size", { teamSize: 1 }), { status: 409 });
  for (const token of [host, ...guests]) f.ready(token);
  f.command(host, "start");
  const expanded = f.command(host, "size", { teamSize: 4 }).state;
  assert.equal(expanded.phase, "lobby");
  assert.equal(expanded.startsAt, null);
  assert.deepEqual(expanded.seats.map(seat => seat?.ready ?? null), [false, false, false, false, null, null, null, null]);
  const moved = f.command(guests[0], "swap").state;
  assert.equal(moved.side, 4);
  assert.throws(() => f.command(host, "size", { teamSize: 2 }), { status: 409 });
  const shrunk = f.command(host, "size", { teamSize: 3 }).state;
  assert.equal(shrunk.teamSize, 3);
  assert.equal(f.read(guests[0]).side, 4);
  assert.equal(f.read(guests[2]).side, 1);
});

test("3v3 and 4v4 finish four rounds in both private rooms and quick matchmaking", () => {
  for (const size of [3, 4]) for (const quick of [false, true]) {
    const f = fixture();
    const players = [];
    const capacity = size * 2;
    let match;
    if (quick) {
      for (let seat = 0; seat < capacity; seat++) {
        const ticket = f.command(null, "queue", { teamSizes: [size] });
        assert.equal(ticket.state.phase, seat + 1 === capacity ? "countdown" : "queue");
        players.push(ticket.token);
      }
      f.advance(1500);
      players.forEach(f.read);
      f.advance(1500);
      match = f.read(players[0]);
    } else {
      const host = f.command(null, "create", { teamSize: size });
      players.push(host.token);
      for (let seat = 1; seat < capacity; seat++) players.push(f.join(host.state.code).token);
      assert.throws(() => f.join(host.state.code), { status: 409 });
      f.command(host.token, "map", { map: size === 3 ? "ravine" : "pier" });
      match = f.start(...players);
      assert.equal(match.match.map, size === 3 ? "ravine" : "pier");
    }
    assert.equal(match.phase, "playing");
    assert.equal(match.deadline - match.serverNow, 12000);
    assert.equal(match.match.players.length, capacity);
    assert.throws(() => f.command(players[0], "size", { teamSize: 1 }), { status: 409 });
    for (let turn = 0; turn < capacity * 4; turn++) {
      assert.equal(match.match.turn, turn % capacity);
      assert.equal(match.match.windRound, Math.floor(turn / capacity));
      f.advance(match.deadline - match.serverNow);
      players.forEach(f.read);
      match = f.read(players[0]);
    }
    assert.equal(match.phase, "finished");
    assert.equal(match.result, "roundLimit");
    assert.equal(match.match.winner, null);
    assert.deepEqual(match.summary, { elapsedMs: capacity * 4 * 12000,
      players: Array.from({ length: capacity }, () => ({ shots: 0, damage: 0, knockouts: 0 })) });
    for (const player of players) assert.deepEqual(f.read(player).summary, match.summary);
    for (const player of players) assert.deepEqual(f.read(player).match, match.match);
    f.command(players[0], "return");
    const rematch = f.start(...players);
    assert.equal(rematch.match.turn, 1);
    assert.equal(rematch.match.players.length, capacity);
  }
});

test("a shared 3v3 and 4v4 preference is matched once when both groups fill", () => {
  const f = fixture();
  const queue = teamSizes => f.command(null, "queue", { teamSizes });
  const large = Array.from({ length: 7 }, () => queue([4]));
  const small = Array.from({ length: 5 }, () => queue([3]));
  const flexible = queue([3, 4]);
  assert.equal(flexible.state.teamSize, 4);
  assert.equal(flexible.state.side, 7);
  for (const player of large) assert.equal(f.read(player.token).code, flexible.state.code);
  for (const player of small) assert.equal(f.read(player.token).phase, "queue");
  const sixth = queue([3]);
  assert.equal(sixth.state.teamSize, 3);
  for (const player of small) assert.equal(f.read(player.token).code, sixth.state.code);
  assert.notEqual(f.read(flexible.token).code, sixth.state.code);
});

test("a profile follows its seat, cancels a changed countdown and leaves shot physics identical", () => {
  const f = fixture();
  for (const profile of [null, { nickname: "<tag>" }, { nickname: "Tên\u202e đảo" }, { nickname: "a".repeat(19) }, { trail: "other" },
    { wing: "paper-bird" }, { outfit: null }, { weaponSkin: "unlisted" }, { pet: ["paper-bird"] }]) {
    assert.throws(() => f.command(null, "create", { profile }), { status: 400 });
  }
  const host = f.command(null, "create", { profile: { nickname: "  Gió   Sớm ", trail: "jade", wing: "copper", outfit: "copper-coat" } });
  const guest = f.join(host.state.code);
  const hostProfile = { nickname: "Gió Sớm", trail: "jade", wing: "copper", outfit: "copper-coat" };
  assert.deepEqual(guest.state.seats[0].profile, hostProfile);
  f.ready(host.token);
  f.ready(guest.token);
  f.command(host.token, "start");
  const unchanged = f.command(host.token, "profile", { profile: { ...hostProfile, pet: "base" } }).state;
  assert.equal(unchanged.phase, "countdown");
  const guestProfile = { nickname: "", trail: "base", pet: "paper-bird", weaponSkin: "sunrise" };
  const changed = f.command(guest.token, "profile", { profile: guestProfile, side: 0 }).state;
  assert.equal(changed.phase, "lobby");
  assert.deepEqual(changed.seats.map(seat => seat.ready), [true, false]);
  assert.deepEqual(f.read(host.token).seats.map(seat => seat.profile), [hostProfile, guestProfile]);
  f.command(host.token, "swap");
  const initial = f.start(host.token, guest.token);
  assert.deepEqual(initial.match.profiles, [guestProfile, hostProfile]);
  assert.throws(() => f.command(guest.token, "profile", { profile: { nickname: "Mây tối" } }), { status: 409 });
  const aim = { round: 1, turn: 1, angle: 45, power: 65 };
  const played = f.command(guest.token, "shot", { ...aim, profile: hostProfile }).state.match;
  const { profiles, ...baseline } = initial.match;
  assert.deepEqual(played, { ...fire(baseline, aim), profiles });
  assert.deepEqual(f.read(host.token).match.profiles, [guestProfile, hostProfile]);
});

test("quick requeue keeps the same profile attached to its search ticket", () => {
  const f = fixture();
  const profile = { nickname: "Mây Nhỏ", trail: "amber", pet: "paper-bird" };
  const first = f.command(null, "queue", { profile });
  const second = f.command(null, "queue");
  assert.equal(second.state.phase, "countdown");
  f.command(second.token, "cancel");
  const requeued = f.read(first.token);
  assert.equal(requeued.phase, "queue");
  assert.deepEqual(requeued.profile, profile);
  const replacement = f.command(null, "queue");
  assert.equal(replacement.state.phase, "countdown");
  assert.deepEqual(replacement.state.seats[0].profile, profile);
});

test("private room authorizes two seats and moves host by identity across swaps and departures", () => {
  const f = fixture();
  const a = f.create();
  assert.match(a.state.code, /^[A-F0-9]{6}$/);
  const b = f.join(a.state.code.toLowerCase());
  assert.deepEqual(b.state.seats.map(seat => seat.host), [true, false]);
  assert.ok(!JSON.stringify(b.state).includes(a.token));
  assert.throws(() => f.join(a.state.code), { status: 409 });
  assert.throws(() => f.read("not-a-session"), { status: 401 });
  assert.throws(() => f.command(b.token, "start"), { status: 409 });
  assert.throws(() => f.command(a.token, "start"), { status: 409 });

  f.ready(a.token);
  f.ready(b.token);
  const countdown = f.command(a.token, "start").state;
  assert.equal(countdown.phase, "countdown");
  const swapped = f.command(a.token, "swap").state;
  assert.equal(swapped.phase, "lobby");
  assert.equal(swapped.side, 1);
  assert.deepEqual(swapped.seats.map(seat => seat.ready), [false, false]);
  f.ready(a.token);
  f.ready(b.token);
  f.command(a.token, "start");
  assert.equal(f.ready(b.token, false).phase, "lobby");
  f.ready(a.token);
  f.ready(b.token);
  f.command(a.token, "start");
  f.command(a.token, "leave");
  assert.equal(f.read(b.token).phase, "lobby");
  assert.equal(f.read(b.token).role, "host");
  assert.equal(f.join(a.state.code).state.side, 1);
});

test("authoritative game accepts one shot per turn, settles both clients equally and alternates the opener", () => {
  const f = fixture();
  const a = f.command(null, "create", { secondary: "dart" });
  const b = f.command(null, "join", { code: a.state.code, secondary: "bolt" });
  const initial = f.start(a.token, b.token);
  assert.equal(initial.round, 1);
  assert.equal(initial.match.turn, 0);
  const shot = { round: 1, turn: 1, angle: 45, power: 65 };
  assert.throws(() => f.command(b.token, "shot", shot), { status: 409 });
  assert.throws(() => f.command(a.token, "shot", { ...shot, power: 999 }), { status: 400 });
  assert.throws(() => f.command(a.token, "shot", { ...shot, round: 0 }), { status: 409 });
  const first = f.command(a.token, "shot", shot).state;
  assert.throws(() => f.command(a.token, "shot", shot), { status: 409 });
  assert.throws(() => f.command(b.token, "shot", { ...shot, turn: 2 }), { status: 409 });
  assert.deepEqual(f.read(b.token).match, first.match);

  for (const [index, power] of [65, 59, 74, 74].entries()) {
    f.advance(750);
    const player = index % 2 === 0 ? b : a;
    f.command(player.token, "shot", { ...shot, turn: index + 2, power });
  }
  const result = f.read(b.token);
  assert.equal(result.phase, "finished");
  assert.equal(result.match.winner, 0);
  assert.deepEqual(result.match.players.map(player => player.hp), [32, 0]);
  f.command(b.token, "return");
  assert.ok(f.read(a.token).seats.every(seat => !seat.ready));
  const next = f.start(a.token, b.token);
  assert.equal(next.round, 2);
  assert.equal(next.match.turn, 1);
  assert.deepEqual(next.match.players.map(player => player.hp), [100, 100]);
  assert.deepEqual(next.match.players.map(player => player.ammo), [{ dart: 2 }, { bolt: 2 }]);
});

test("changing a private room map clears countdown and locks the arena into both match snapshots", () => {
  const f = fixture();
  const host = f.create(), guest = f.join(host.state.code);
  assert.throws(() => f.command(guest.token, "map", { map: "ravine" }), { status: 409 });
  assert.throws(() => f.command(host.token, "map", { map: "missing" }), { status: 400 });
  f.ready(host.token);
  f.ready(guest.token);
  f.command(host.token, "start");
  const changed = f.command(host.token, "map", { map: "ravine" }).state;
  assert.equal(changed.phase, "lobby");
  assert.equal(changed.startsAt, null);
  assert.ok(changed.seats.every(seat => !seat.ready));
  assert.equal(f.read(guest.token).map, "ravine");

  f.ready(host.token);
  const noChange = f.command(host.token, "map", { map: "ravine" }).state;
  assert.equal(noChange.seats[0].ready, true);
  const initial = f.start(host.token, guest.token);
  assert.equal(initial.match.map, "ravine");
  assert.throws(() => f.command(host.token, "map", { map: "workshop" }), { status: 409 });
  const shot = f.command(host.token, "shot", { round: 1, turn: 1, angle: 45, power: 73, map: "workshop" }).state;
  assert.equal(shot.match.lastShot.map, "ravine");
  assert.equal(shot.match.lastShot.damage, 34);
  assert.deepEqual(f.read(guest.token).match, shot.match);
});

test("the server validates the cloud weapon and shares ammunition with both seats", () => {
  const f = fixture();
  const host = f.create(), guest = f.join(host.state.code);
  f.start(host.token, guest.token);
  const cmd = { round: 1, turn: 1, angle: 45, power: 68 };
  assert.throws(() => f.command(host.token, "shot", { ...cmd, weapon: "unknown" }), { status: 400 });
  const first = f.command(host.token, "shot", { ...cmd, weapon: "cloud", damage: 999, ammo: 99 }).state;
  assert.equal(first.match.lastShot.damage, 7);
  assert.deepEqual(first.match.players.map(player => player.ammo.cloud), [1, 2]);
  assert.deepEqual(f.read(guest.token).match, first.match);
  assert.throws(() => f.command(host.token, "shot", { ...cmd, weapon: "cloud" }), { status: 409 });
});

test("the server rejects a kite dart above its angle cap with ammo and turn intact", () => {
  const f = fixture();
  const host = f.create(), guest = f.join(host.state.code);
  f.command(host.token, "loadout", { secondary: "dart" });
  const round = f.start(host.token, guest.token);
  const cmd = { round: round.round, turn: 1, angle: 45, power: 56, weapon: "dart" };
  assert.throws(() => f.command(host.token, "shot", { ...cmd, angle: 61 }), { status: 400 });
  assert.equal(f.read(host.token).match.turnNumber, 1);
  assert.deepEqual(f.read(host.token).match.players[0].ammo, { dart: 2 });
  const first = f.command(host.token, "shot", cmd).state;
  assert.equal(first.match.lastShot.damage, 39);
  assert.deepEqual(f.read(guest.token).match.players[0].ammo, { dart: 1 });
});

test("changing a loadout unsets only that player's readiness and locks the final selection", () => {
  const f = fixture();
  const host = f.create(), guest = f.join(host.state.code);
  assert.throws(() => f.command(guest.token, "loadout", { secondary: "seed" }), { status: 400 });
  f.ready(host.token);
  f.ready(guest.token);
  f.command(host.token, "start");
  const unchanged = f.command(guest.token, "loadout", { secondary: "cloud" }).state;
  assert.equal(unchanged.phase, "countdown");
  assert.ok(unchanged.seats[1].ready);
  const changed = f.command(guest.token, "loadout", { secondary: "dart", side: 0 }).state;
  assert.equal(changed.phase, "lobby");
  assert.equal(changed.startsAt, null);
  assert.deepEqual(changed.seats.map(seat => [seat.secondary, seat.ready]), [["cloud", true], ["dart", false]]);
  assert.deepEqual(f.read(host.token).seats, changed.seats);
  assert.throws(() => f.command(host.token, "start"), { status: 409 });
  const swapped = f.command(host.token, "swap").state;
  assert.deepEqual(swapped.seats.map(seat => seat.secondary), ["dart", "cloud"]);
  const round = f.start(host.token, guest.token);
  assert.deepEqual(round.match.players.map(player => player.ammo), [{ dart: 2 }, { cloud: 2 }]);
  assert.throws(() => f.command(guest.token, "loadout", { secondary: "bolt" }), { status: 409 });
  const aim = { round: round.round, turn: 1, angle: 45, power: 56 };
  assert.throws(() => f.command(guest.token, "shot", { ...aim, weapon: "cloud", secondary: "cloud" }), { status: 400 });
  assert.deepEqual(f.read(guest.token).match, round.match);
  const shot = f.command(guest.token, "shot", { ...aim, weapon: "dart" }).state;
  assert.deepEqual(shot.match.players.map(player => player.ammo), [{ dart: 1 }, { cloud: 2 }]);
  assert.deepEqual(f.read(host.token).match, shot.match);
});

test("pier panels break only on the authoritative impact and persist across seat snapshots", () => {
  const f = fixture();
  const host = f.create(), guest = f.join(host.state.code);
  f.command(host.token, "map", { map: "pier" });
  const match = f.start(host.token, guest.token);
  assert.deepEqual(match.match.brokenPanels, []);
  const cmd = { round: match.round, turn: 1, angle: 27, power: 93, weapon: "cloud" };
  const first = f.command(host.token, "shot", { ...cmd, brokenPanels: ["left", "right"] }).state;
  assert.equal(first.match.lastShot.brokenPanel, "left");
  assert.deepEqual(first.match.brokenPanels, ["left"]);
  assert.deepEqual(f.read(guest.token).match, first.match);
  f.advance(750);
  const second = f.command(guest.token, "shot", { ...cmd, turn: 2 }).state;
  assert.deepEqual(second.match.brokenPanels, ["left", "right"]);
  assert.deepEqual(f.read(host.token).match, second.match);
  assert.throws(() => f.command(host.token, "map", { map: "ravine" }), { status: 409 });
});

test("the server shares the drop and uses the lower launch point on the next turn", () => {
  const f = fixture();
  const host = f.create(), guest = f.join(host.state.code);
  f.command(host.token, "map", { map: "pier" });
  f.command(host.token, "loadout", { secondary: "bolt" });
  const initial = f.start(host.token, guest.token);
  const first = f.command(host.token, "shot", {
    round: initial.round, turn: 1, angle: 45, power: 74, weapon: "bolt", drop: { player: 0, toY: 1 },
  }).state;
  assert.deepEqual(first.match.lastShot.drop, { player: 1, fromY: 372, toY: 428 });
  assert.deepEqual(first.match.players.map(player => player.y), [372, 428]);
  assert.deepEqual(f.read(guest.token).match, first.match);
  f.advance(750);
  const reply = f.command(guest.token, "shot", { round: initial.round, turn: 2, angle: 45, power: 76 }).state;
  assert.deepEqual(reply.match.lastShot.points[0], [794, 419]);
  assert.deepEqual(f.read(host.token).match, reply.match);
});

test("turn expiry keeps HP and a returning player reuses the same seat until the reconnect window ends", () => {
  const f = fixture();
  const a = f.create(), b = f.join(a.state.code);
  const initial = f.start(a.token, b.token);
  f.advance(18_001);
  const skipped = f.read(b.token);
  assert.equal(skipped.match.turnNumber, 2);
  assert.equal(skipped.match.turn, 1);
  assert.deepEqual(skipped.match.players, initial.match.players);
  assert.equal(skipped.seats[0].connected, false);
  assert.deepEqual(f.read(a.token).match, skipped.match);
  f.advance(15_000);
  f.read(b.token);
  f.advance(15_001);
  const result = f.read(b.token);
  assert.equal(result.result, "forfeit");
  assert.equal(result.match.winner, 1);
  assert.equal(result.role, "host");
  assert.throws(() => f.read(a.token), { status: 401 });
});

test("the server resolves tactics, rejects repeated use and restores effects from the same snapshot", () => {
  const f = fixture();
  const a = f.create(), b = f.join(a.state.code);
  f.start(a.token, b.token);
  const aim = { round: 1, turn: 1, angle: 45, power: 65 };
  assert.throws(() => f.command(a.token, "shot", { ...aim, tactic: "extra-damage" }), { status: 400 });
  assert.throws(() => f.command(b.token, "shot", { ...aim, tactic: "ember" }), { status: 409 });
  const shot = f.command(a.token, "shot", { ...aim, tactic: "ember", damage: 999 }).state;
  assert.equal(shot.match.lastShot.damage, 34);
  assert.deepEqual(shot.match.players[1].effects, { ember: 2 });
  assert.deepEqual(f.read(b.token).match, shot.match);
  f.advance(18_751);
  const afterTimeout = f.read(a.token).match;
  assert.deepEqual(f.read(b.token).match, afterTimeout);
  assert.equal(afterTimeout.players[1].hp, 60);
  assert.deepEqual(afterTimeout.players[1].effects, { ember: 1 });
  assert.throws(() => f.command(a.token, "shot", { ...aim, turn: 3, tactic: "ember" }), { status: 400 });
  assert.equal(f.read(a.token).match.turnNumber, 3);
  f.command(b.token, "leave");
  assert.deepEqual(f.read(a.token).summary.players, [
    { shots: 1, damage: 34, knockouts: 0 }, { shots: 0, damage: 0, knockouts: 0 },
  ]);
});

test("queue cancellation and departure before the first match do not strand the other player", () => {
  const f = fixture();
  const gone = f.command(null, "queue");
  assert.equal(gone.state.phase, "queue");
  f.command(gone.token, "leave");
  assert.throws(() => f.command(null, "queue", { secondary: "seed" }), { status: 400 });
  const a = f.command(null, "queue", { secondary: "dart" });
  assert.equal(a.state.phase, "queue");
  const b = f.command(null, "queue");
  assert.equal(b.state.phase, "countdown");
  assert.equal(f.read(a.token).code, b.state.code);
  assert.throws(() => f.join(b.state.code), { status: 404 });
  f.command(b.token, "leave");
  assert.equal(f.read(a.token).phase, "queue");
  const c = f.command(null, "queue", { secondary: "bolt" });
  assert.equal(c.state.phase, "countdown");
  assert.throws(() => f.command(c.token, "loadout", { secondary: "cloud" }), { status: 409 });
  f.advance(1500);
  f.read(a.token);
  f.read(c.token);
  f.advance(1500);
  assert.equal(f.read(a.token).phase, "playing");
  assert.equal(f.read(c.token).side, 1);
  assert.deepEqual(f.read(c.token).match.players.map(player => player.secondary), ["dart", "bolt"]);
});

test("quick search respects size choices and uses a flexible player only once", () => {
  const f = fixture();
  const queue = teamSizes => f.command(null, "queue", { teamSizes });
  for (const invalid of [[], [5], [2, 2], [1, "2"], null]) {
    assert.throws(() => queue(invalid), { status: 400 });
  }
  const duel = queue([1]);
  const squad = [queue([2]), queue([2]), queue([2])];
  assert.deepEqual(f.read(squad[0].token).search, [{ teamSize: 2, connected: 3 }]);
  assert.equal(f.read(duel.token).phase, "queue");
  assert.throws(() => f.command(squad[1].token, "queue", { teamSizes: [1, 2] }), { status: 409 });

  const flexibleDuel = queue([2, 1]);
  assert.equal(flexibleDuel.state.teamSize, 1);
  assert.equal(f.read(duel.token).code, flexibleDuel.state.code);
  for (const ticket of squad) assert.equal(f.read(ticket.token).phase, "queue");
  const flexibleSquad = queue([1, 2]);
  assert.equal(flexibleSquad.state.teamSize, 2);
  assert.equal(flexibleSquad.state.phase, "countdown");
  assert.equal(flexibleSquad.state.side, 3);
  assert.ok(flexibleSquad.state.seats.every(seat => seat?.ready));
  assert.notEqual(flexibleSquad.state.code, flexibleDuel.state.code);
  for (const [index, ticket] of squad.entries()) {
    const state = f.read(ticket.token);
    assert.equal(state.code, flexibleSquad.state.code);
    assert.equal(state.side, index);
  }
});

test("canceling the quick 2v2 countdown returns all other players to search with their preferences", () => {
  const f = fixture();
  const queue = (teamSizes, secondary) => f.command(null, "queue", { teamSizes, secondary });
  const a = queue([2], "dart"), b = queue([2], "bolt"), c = queue([2, 1], "cloud"), d = queue([2], "dart");
  assert.equal(d.state.phase, "countdown");
  assert.throws(() => f.command(a.token, "ready", { ready: false }), { status: 409 });
  assert.throws(() => f.command(a.token, "loadout", { secondary: "cloud" }), { status: 409 });
  assert.throws(() => f.join(d.state.code), { status: 404 });
  f.command(d.token, "cancel");
  assert.throws(() => f.read(d.token), { status: 401 });
  assert.deepEqual(f.read(a.token).search, [{ teamSize: 2, connected: 3 }]);
  assert.deepEqual(f.read(c.token).teamSizes, [2, 1]);
  assert.equal(f.read(b.token).secondary, "bolt");

  const replacement = queue([2], "cloud");
  const players = [a, b, c, replacement];
  f.advance(1500);
  players.forEach(player => assert.equal(f.read(player.token).phase, "countdown"));
  f.advance(1500);
  const started = f.read(replacement.token);
  assert.equal(started.phase, "playing");
  assert.deepEqual(started.match.players.map(player => player.secondary), ["dart", "bolt", "cloud", "cloud"]);
  assert.throws(() => f.command(replacement.token, "cancel"), { status: 409 });
  assert.equal(f.read(replacement.token).side, 3);

  f.command(replacement.token, "leave");
  f.command(b.token, "leave");
  assert.equal(f.read(a.token).match.winner, 0);
  assert.equal(f.command(a.token, "return").state.phase, "queue");
  assert.equal(f.read(c.token).phase, "finished");
  assert.deepEqual(f.read(a.token).teamSizes, [2]);
});

test("a stale quick 2v2 seat cannot start a match and reconnecting preserves its search ticket", () => {
  const f = fixture();
  const players = Array.from({ length: 4 }, () => f.command(null, "queue", { teamSizes: [2] }));
  f.advance(1500);
  for (const player of players.slice(0, 3)) assert.equal(f.read(player.token).phase, "countdown");
  f.advance(1500);
  const waiting = f.read(players[0].token);
  assert.equal(waiting.phase, "queue");
  assert.equal(waiting.search[0].connected, 3);
  const resumed = f.read(players[3].token);
  assert.equal(resumed.phase, "countdown");
  assert.equal(resumed.round, 0);
  assert.deepEqual(resumed.teamSizes, [2]);
  assert.equal(f.read(players[0].token).code, resumed.code);

  for (let interval = 0; interval < 3; interval++) {
    f.advance(10000);
    for (const player of players.slice(0, 3)) assert.equal(f.read(player.token).phase, "queue");
  }
  assert.throws(() => f.read(players[3].token), { status: 401 });
  assert.equal(f.read(players[0].token).search[0].connected, 3);
  const replacement = f.command(null, "queue", { teamSizes: [2] });
  assert.equal(replacement.state.phase, "countdown");
  assert.equal(f.read(players[0].token).code, replacement.state.code);
});

test("prepared sessions occupy no room or queue seat and expire without affecting other players", () => {
  const f = fixture();
  const prepared = f.command(null, "prepare");
  assert.equal(prepared.state, null);
  assert.equal(f.read(prepared.token), null);
  const waiting = f.command(null, "queue");
  assert.equal(waiting.state.phase, "queue");
  assert.equal(waiting.state.search[0].connected, 1);
  f.advance(30_000);
  assert.throws(() => f.read(prepared.token), error => error.status === 401);
});

test("quick match uses admission order, even when the later player prepared first", () => {
  const f = fixture();
  const prepared = f.command(null, "prepare");
  const first = f.command(null, "queue");
  const second = f.command(prepared.token, "queue");
  assert.equal(second.state.phase, "countdown");
  assert.equal(f.read(first.token).side, 0);
  assert.equal(second.state.side, 1);
});

for (const action of ["create", "join", "queue"]) test(`prepared ${action} retries keep one seat and reject a different admission`, () => {
  const f = fixture();
  const host = action === "join" ? f.create() : null;
  const { token } = f.command(null, "prepare");
  const fields = action === "join" ? { code: host.state.code } : action === "queue" ? { teamSizes: [2, 4] } : { teamSize: 2 };
  const initial = f.command(token, action, fields);
  const again = f.command(token, action, fields);
  assert.equal(again.token, token);
  assert.deepEqual(again.state, initial.state);
  if (action === "queue") assert.equal(again.state.search[0].connected, 1);
  else assert.equal(again.state.seats.filter(Boolean).length, host ? 2 : 1);
  assert.throws(() => f.command(token, action, { ...fields, secondary: "dart" }), error => error.status === 409);
  assert.deepEqual(f.read(token), initial.state);
  f.command(token, action === "queue" ? "cancel" : "leave");
  assert.throws(() => f.command(token, action, fields), error => error.status === 401);
});

test("admission retry after Ready or automatic matchmaking does not reopen a lobby or start another search", () => {
  const f = fixture();
  const { token } = f.command(null, "prepare");
  const host = f.command(token, "create");
  const guest = f.join(host.state.code);
  f.ready(token); f.ready(guest.token); f.command(token, "start");
  const before = f.read(token);
  assert.equal(before.phase, "countdown");
  assert.deepEqual(f.command(token, "create").state, before);
  const quick = f.command(null, "prepare");
  f.command(quick.token, "queue");
  f.command(null, "queue");
  const matched = f.read(quick.token);
  assert.equal(matched.phase, "countdown");
  assert.deepEqual(f.command(quick.token, "queue").state, matched);
});

test("invalid admission leaves the prepared session idle and cancellable", () => {
  const f = fixture();
  const { token } = f.command(null, "prepare");
  assert.throws(() => f.command(null, "create", { secondary: null }), { status: 400 });
  assert.throws(() => f.command(token, "create", { secondary: null }), { status: 400 });
  assert.throws(() => f.command(token, "join", { code: "BADBAD" }), error => error.status === 404);
  assert.equal(f.read(token), null);
  assert.throws(() => f.command(token, "queue", { teamSizes: [9] }), error => error.status === 400);
  assert.equal(f.read(token), null);
  f.command(token, "cancel");
  assert.throws(() => f.read(token), error => error.status === 401);
});
