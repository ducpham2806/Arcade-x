// Uniform draws in both Node 24 and browsers. Discard the incomplete final bucket.
export function randomInt(max: number): number {
  const limit = 2 ** 32 - (2 ** 32 % max);
  const bytes = new Uint32Array(1);
  do { globalThis.crypto.getRandomValues(bytes); } while (bytes[0]! >= limit);
  return bytes[0]! % max;
}
import { BOARD, CARDS, isProperty, RULES, STATION } from './board.ts';

type Player = { name: string; bot: boolean; cash: number; position: number; detained: boolean; out: boolean };
type Deed = { owner: number; level: number; mortgaged: boolean };
type Debt = { amount: number; creditor: number | null };
export type State = {
  players: Player[];
  deeds: Partial<Record<number, Deed>>;
  active: number;
  first: number;
  round: number;
  revision: number;
  doubles: number;
  phase: 'roll' | 'buy' | 'manage' | 'debt' | 'finished';
  debt: Debt | null;
  winners: number[];
};
export type Action =
  | { type: 'roll' | 'buy' | 'pass' | 'end' }
  | { type: 'build' | 'sell' | 'mortgage' | 'redeem'; tile: number };
export type Command = { seat: number; revision: number; action: Action };
export type Event =
  | { type: 'dice'; dice: [number, number] }
  | { type: 'move'; from: number; to: number; passedStart: boolean }
  | { type: 'card'; name: string; amount: number }
  | { type: 'payment'; creditor: number | null; amount: number }
  | { type: 'detained' | 'released' | 'bankrupt'; seat: number };
export type Draw = (exclusiveMax: number) => number;

function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error(reason);
}

export function createGame(names: string[], bots = names.length === 1 ? 1 : 0, draw: Draw = randomInt): State {
  check(names.length >= 1 && Number.isInteger(bots) && bots >= 0 &&
    names.length + bots >= 2 && names.length + bots <= 4, 'INVALID_SEATS');
  const labels = names.map(name => name.trim().normalize('NFC'));
  for (let i = 1; i <= bots; i++) labels.push('Máy ' + i);
  check(labels.every(name => name.length > 0 && name.length <= 32) &&
    new Set(labels).size === labels.length, 'INVALID_NAMES');
  const first = draw(labels.length);
  check(Number.isInteger(first) && first >= 0 && first < labels.length, 'INVALID_DRAW');
  return {
    players: labels.map((name, i) => ({
      name, bot: i >= names.length, cash: RULES.startingCash, position: 0, detained: false, out: false,
    })),
    deeds: {}, first, active: first, round: 1, revision: 0, doubles: 0, phase: 'roll', debt: null, winners: [],
  };
}

export function rent(s: State, id: number, pips: number): number {
  const deed = s.deeds[id];
  const tile = BOARD[id];
  if (!deed || deed.mortgaged || !tile || !isProperty(tile)) return 0;
  if (tile.kind === 'land') {
    const complete = BOARD.every((t, i) => t.kind !== 'land' || t.group !== tile.group ||
      (s.deeds[i]?.owner === deed.owner && !s.deeds[i]?.mortgaged));
    const base = tile.rent * RULES.rentSteps[deed.level]!;
    return complete ? Math.floor(base * 1.5) : base;
  }
  const count = BOARD.filter((t, i) => t.kind === tile.kind &&
    s.deeds[i]?.owner === deed.owner && !s.deeds[i]?.mortgaged).length;
  return tile.kind === 'transit' ? RULES.railRent[count - 1]! : RULES.utilityPerPip[count - 1]! * pips;
}

// Scoring uses purchase value. Only immediately recoverable cash can cover debt.
export function wealth(s: State, seat: number, liquidate = false): number {
  return BOARD.reduce((sum, t, i) => {
    const d = s.deeds[i];
    if (!isProperty(t) || !d || d.owner !== seat) return sum;
    if (d.mortgaged) return liquidate ? sum : sum + t.price - redemption(t.price);
    const value = t.price + (t.kind === 'land' ? t.build * d.level : 0);
    return sum + (liquidate ? value / 2 : value);
  }, s.players[seat]!.cash);
}

function redemption(price: number) {
  return price * RULES.redemptionPercent / 200;
}

function finish(s: State): void {
  const survivors = s.players.flatMap((p, i) => p.out ? [] : [i]);
  const best = Math.max(...survivors.map(i => wealth(s, i)));
  s.winners = survivors.filter(i => wealth(s, i) === best);
  s.phase = 'finished';
}

function advance(s: State, events: Event[]): void {
  s.phase = 'roll';
  if (s.players.filter(p => !p.out).length === 1) return finish(s);
  if (s.doubles && !s.players[s.active]!.out) return;
  s.doubles = 0;
  for (;;) {
    s.active = (s.active + 1) % s.players.length;
    if (s.active === s.first) {
      if (s.round === RULES.maxRounds) return finish(s);
      s.round++;
    }
    const p = s.players[s.active]!;
    if (p.out) continue;
    if (!p.detained) return;
    p.detained = false;
    events.push({ type: 'released', seat: s.active });
  }
}

function settle(s: State, debt: Debt, events: Event[]): void {
  const p = s.players[s.active]!;
  const assets = wealth(s, s.active, true);
  if (p.cash < debt.amount && assets >= debt.amount) {
    s.debt = debt;
    s.phase = 'debt';
    return;
  }
  const amount = Math.min(assets, debt.amount);
  if (debt.creditor !== null) s.players[debt.creditor]!.cash += amount;
  events.push({ type: 'payment', creditor: debt.creditor, amount });
  s.debt = null;
  if (assets < debt.amount) {
    p.cash = 0;
    p.out = true;
    BOARD.forEach((_, i) => { if (s.deeds[i]?.owner === s.active) delete s.deeds[i]; });
    events.push({ type: 'bankrupt', seat: s.active });
    advance(s, events);
  } else {
    p.cash -= amount;
    s.phase = 'manage';
  }
}

function detain(s: State, events: Event[]): void {
  const p = s.players[s.active]!;
  p.detained = true;
  p.position = STATION;
  s.doubles = 0;
  events.push({ type: 'detained', seat: s.active });
}

function roll(s: State, draw: Draw, events: Event[]): void {
  function pick(max: number) {
    const n = draw(max);
    check(Number.isInteger(n) && n >= 0 && n < max, 'INVALID_DRAW');
    return n;
  }
  const p = s.players[s.active]!;
  const a = pick(6) + 1, b = pick(6) + 1;
  events.push({ type: 'dice', dice: [a, b] });
  s.phase = 'manage';
  s.doubles = a === b ? s.doubles + 1 : 0;
  if (s.doubles === 3) return detain(s, events);
  const from = p.position;
  const passedStart = from + a + b >= BOARD.length;
  if (passedStart) p.cash += RULES.salary;
  p.position = (from + a + b) % BOARD.length;
  events.push({ type: 'move', from, to: p.position, passedStart });
  const t = BOARD[p.position]!;
  if (isProperty(t)) {
    const d = s.deeds[p.position];
    if (!d) s.phase = 'buy';
    else if (d.owner !== s.active && !d.mortgaged) {
      settle(s, { amount: rent(s, p.position, a + b), creditor: d.owner }, events);
    }
  } else if (t.kind === 'detain') detain(s, events);
  else if (t.kind === 'festival') p.cash += RULES.festival;
  else if (t.kind === 'chance' || t.kind === 'market') {
    const deck = CARDS[t.kind];
    const [name, amount] = deck[pick(deck.length)]!;
    events.push({ type: 'card', name, amount });
    if (amount >= 0) p.cash += amount;
    else settle(s, { amount: -amount, creditor: null }, events);
  }
}

// The host authenticates the seat and owns draw. Rejects never modify the input.
export function apply(state: State, cmd: Command, draw: Draw = randomInt): { state: State; events: Event[] } {
  check(state.phase !== 'finished', 'GAME_OVER');
  check(cmd.revision === state.revision, 'STALE_COMMAND');
  check(cmd.seat === state.active, 'NOT_YOUR_TURN');
  const s = structuredClone(state);
  const events: Event[] = [];
  const p = s.players[s.active]!;
  const action = cmd.action;
  const spend = (amount: number) => {
    check(p.cash >= amount, 'INSUFFICIENT_FUNDS');
    p.cash -= amount;
  };
  switch (action.type) {
    case 'roll':
      check(s.phase === 'roll', 'WRONG_PHASE');
      roll(s, draw, events);
      break;
    case 'buy':
    case 'pass': {
      check(s.phase === 'buy', 'WRONG_PHASE');
      if (action.type === 'buy') {
        const t = BOARD[p.position]!;
        check(isProperty(t) && !s.deeds[p.position], 'NOT_FOR_SALE');
        spend(t.price);
        s.deeds[p.position] = { owner: s.active, level: 0, mortgaged: false };
      }
      s.phase = 'manage';
      break;
    }
    case 'build':
    case 'sell':
    case 'mortgage':
    case 'redeem': {
      check(s.phase === 'manage' || (s.phase === 'debt' &&
        (action.type === 'sell' || action.type === 'mortgage')), 'WRONG_PHASE');
      const id = action.tile;
      const d = s.deeds[id], t = BOARD[id];
      check(Number.isInteger(id) && t && isProperty(t) && d?.owner === s.active, 'NOT_OWNER');
      switch (action.type) {
        case 'build':
          check(t.kind === 'land' && !d.mortgaged && d.level < RULES.rentSteps.length - 1, 'CANNOT_BUILD');
          spend(t.build);
          d.level++;
          break;
        case 'sell':
          check(t.kind === 'land' && d.level > 0, 'NOTHING_TO_SELL');
          d.level--;
          p.cash += t.build / 2;
          break;
        case 'mortgage':
          check(!d.mortgaged && !d.level, 'CANNOT_MORTGAGE');
          d.mortgaged = true;
          p.cash += t.price / 2;
          break;
        case 'redeem':
          check(d.mortgaged, 'NOT_MORTGAGED');
          spend(redemption(t.price));
          d.mortgaged = false;
          break;
      }
      if (s.debt) settle(s, s.debt, events);
      break;
    }
    case 'end':
      check(s.phase === 'manage', 'WRONG_PHASE');
      advance(s, events);
      break;
    default: throw new Error('UNKNOWN_ACTION');
  }
  s.revision++;
  return { state: s, events };
}
