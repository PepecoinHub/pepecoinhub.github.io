// The least time and the most points the server accepts for each stage (games/supabase/update_pepbros_scores.sql) must leave
// room for everything the rules of the game allow, or an honest record would be refused. Changing a stage? Run this again.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'../..'),paths=require('./runs.cjs');
const sql=fs.readFileSync(root+'/games/supabase/update_pepbros_scores.sql','utf8');
const list=name=>sql.match(new RegExp(name+' constant integer\\[\\] := array\\[([\\d, ]+)\\]'))[1].split(',').map(Number);
const least=list('least_ms'),most=list('most'),target=list('target');
const js=fs.readFileSync(root+'/docs/pepboy/index.html','utf8').split('<script>')[1].split('</script>')[0];
const carts=[];new Function('registerCartridge',js.split('const pbGame=(registerCartridge)=>{')[1].split('return PB\n};')[0])(d=>carts.push(d));
assert.deepEqual([least.length,most.length,target.length],[15,15,15]);
assert.deepEqual(target,JSON.parse(js.match(/const targets=(\[[\d,]+\])/)[1]));
for(let i=0;i<15;i++){
 const q={t:0},step=carts[i].create(q),hooks=q.hooks.length,belt=q.pads.filter(l=>l.v>0).reduce((s,l)=>s+l.w,0);
 // 146 px a second; a dragonfly pulls up to 161 px in .23 s; a belt adds up to 65 px a second; a boss needs one opening per heart
 const floor=(q.end.x-44-hooks*161-belt)/147+hooks*.23+belt/211+(q.boss?q.boss.max*2.4:0)-1;
 const has=k=>q.items.filter(o=>o.k===k).length,coins=has('coin'),bros=has('bro');let combo=0;for(let k=0;k<q.enemies.length;k++)combo+=100+50*Math.min(k,4);
 assert.equal(most[i],coins*20+bros*400+(q.items.length-coins-bros)*60+combo+q.posts.length*100+(q.boss?1200:0),'points in stage '+(i+1));
 for(const m of paths[i]){q.t+=1/120;step(1/120,{right:!!(m&1),left:!!(m&2),a:!!(m&4),b:!!(m&8)},!!(m&16),!!(m&32))}
 assert(q.won>0&&q.bros===3);
 assert(least[i]<floor*1000,`stage ${i+1}: ${least[i]} is over the floor ${floor}`);
 assert(least[i]>q.elapsed*550,`stage ${i+1}: ${least[i]} lets anything through`)
}
console.log('PASS the server accepts every run that can be made');
