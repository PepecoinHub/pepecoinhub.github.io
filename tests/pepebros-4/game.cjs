const fs=require('node:fs'),assert=require('node:assert/strict');
const paths=require('./runs.cjs');
const js=fs.readFileSync('docs/pepboy/index.html','utf8').split('<script>')[1].split('</script>')[0];
const source=js.split('const pbGame=(registerCartridge)=>{')[1].split('return PB\n};')[0];
const carts=[];
function registerCartridge(def){carts.push(def)}
new Function('registerCartridge',source)(registerCartridge);
assert.equal(carts.length,20);
function run(i){
 let q={t:0},advance=carts[i].create(q);
 function tick(m=0){
  q.t+=1/120;
  advance(1/120,{right:!!(m&1),left:!!(m&2),a:!!(m&4),b:!!(m&8)},!!(m&16),!!(m&32))
 }
 return {q,tick}
}
for(let i=0;i<15;i++){
 const {q,tick}=run(i);
 const tape=paths[i];
 for(let m of tape)tick(m);
 assert.equal(q.bros,3);assert.equal(q.downs,0);assert(q.won>0);
 if(q.boss)assert(q.boss.dead);
 assert.equal(q.awards,7);
 assert(Math.abs(q.path.length-15*q.elapsed)<=2);
 assert(q.path.every(a=>Number.isSafeInteger(a)&&a>=0&&a<9000000));
 for(let j=0;j<135&&!q.result;j++)tick();
 assert.equal(q.result,'won');
 assert.equal(q.score,[3649,3922,5014,3599,3743,5009,4946,4939,6225,5096,5461,6419,5595,5513,7136][i]);
 console.log('PASS',q.stage,q.bros,q.score,q.elapsed.toFixed(2));
}
for(let i=0;i<15;i++){
 let {q,tick}=run(i);
 q.p.x=q.flag.x;q.p.y=q.flag.y-1;q.p.floor=null;tick();
 assert(q.checkpoint);
 q.p.y=250;tick();assert(q.wait>0);
 for(let j=0;j<120;j++)tick();
 assert.equal(q.p.x,q.flag.x);assert.equal(q.life,3);assert.equal(q.downs,1);
}
function height(hold){
 const {q,tick}=run(0);let y=198;
 for(let j=0;j<100;j++){tick((j===0?16:0)|(j<hold?4:0));y=Math.min(y,q.p.y)}
 return 198-y
}
assert(height(50)>height(3)+15);
console.log('PASS checkpoints, respawn, jump height');
let count=0;
for(let i=6;i<15;i++){
 let {q,tick}=run(i);
 for(let f of q.posts){
  q.p.x=f.x;q.p.y=f.y-1;q.p.floor=null;tick();
  assert.equal(q.flag.x,f.x);q.p.y=250;tick();
  for(let j=0;j<120;j++)tick();
  assert.equal(q.p.x,f.x);assert.equal(q.life,3);count++
 }
}
console.log('PASS new checkpoints',count);
for(let i=15;i<20;i++){
 const {q,tick}=run(i),b=q.boss;
 const tape=paths[i];
 let spent=new Set(),low=0,high=0,first=[],openings=0;
 for(let m of tape){
  let before=b.hp,phase=b.mode,n=q.shots.length,seen=b.cycle;
  tick(m);
  if(b.mode==='rest'&&phase!=='rest')openings++;
  if(b.hp!==before){
   assert.equal(phase,'rest');assert.equal(before-b.hp,1);
   assert(!spent.has(b.cycle));spent.add(b.cycle)
  }
  if(q.shots.length>n){
   const shot=q.shots.at(-1);
   if(shot.y>177)low++;else high++;
   if(seen===1)first.push(shot.y)
  }
 }
 assert(q.practice&&q.won&&b.dead);assert.equal(q.downs,0);
 assert.equal(spent.size,b.max);assert(openings>=b.max);
 if(i===19){assert.equal(first.length,2);assert(low>=10)}
 console.log('PASS practice',i-14,openings,'openings',low+high,'shots',q.elapsed.toFixed(2));
 // No auto attack on a held button, even if the player avoids all patterns.
 const idle=run(i);
 for(let m of tape)idle.tick((m&~32)|8);
 assert.equal(idle.q.boss.hp,idle.q.boss.max);
 // A shield must also stop a tongue tap made in range during the aim phase.
 let blocked=run(i);blocked.tick();let opponent=blocked.q.boss;
 blocked.q.p.x=opponent.x-52;blocked.tick(40);
 assert.equal(opponent.hp,opponent.max);assert(opponent.guard>0)
}
