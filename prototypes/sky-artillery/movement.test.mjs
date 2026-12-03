import assert from 'node:assert/strict';
import test from 'node:test';
import { createMatch, movePlayer, fire, expireLocalTurn, forfeitTeamSeat, resetMatch, simulateShot, planBotShot, MOVEMENT, groundYAt } from './engine.mjs';

test('movement spends at most two steps per turn, retains position and rejects stale commands', () => {
  const initial=createMatch('local');
  const first=movePlayer(initial,{direction:1,step:0,turnNumber:1});
  assert.equal(first.players[0].x,156);
  assert.equal(initial.players[0].x,144);
  assert.equal(first.turnNumber,1);
  assert.equal(first.wind,initial.wind);
  assert.strictEqual(movePlayer(first,{direction:1,step:0}),first);
  const second=movePlayer(first,{direction:1});
  assert.equal(second.players[0].x,168);
  assert.strictEqual(movePlayer(second,{direction:-1}),second);
  for(const direction of [0,2,'1',NaN]) assert.strictEqual(movePlayer(initial,{direction}),initial);
  const fired=fire(second,{angle:45,power:65});
  assert.deepEqual(fired.lastShot.points[0],[190,371]);
  assert.equal(fired.moveStep,0);
  assert.equal(fired.players[0].x,168);
  assert.strictEqual(movePlayer(fired,{direction:1,turnNumber:1}),fired);
  assert.equal(movePlayer(fired,{direction:-1}).players[1].x,804);
  const back=expireLocalTurn(fired);
  assert.strictEqual(movePlayer(back,{direction:1}),back,'cannot leave home lane');
  assert.equal(movePlayer(back,{direction:-1}).players[0].x,156);
  assert.deepEqual(resetMatch(second),initial);
  const practice=createMatch('practice');
  assert.strictEqual(movePlayer(practice,{direction:1}),practice);
});

test('movement uses slope height and does not walk through neighbors or climb a broken deck', () => {
  const slope={...createMatch('local',{map:'ravine',teamSize:4}),turn:2};
  const next=movePlayer(slope,{direction:1});
  assert.equal(next.players[2].y,groundYAt(252,'ravine')-20);
  const crowded={...slope,players:slope.players.map(p=>p.id===0?{...p,x:220}:p)};
  assert.strictEqual(movePlayer(crowded,{direction:-1}),crowded);
  const pier=createMatch('local',{map:'pier'});
  const moved=movePlayer(pier,{direction:1});
  const shot=fire(moved,{angle:64,power:1,weapon:'bolt'});
  assert.ok(shot.brokenPanels.includes('deck-left'));
  assert.equal(shot.players[0].x,156);
  assert.equal(shot.players[0].y,428);
  const below=expireLocalTurn(shot);
  assert.equal(movePlayer(below,{direction:-1}).players[0].y,428);
  const edge=movePlayer({...createMatch('local',{map:'pier',teamSize:4}),turn:4,brokenPanels:['deck-left']},{direction:1});
  assert.strictEqual(movePlayer(edge,{direction:1}),edge);
});

test('simulation and bot aiming use moved shooters and targets, not their spawns', () => {
  let state=movePlayer(createMatch('local'),{direction:1});
  state=expireLocalTurn(state);
  state=movePlayer(state,{direction:-1});
  const aim=planBotShot(state,'normal');
  const predicted=simulateShot({...aim,player:1,wind:state.wind,withColumn:state.withColumn,map:state.map,players:state.players});
  const fired=fire(state,aim);
  assert.deepEqual(fired.lastShot.impact,predicted.impact);
  assert.deepEqual(fired.lastShot.points[0],[782,371]);
  assert.equal(predicted.outcome,'hit');
});

test('a forfeited active seat gives the next player a fresh movement allowance', () => {
  const state=movePlayer(createMatch('local',{teamSize:2}),{direction:1});
  const next=forfeitTeamSeat(state,0);
  assert.equal(next.turn,1);
  assert.equal(next.moveStep,0);
  assert.equal(movePlayer(next,{direction:-1}).moveStep,1);
  assert.equal(MOVEMENT.steps,2);
});

test('all seats can move on every map and each successive turn starts with two steps', () => {
  for(const map of ['workshop','ravine','pier'])for(const teamSize of [1,2,3,4]){
    let state=createMatch('local',{map,teamSize});
    for(let turn=0;turn<teamSize*2;turn++){
      assert.equal(state.moveStep??0,0);
      const moved=[-1,1].map(direction=>movePlayer(state,{direction})).find(next=>next!==state);
      assert.ok(moved,`${map} ${teamSize}v${teamSize} seat ${state.turn}`);
      assert.equal(moved.moveStep,1);
      assert.equal(moved.players.filter((p,i)=>p.x!==state.players[i].x).length,1);
      state=expireLocalTurn(moved);
    }
  }
});
