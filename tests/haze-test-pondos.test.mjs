// The tester page /haze-test/pondos.html rewrites the live PondOS in memory. If PondOS changes shape, this fails first.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {testMeme,testHaze,testStorage,swap} from '../docs/haze-test/pondos.mjs';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8'),origin='https://pepecoinhub.com';
const opts={origin,key:'test-key',src:origin+'/meme/meme.js?v=1',tips:'blob:tips'};
test('live meme.js becomes test-only: no live database, live key or live Haze module',()=>{
  const out=testMeme(read('meme/meme.js'),opts);new Function(out);
  assert.doesNotMatch(out,/azbwciqfbsdpwubznncg|sb_publishable_GRB/);assert.match(out,/import\("blob:tips"\)/);assert.match(out,/return '\/haze-test\/pondos\.html'/);
});
test('live Haze modules point to Haze Test only and never use the live storage names',()=>{
  const tips=testHaze(read('games/js/haze-tips.mjs'),{origin,name:'haze-tips.mjs',imports:{'haze-groups.mjs':'blob:g','haze-coins.mjs':'blob:c'}});
  assert.match(tips,/HAZE_ORIGIN = 'https:\/\/test\.hazewallet\.com'/);assert.doesNotMatch(tips,/'https:\/\/hazewallet\.com'/);
  assert.match(tips,/from "blob:g"/);assert.match(tips,/from "blob:c"/);
  for(const name of ['haze-tips.mjs','haze-groups.mjs','haze-coins.mjs'])assert.doesNotMatch(testHaze(read('games/js/'+name),{origin,name,imports:name==='haze-tips.mjs'?{'haze-groups.mjs':'x','haze-coins.mjs':'y'}:{}}),/localStorage|import\.meta/);
});
test('the test copy has no live payment paths: paired frame only, no queue, coins or group tips',()=>{
  const tips=testHaze(read('games/js/haze-tips.mjs'),{origin,name:'haze-tips.mjs',imports:{'haze-groups.mjs':'x','haze-coins.mjs':'y'}});
  assert.doesNotMatch(tips,/walletFrame\.src=/);assert.match(tips,/function restoreQueue\(\)\{return;/);assert.match(tips,/checkFlight\(flight\) \{return;/);
  assert.match(tips,/coins=null&&/);assert.match(tips,/\{enabled:false\}/);
  const expect=tips.indexOf('__phHazeTest.expect(frame,intent)');assert.ok(expect>0&&expect<tips.indexOf("type:'haze:tip-prepared'"));
});
test('test storage keeps its own names and leaves live values alone',()=>{
  const real={'ph-haze-submitted-v1':'live','sb-x-auth-token':'s'};
  for(const [k,f]of Object.entries({getItem:k=>real[k]??null,setItem:(k,v)=>{real[k]=v;},removeItem:k=>{delete real[k];}}))Object.defineProperty(real,k,{value:f});
  const s=testStorage(real);assert.equal(s.getItem('ph-haze-submitted-v1'),null);s.setItem('ph-haze-submitted-v1','test');s.removeItem('pondos-haze-quick');
  assert.equal(real['ph-haze-submitted-v1'],'live');assert.equal(s.getItem('ph-haze-submitted-v1'),'test');assert.equal(s.getItem('sb-x-auth-token'),'s');assert.equal(s.length,1);assert.equal(s.key(0),'ph-haze-submitted-v1');
});
test('a changed source stops the page',()=>assert.throws(()=>swap('abc','x','y'),/PondOS changed/));
test('the page policy names the test project and Haze Test only',()=>{
  const html=read('haze-test/pondos.html');assert.match(html,/noindex/);assert.match(html,/form-action https:\/\/test\.hazewallet\.com"/);assert.doesNotMatch(html,/azbwciqfbsdpwubznncg|\/\/hazewallet\.com|goatcounter/);
});
