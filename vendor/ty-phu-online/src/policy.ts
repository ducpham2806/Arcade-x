import { BOARD, isProperty } from './board.ts';
import type { Action, State } from './game.ts';

// Baseline for solo games and regression simulations. Uses ordinary player actions.
export function decide(s: State): Action {
  const p = s.players[s.active]!;
  const here = BOARD[p.position]!;
  switch (s.phase) {
    case 'finished': throw new Error('GAME_OVER');
    case 'roll': return { type: 'roll' };
    case 'buy': return { type: isProperty(here) && p.cash >= here.price + 1000 ? 'buy' : 'pass' };
    case 'debt': {
      const tile = BOARD.findIndex((_, i) => s.deeds[i]?.owner === s.active && !s.deeds[i]?.mortgaged);
      if (tile < 0) throw new Error('NO_LIQUIDITY');
      return { type: s.deeds[tile]!.level ? 'sell' : 'mortgage', tile };
    }
    case 'manage': {
      const tile = BOARD.findIndex((t, i) => {
        const d = s.deeds[i];
        return t.kind === 'land' && d?.owner === s.active && !d.mortgaged &&
          d.level < Math.min(5, Math.ceil(s.round / 3)) && p.cash >= t.build + 4000;
      });
      return tile < 0 ? { type: 'end' } : { type: 'build', tile };
    }
  }
}
