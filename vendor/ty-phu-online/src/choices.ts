import { BOARD, isProperty, RULES } from './board.ts';
import type { Action, State } from './game.ts';
const verbs = {
  roll: 'Tung xúc xắc', end: 'Hết lượt', buy: 'Mua', pass: 'Bỏ qua',
  build: 'Xây', sell: 'Bán một cấp', mortgage: 'Thế chấp', redeem: 'Chuộc',
};
export function options(s: State): Action[] {
  if (s.phase === 'roll') return [{type:'roll'}];
  if (s.phase === 'buy') return [{type:'buy'}, {type:'pass'}];
  const items: Action[] = s.phase === 'manage' ? [{type:'end'}] : [];
  BOARD.forEach((t, tile) => {
    const d = s.deeds[tile];
    if (d?.owner !== s.active || !isProperty(t)) return;
    if (s.phase === 'manage') {
      if (d.mortgaged) items.push({type:'redeem',tile});
      else if (t.kind === 'land' && d.level + 1 < RULES.rentSteps.length) items.push({type:'build',tile});
    }
    if (!d.mortgaged) items.push({type:d.level ? 'sell' : 'mortgage',tile});
  });
  return items;
}
export function label(s: State, a: Action) {
  const t = BOARD['tile' in a ? a.tile : s.players[s.active]!.position]!;
  if (a.type === 'buy' && isProperty(t)) return 'Mua ' + t.name + ' (' + t.price + ')';
  if (!('tile' in a) || !isProperty(t)) return verbs[a.type];
  const amount = a.type === 'mortgage' ? t.price / 2 : a.type === 'redeem'
    ? t.price * RULES.redemptionPercent / 200 : t.kind === 'land' ? t.build / (a.type === 'sell' ? 2 : 1) : 0;
  return verbs[a.type] + ' ' + t.name + ' (' + amount + ')';
}
