import { apply, createGame, randomInt, type Action, type Draw, type State, type Event } from './game.ts';

type Step = { action: Action; draws: number[] };
export type Session = {
  humans: number; bots: number; state: State; steps: Step[];
  events: Event[]; seat: number; dice: number[];
};

export function start(humans: number, bots: number, draw: Draw = randomInt): Session {
  if (!Number.isInteger(humans) || humans < 1 || humans > 4) throw Error('INVALID_SEATS');
  const names = Array.from({length:humans}, (_,i)=>humans===1?'Bạn':'Người '+(i+1));
  const state = createGame(names,bots,draw);
  return {humans,bots,state,steps:[],events:[],seat:state.active,dice:[]};
}

// Append only after the engine accepts the command, even if the animation is pending.
export function play(session: Session, action: Action, draw: Draw = randomInt) {
  const {active:seat,revision} = session.state;
  const draws: number[] = [];
  const result = apply(session.state,{seat,revision,action}, max=>{
    const n = draw(max);
    draws.push(n);
    return n;
  });
  session.steps.push({action,draws});
  session.state = result.state;
  session.events = result.events;
  session.seat = seat;
  for (const event of result.events) if (event.type === 'dice') session.dice = event.dice;
  return result;
}

export function encode({humans,bots,state,steps}: Session) {
  return JSON.stringify({version:1,humans,bots,steps,state});
}

// Reconstruct via P1 instead of trusting balances, player names or turn flags in storage.
export function restore(raw: string): Session {
  const data = JSON.parse(raw);
  if (data.version !== 1 || !Array.isArray(data.steps) || data.steps.length !== data.state.revision)
    throw Error('INVALID_SAVE');
  const session = start(data.humans,data.bots,()=>data.state.first);
  for (const step of data.steps) {
    if (!Array.isArray(step.draws)) throw Error('INVALID_DRAWS');
    let i = 0;
    play(session,step.action,()=>step.draws[i++]);
    if (i !== step.draws.length) throw Error('EXTRA_DRAWS');
  }
  if (JSON.stringify(data.state) !== JSON.stringify(session.state)) throw Error('SAVE_MISMATCH');
  return session;
}
