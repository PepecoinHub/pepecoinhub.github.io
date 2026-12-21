import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ROUTINES, TRICKS, tricksReady } from '../docs/meme/pepegochi-tricks.mjs';
import { companionReply } from '../docs/meme/pepegochi-interactions.mjs';
import { MOVES, TRICK_LINES, reactionFor } from '../docs/games/js/pepegochi-room-gestures.mjs';

test('desktop tricks have distinct replies and bounded timelines with real artwork', () => {
  const view = { hasPet: true, playReady: true, adult: true, sprite: 'taskbar/tb_adult_sit.png' };
  assert.ok(tricksReady(view));
  for (const change of [{playReady:false},{adult:false},{warning:true},{sprite:'taskbar/tb_adult_sleepy.png'}])
    assert.equal(tricksReady({...view,...change}),false);
  assert.equal(Object.keys(TRICKS).length,6);
  for (const [id, trick] of Object.entries(TRICKS)) {
    assert.ok(ROUTINES[id]);
    assert.ok(trick.replies.includes(companionReply(view,id).text));
    assert.notEqual(companionReply(view,id,0).text,companionReply(view,id,1).text);
  }
  for (const frames of Object.values(ROUTINES)) {
    assert.ok(new Set(frames.map(f=>f.file)).size >= 3);
    assert.ok(frames.reduce((sum,f)=>sum+f.ms,0) <= 3000);
    for (const {file,ms} of frames) {
      assert.ok(existsSync(new URL('../docs/games/img/pepegochi/' + file,import.meta.url)),file);
      assert.ok(ms >= 80);
    }
  }
});

test('pats rotate, the lamp wakes or settles the frog and every trick ends', () => {
  assert.deepEqual([0,1,2,3].map(i=>reactionFor('frog',i)), ['blush','wink','shy','blush']);
  assert.equal(reactionFor('lava_lamp',0,true),'startled');
  assert.equal(reactionFor('lava_lamp',0,false),'drowsy');
  for (const [name,line] of TRICK_LINES) assert.ok(MOVES[name] && line);
  for (const frames of Object.values(MOVES)) {
    const ms = frames.reduce((sum,f)=>sum+f.ms,0);
    assert.ok(ms > 500 && ms < 3000);
  }
});
