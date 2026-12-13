import { validateClip, clipFrame, WEAPON_FALLBACK, MAP_DECORATIONS, MAP_TINT } from './pondwars-weapon-art.mjs?v=20261112v11';
import { PointerHolds } from './pondwars-pointer-holds.mjs?v=20261112polish';
// FROGAGEDDON: the page (drawing, controls, CPU turns). The rules live in pondwars-engine.mjs.
import { ROPE_MAX, CANDLE_SINK, CANDLE_DEPTH, W, H, WATER, STEP, G, WEAPONS, WIND_ACC, TURN_TIME, newGame, startTurn, fire, walk, canMove, MAPS, makeTerrain, cpuPlan, me, aliveOf, solid, projectileOrigin, safeDirection, retreatDirection, weaponAllowed } from './pondwars-beta-engine.mjs?v=20261112polish';
import { KEY, applyInput, NetMatch, tabTransport } from './pondwars-beta-net.mjs?v=20261211online';
import * as online from './pondwars-online.mjs?v=20261213stats';
import { hudWeapons, normalizePacks } from './pondwars-arsenal.mjs?v=20261112polish';
import { CharacterAnimator, characterPoint, spriteFrame, frameGeometry, validateManifest } from './pondwars-animation.mjs?v=20261112pixel';
import { HelmetCosmetics, PROTOTYPE_WEAPON_HAND } from './pondwars-helmet.mjs?v=20261112pixel';
import { compilePixelManifest, authoredPose, clipDuration, pixelHelmet, pixelFrame } from './pondwars-pixel-art.mjs?v=20261112pixel06';
import { v06WeaponHold, qaTerrain } from './pondwars-v06-art.mjs?v=20261112pixel06';
import { PLAYERS } from './pondwars-players.mjs';
import { bindHold } from './arcade-common.mjs';

const $ = s => document.querySelector(s);
// Opt-in art review: one standard model in 2.0, existing beta roster remains available without this flag.
// Pixel v06 Pepe is the default look; ?art=classic brings back the old roster art, ?art=pixel-v06/v04 shows the QA bar.
const artParam = new URLSearchParams(location.search).get('art'), artQA = artParam !== null && artParam !== 'classic';
const artMode = artParam === null ? 'pixel-v06' : artParam;
const standardPreview = artMode === 'standard-v02', pixelPreview = ['pixel-v04','pixel-v06'].includes(artMode);
const pixelLabel = artMode === 'pixel-v06' ? 'v06' : 'v04';
let pixelCompareLinks = [];
const PIXEL_PLAYER = PLAYERS.findIndex(p => p.id === 'classic');
let standardAssets = null, pixelAssets = null;
const helmets = new HelmetCosmetics();
const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();
if (framed || /[?&]embed=1(&|$)/.test(location.search)) document.documentElement.classList.add('embed');

const cv = $('#pw'), ctx = cv.getContext('2d');
// The battlefield is always W×H. On a wide screen the canvas gets wider instead of leaving empty bands at the sides:
// the sky, hills and water simply go on to the left and right (OX = world units added on each side).
// OY: extra sky above the battlefield, so high lobs stay on screen instead of vanishing at the top edge.
const OY = 150;
let VW = W, OX = 0, VH = H + OY;
// ui: how much to enlarge the crosshair and power meter, so they stay readable when a phone shrinks the battlefield
let ui = 1;
function fitStage() {
  const r=cv.parentElement.getBoundingClientRect();
  VW=Math.max(W,Math.round(VH*r.width/Math.max(1,r.height)));OX=(VW-W)/2;
  if(cv.width!==VW)cv.width=VW;
  if(cv.height!==VH)cv.height=VH;
  shownBase=Math.min(r.width/VW,r.height/VH)||1;uiFor();
}
// ---- camera: zoom like a photo (wheel, pinch, + / − buttons). At zoom 1 the whole battlefield is shown.
// camL / camT: top-left of the view in canvas units (0..VW, 0..VH before zoom). The camera follows the action.
let shownBase = 1, zoom = 1, camL = 0, camT = 0, camFollow = true, camGoal = null;
const ZOOM_MAX = 3;
function uiFor(){ui=Math.max(1,Math.min(2,.9/(shownBase*zoom)));}
function clampCam(){const vw=VW/zoom,vh=VH/zoom;camL=Math.max(0,Math.min(VW-vw,camL));camT=Math.max(0,Math.min(VH-vh,camT));}
function setZoom(z, px = VW / 2, py = VH / 2) {
  // keep the canvas point (px,py) under the same spot on screen
  const nz = Math.max(1, Math.min(ZOOM_MAX, z)); if (Math.abs(nz - zoom) < 1e-4) return;
  const wx = camL + px / zoom, wy = camT + py / zoom; zoom = nz; camL = wx - px / zoom; camT = wy - py / zoom; clampCam(); uiFor();
}
function dogeLeft() { const d = g?.shots.find(x => WEAPONS[x.type]?.role === 'guide'); return d ? Math.max(0, Math.ceil(WEAPONS[d.type].lifetime - d.t)) : 0; }
function camTarget() {
  if (!g || ['menu'].includes(g.phase)) return null;
  // Follow whatever is moving: the steered Doge, then any shot, then a frog that is flying, falling or
  // sliding (the fastest one), then a fresh blast, and otherwise the frog whose turn it is.
  const shot = g.shots.find(x => WEAPONS[x.type]?.role === 'guide') || g.shots[0];
  if (shot) return [shot.x, Math.max(-OY, shot.y)];
  let mover = null, best = 40;
  for (const f of g.frogs) if (f.alive) { const v = Math.hypot(f.vx || 0, f.vy || 0); if ((!f.ground || f.rope || f.jet) && v > best) { best = v; mover = f; } }
  if (mover) return [mover.x, mover.y - 30];
  const b = g.booms[g.booms.length - 1]; if (b) return [b.x, b.y];
  const f = me(g); return f ? [f.x, f.y - 30] : null;
}
function updateCamera(dt) {
  if (zoom <= 1.001) { zoom = 1; camL = 0; camT = 0; return; }
  const t = camFollow ? camTarget() : null; if (!t) return;
  const vw = VW / zoom, vh = VH / zoom, gx = t[0] + OX - vw / 2, gy = t[1] + OY - vh / 2, k = reduce ? 1 : 1 - Math.exp(-dt * 5);
  camL += (gx - camL) * k; camT += (gy - camT) * k; clampCam();
}
addEventListener('resize', () => requestAnimationFrame(fitStage));
if ('ResizeObserver' in window) { let ro = 0; new ResizeObserver(() => { cancelAnimationFrame(ro); ro = requestAnimationFrame(fitStage); }).observe(document.body); }
requestAnimationFrame(fitStage);
const ground = document.createElement('canvas'); ground.width = W; ground.height = H;
const gctx = ground.getContext('2d'), gimg = gctx.createImageData(W, H);
const descriptions={
rocket:'WIND AFFECTED · IMPACT DETONATION',bat:'CLOSE RANGE · HUGE KNOCKBACK',grenade:'3 SECOND FUSE · BOUNCES',
cluster:'3 SECOND FUSE · 5 FRAGMENTS',revolver:'TWO AIMED SHOTS · STRAIGHT TRAJECTORY',
mine:'ARMS AFTER 1s · PROXIMITY TRIGGER',drill:'BORES 150 PX INTO THE GROUND · THEN BOOM',candles:'CLICK THE MAP · THREE RED CANDLES FALL',
rope:'CLICK WHERE TO HOOK · A/D SWING · W/S SHORTER/LONGER · SPACE LETS GO',jetpack:'W FLY UP · A/D SIDEWAYS · 3.5s FUEL',teleport:'CLICK A SPOT ON THE MAP',dynamite:'PLACE AT YOUR FEET · 5 SECOND FUSE',bow:'FAST ARROW · GENTLE ARC',gold:'ONE PER MATCH · FIVE EXPLODING TOES'};
let soundOn=false,audio;
function beep(hz,d=.12){if(!soundOn)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const o=audio.createOscillator(),v=audio.createGain();o.type='sawtooth';o.frequency.setValueAtTime(hz,audio.currentTime);o.frequency.exponentialRampToValueAtTime(20,audio.currentTime+d);v.gain.setValueAtTime(.035,audio.currentTime);v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(v);v.connect(audio.destination);o.start();o.stop(audio.currentTime+d);}catch{}}
const TEAM = [{ name: 'PEP', band: '#2f7de1', text: '#cfe6ff' }, { name: 'FUD', band: '#e23b3b', text: '#ffd4d4' }];
// ---- team-colour helpers (parse #rgb/#rrggbb, mix toward a target, pick readable text) ----
function hexRGB(h){const s=String(h).replace('#','');const x=s.length===3?s.split('').map(c=>c+c).join(''):s.padEnd(6,'0').slice(0,6);return [parseInt(x.slice(0,2),16)||0,parseInt(x.slice(2,4),16)||0,parseInt(x.slice(4,6),16)||0];}
function mix(a,b,t){const A=hexRGB(a),B=hexRGB(b);return [0,1,2].map(i=>Math.round(A[i]+(B[i]-A[i])*t));}
function rgba(c,al){return `rgba(${c[0]},${c[1]},${c[2]},${al})`;}
// Readable text on a given background colour (white on dark, near-black on light).
function readable(h){const [r,gr,b]=hexRGB(h);return (r*0.299+gr*0.587+b*0.114)>150?'#1a1205':'#fff0cc';}
const playerArt=PLAYERS.map(p=>{const img=new Image();img.src=p.src;return img;});
const teamPlayers=pixelPreview ? [Array(4).fill(PIXEL_PLAYER),Array(4).fill(PIXEL_PLAYER)] : [[0,1,2,3],[4,5,6,0]];
const weaponArt=Object.fromEntries(['rocket','bat','grenade','cluster','revolver','bow','gold','mine','dynamite','drill','candles','rope','jetpack','teleport'].map(w=>{const img=new Image();img.src='img/pondwars/'+w+'.svg';return[w,img];}));
// v11 clips remain opt-in playtest art; simulation and HUD keep separate assets.
const weaponClips=new Map(), flightArt={}, heldArt={};
for(const [id,fallback] of Object.entries(WEAPON_FALLBACK)){const image=new Image();image.src='img/pondwars/'+fallback+'.svg';flightArt[id]=image;}
fetch('art/arsenal-polish/manifest.json?v=20261112v11').then(r=>r.json()).then(manifest=>{
  for(const [id,roles] of Object.entries(manifest.weapons||{}))for(const [role,c] of Object.entries(roles))if(c){
    if(!validateClip(c))throw new Error('Invalid weapon clip: '+id+'/'+role);
    const image=new Image();image.src=c.src;weaponClips.set(id+'/'+role,{...c,image});
  }
}).catch(e=>console.warn('Weapon prototype clips unavailable',e.message)).then(()=>fetch('art/arsenal-polish/v13/manifest.json?v=20261112v15x')).then(r=>r.json()).then(manifest=>{
  // v13: pixel art for every weapon (flight, held, explosions). It overrides older clips of the same role.
  for(const [id,roles] of Object.entries(manifest.weapons||{}))for(const [role,c] of Object.entries(roles))if(validateClip(c)){
    const image=new Image();image.src=c.src;weaponClips.set(id+'/'+role,{...c,image});
  }
  for(const [id,h] of Object.entries(manifest.held||{})){const image=new Image();image.src=h.src;heldArt[id]={...h,image};}
  heldIcons();
}).catch(e=>console.warn('v13 weapon art unavailable',e.message));
let weaponFX=[];
function drawWeaponClip(id,role,time,x,y,reduced=reduce){
  const c=weaponClips.get(id+'/'+role);if(!c?.image.naturalWidth)return false;
  const q=clipFrame(c,time,reduced);
  if(c.image.naturalWidth<c.columns*q.sw || c.image.naturalHeight<Math.ceil(c.frames/c.columns)*q.sh)return false;
  ctx.save();ctx.translate(x,y);ctx.rotate(c.rotationOffset??0);ctx.imageSmoothingEnabled=false;ctx.drawImage(c.image,q.sx,q.sy,q.sw,q.sh,q.x,q.y,q.width,q.height);ctx.restore();return true;
}
function drawWeaponEffects(){
  weaponFX=weaponFX.filter(e=>animator.time-e.time<e.life);
  for(const e of weaponFX){const age=animator.time-e.time;ctx.save();ctx.globalAlpha=e.authored?1:Math.min(1,(e.life-age)*2);drawWeaponClip(e.weapon,e.role,age,e.x,e.y,reduce);ctx.restore();}
}
function authoredExplosionAt(b){
  return weaponFX.some(e=>e.authored&&e.role==='explosion'&&e.x===b.x&&e.y===b.y&&animator.time-e.time<e.life&&weaponClips.get(e.weapon+'/explosion')?.image.naturalWidth);
}
function drawFootprints(){
  if(!flightArt.goldv2.naturalWidth)return;
  for(const e of weaponFX)if(e.weapon==='goldv2'&&animator.time-e.time<e.life){
    ctx.save();ctx.globalAlpha=Math.min(.9,(e.life-(animator.time-e.time))*2);ctx.translate(e.x,e.y);ctx.scale(1,.65);ctx.drawImage(flightArt.goldv2,-38,-38,76,76);ctx.restore();
  }
}
function drawMapDecorations(){
  const slots=MAP_DECORATIONS[g.map];if(!slots)return;
  ctx.save();ctx.fillStyle=MAP_TINT[g.map];ctx.strokeStyle=MAP_TINT[g.map];ctx.globalAlpha=.22;
  // Distant, low-contrast wireframe placeholders. No mask reads or writes.
  for(const p of slots){
    ctx.save();ctx.translate(p.x,p.y);ctx.beginPath();
    if(g.map==='moon') {ctx.arc(0,0,30,Math.PI,0);ctx.moveTo(-35,0);ctx.lineTo(35,0);ctx.moveTo(42,0);ctx.lineTo(42,-52);ctx.lineTo(55,-62);}
    else if(g.map==='doom'){ctx.moveTo(-22,0);ctx.lineTo(-22,-35);ctx.quadraticCurveTo(0,-65,22,-35);ctx.lineTo(22,0);ctx.moveTo(48,0);ctx.lineTo(45,-50);ctx.moveTo(45,-28);ctx.lineTo(30,-42);}
    else if(g.map==='farm'){ctx.rect(-28,-28,56,28);ctx.moveTo(-34,-28);ctx.lineTo(0,-50);ctx.lineTo(34,-28);ctx.moveTo(48,0);ctx.lineTo(48,-50);ctx.moveTo(30,-50);ctx.lineTo(66,-50);ctx.moveTo(48,-68);ctx.lineTo(48,-32);}
    else if(g.map==='quarry'){ctx.moveTo(-20,0);ctx.lineTo(-20,-60);ctx.lineTo(50,-60);ctx.lineTo(50,-25);ctx.moveTo(-30,0);ctx.lineTo(-10,-60);ctx.moveTo(-20,-40);ctx.lineTo(30,-60);}
    else {ctx.rect(-18,-65,36,65);ctx.moveTo(-23,-65);ctx.lineTo(0,-87);ctx.lineTo(23,-65);ctx.moveTo(-8,-34);ctx.quadraticCurveTo(0,-52,8,-34);ctx.lineTo(-8,-34);}
    ctx.stroke();ctx.restore();
  }
  ctx.globalAlpha=.55;ctx.font='12px monospace';ctx.textAlign='center';ctx.fillText('DISTANT BACKDROP · NO COLLISION · ART PENDING',W/2,42);ctx.restore();
}
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let reduce = motionPreference.matches;
motionPreference.addEventListener('change', e => { reduce = e.matches; if (reduce) helmets.suppressMotion(); });
const animator = new CharacterAnimator();
// Optional assets keyed by PLAYERS.id. Existing art remains the default.
const animationAssets = new Map();
export function registerCharacterAnimation(id, manifest, image) {
  if (!PLAYERS.some(p => p.id === id) || !validateManifest(manifest)) throw new Error('Unknown character or invalid animation manifest');
  animationAssets.set(id, { manifest, image });
}
let g = null, opts = qaTerrain(location.search, MAPS, { mode: 'cpu', level: 1, n: 3, map:'island', mapSeed:20261103 }), seed = 0;
let aimY = 300, parts = [], aim = -Math.PI / 4, aimX = W / 2, charging = false, chargeAt = 0, power = 0, held = { l: 0, r: 0, u: 0, pitch: 0 }, steerY = null;
let paused=false, hudTime=0, visualDt=0;
const previousPose=new WeakMap();
function pose(o){const p=previousPose.get(o);const a=Math.min(1,acc/STEP);return p?{...o,x:p.x+(o.x-p.x)*a,y:p.y+(o.y-p.y)*a}:o;}
held.u = 0;
let acc = 0, last = 0, cpu = null, shake = 0, splashes = [];
// pending: the player's actions (jump, fire, weapon, skip) waiting for the next simulation step.
// Everything the player does goes through applyInput, the same path an online match replays.
let pending = [], net = null, remoteP = 0;
const touchUI = matchMedia('(pointer: coarse)');

function status(t) { $('#status').textContent = t; }
const isCpu = team => opts.mode === 'cpu' && team === 1;
const isOnline = team => !!net && team !== net.team;
const remoteTurn = () => !!net && !net.drives();

// ---------- the ground picture, redrawn only where it changes ----------
function paintGround(x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1) {
  const m = g.mask, d = gimg.data;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x, o = i * 4;
    if (!m[i]) { d[o + 3] = 0; continue; }
    let depth = 0; while (depth < 9 && y - depth - 1 >= 0 && m[i - (depth + 1) * W]) depth++;
    const n = ((x * 73856093) ^ (y * 19349663)) & 15;
    if (depth < 3) { d[o] = 92 + n; d[o + 1] = 176 + n; d[o + 2] = 64; }
    else if (depth < 6) { d[o] = 58 + n; d[o + 1] = 128 + n; d[o + 2] = 46; }
    else { const cellX=Math.floor(x/76),cellY=Math.floor(y/58),cx=cellX*76+38+Math.sin(cellY*7)*17,cy=cellY*58+29;const stone=Math.pow((x-cx)/29,2)+Math.pow((y-cy)/20,2)<1?24:0;const band=Math.sin(y*.055+x*.009)*13;const violet=g.map==='peaks';d[o]=(violet?128:173)+n+stone+band;d[o+1]=(violet?55:112)+n+stone;d[o+2]=(violet?103:48)+stone;
      if(g.map==='moon'){d[o]=148+n;d[o+1]=154+n;d[o+2]=168;}
      else if(g.map==='doom'){d[o]=64+n;d[o+1]=78+n;d[o+2]=58;}
      else if(g.map==='farm'){d[o]=166+n+band;d[o+1]=118+n;d[o+2]=58;}
      else if(g.map==='quarry'){d[o]=150+n;d[o+1]=132+n;d[o+2]=96;}
      else if(g.map==='tower'){d[o]=176+n;d[o+1]=164+n;d[o+2]=120;}
    }
    d[o + 3] = 255;
  }
  gctx.putImageData(gimg, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
}

// ---------- drawing ----------
function sky(t) {
  const XL = -OX, XR = W + OX;
  const sk=ctx.createLinearGradient(0,-OY,0,H);
  if(g.map==='moon'){sk.addColorStop(0,'#12141c');sk.addColorStop(.5,'#3a4258');sk.addColorStop(1,'#6a6248');}
  else if(g.map==='doom'){sk.addColorStop(0,'#1a2430');sk.addColorStop(.5,'#3d5360');sk.addColorStop(1,'#6d7a62');}
  else if(g.map==='quarry'){sk.addColorStop(0,'#2a3340');sk.addColorStop(.5,'#7a7464');sk.addColorStop(1,'#d7c3a0');}
  else if(g.map==='tower'){sk.addColorStop(0,'#243044');sk.addColorStop(.5,'#6d7c88');sk.addColorStop(1,'#e4d2ae');}
  else {sk.addColorStop(0,'#193d68');sk.addColorStop(.5,'#628d9f');sk.addColorStop(1,'#ecc99c');}
  ctx.fillStyle=sk;ctx.fillRect(XL,-OY,XR-XL,H+OY);
  ctx.fillStyle='#fce8b7';ctx.beginPath();ctx.arc(970,105,44,0,7);ctx.fill();
  for(let layer=0;layer<3;layer++){ctx.fillStyle=['#567789','#496d72','#355c5f'][layer];ctx.beginPath();ctx.moveTo(XL,H);
    for(let x=Math.floor(XL/10)*10;x<=XR+10;x+=10)ctx.lineTo(x,260+layer*65+Math.sin(x*.009+layer*2)*50+Math.sin(x*.023)*19);
    ctx.lineTo(XR,H);ctx.fill();}
  ctx.fillStyle='#fff1cd33';
  for(let i=0;i<6+Math.ceil(OX/200)*2;i++){const x=XL+(i*233+t*3)%(XR-XL+200)-100,y=45+i%3*42;ctx.beginPath();ctx.ellipse(x,y,65,11,0,0,7);ctx.ellipse(x+23,y-9,35,15,0,0,7);ctx.fill();}
  // Distant, slightly ruined frog castle.
  ctx.fillStyle='#365761';for(const [x,y,h] of [[180,252,85],[222,264,65],[258,240,95]]){ctx.fillRect(x,y,25,h);for(let k=0;k<3;k++)ctx.fillRect(x+k*10,y-9,5,10);ctx.fillStyle='#edc78a';ctx.fillRect(x+10,y+18,5,9);ctx.fillStyle='#365761';}
}
function water(t) {
  const XL = -OX, XR = W + OX;
  ctx.fillStyle = '#2b7fb8cc'; ctx.beginPath(); ctx.moveTo(XL, H);
  for (let x = Math.floor(XL / 10) * 10; x <= XR + 10; x += 10) ctx.lineTo(x, WATER + Math.sin(x * .03 + t * (reduce ? 0 : 2)) * 3);
  ctx.lineTo(XR, H); ctx.fill();
  ctx.fillStyle = '#ffffff55'; for (let x = Math.floor(XL / 90) * 90 + 20; x < XR; x += 90) ctx.fillRect(x + Math.sin(t + x) * 6, WATER + 12, 26, 2);
  ctx.fillStyle = '#3fae5a'; for (const x of [70, 1090, 1150]) { ctx.beginPath(); ctx.ellipse(x, WATER + 4, 16, 5, 0, .3, 6.0); ctx.fill(); }
}
function frog(f, t) {
  const turn = g.current === f.id && g.phase === 'aim' && f.alive;
  ctx.save(); ctx.translate(f.x, f.y);
  const choice=teamPlayers[f.team][Math.floor(f.id/2)]??0,person=PLAYERS[choice],art=playerArt[choice];
  const asset = standardPreview ? standardAssets : animationAssets.get(person.id);
  const rawAnimation = animator.sample(f, reduce);
  const animation = asset?.authored ? authoredPose(rawAnimation, f, asset.imageKey) : rawAnimation, bob = animation.dy, s = f.face;
  const band = TEAM[f.team].band, dark = rgba(mix(band, '#000000', .55), 1);
  const mk = 1 + (ui - 1) * .6;               // markers grow a little on small/phone screens
  // ---- team platform disc under the frog's feet: a bold, high-contrast team marker ----
  // Colour tells teams apart; the SHAPE differs per team too, so colour-blind players and
  // players who pick two similar custom colours can still read PEP (team 0) vs FUD (team 1).
  ctx.save();
  ctx.translate(0, 2); ctx.scale(mk, mk);
  ctx.lineWidth = 2.5;
  if (f.team === 0) {                          // PEP: solid filled disc, single light ring
    ctx.fillStyle = rgba(hexRGB(band), .9); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 24, 9, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = dark; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, 24, 9, 0, 0, 7); ctx.stroke();
  } else {                                     // FUD: open double ring (hollow centre), dark+team rings
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 25, 10, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = rgba(hexRGB(band), .9); ctx.lineWidth = 4; ctx.strokeStyle = rgba(hexRGB(band), 1);
    ctx.beginPath(); ctx.ellipse(0, 0, 22, 8, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 15, 5.5, 0, 0, 7); ctx.stroke();
  }
  // team initial baked into the marker: a colour-independent shape cue (P vs F)
  ctx.font = 'bold 9px Tahoma, Verdana, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeStyle = dark;
  ctx.strokeText(TEAM[f.team].name[0], 0, 0); ctx.fillText(TEAM[f.team].name[0], 0, 0);
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
  ctx.translate(animation.dx, -29 + animation.dy);
  ctx.rotate(animation.rotation); ctx.scale(animation.sx, animation.sy);
  ctx.globalAlpha = animation.alpha;
  const frame = asset === pixelAssets && pixelAssets ? pixelFrame(pixelAssets, animation, reduce) : spriteFrame(asset?.manifest, animation.state, animation.age, reduce);
  const geometry = frame && asset.image?.naturalWidth ? frameGeometry(frame) : null;
  ctx.scale(s * (geometry ? 1 : person.face), 1);
  if (geometry) {
    const q = geometry;
    if (asset.authored) ctx.imageSmoothingEnabled = false;
    ctx.drawImage(asset.image,q.sx,q.sy,q.sw,q.sh,q.x,q.y+29,q.width,q.height);
    if (standardPreview && helmets.wearing(f)) ctx.drawImage(asset.helmet,0,0,512,512,q.x,q.y+29,q.width,q.height);
    if (asset === pixelAssets && helmets.wearing(f)) {
      const h = pixelHelmet(frame, pixelAssets.imageKey);
      ctx.drawImage(asset.helmet,...h.rect,h.x,h.y+29,h.width,h.height);
    }
  } else if(art.naturalWidth){
    const [sx,sy,sw,sh]=person.rect||[0,0,art.naturalWidth,art.naturalHeight],height=64,width=Math.min(64,height*sw/sh);
    // team-colour glow hugging the sprite, so the team still reads when the under-foot disc
    // is hidden by terrain. The halo pulses on a frog's turn unless reduced-motion is on.
    const glow = turn && !reduce ? 7 + Math.sin(t * 5) * 3 : 5;
    ctx.save(); ctx.shadowColor = band; ctx.shadowBlur = glow;
    ctx.drawImage(art,sx,sy,sw,sh,-width/2,-35,width,height);
    ctx.drawImage(art,sx,sy,sw,sh,-width/2,-35,width,height); // second pass deepens the outline
    ctx.restore();
    ctx.drawImage(art,sx,sy,sw,sh,-width/2,-35,width,height);
  }
  ctx.scale(person.face,1);
  ctx.restore();
  // Weapon art remains in world space; authored clips provide the measured hand.
  // Legacy skins keep the PR266 hand-height anchor; projectileOrigin is unchanged.
  if (turn || animation.state === 'fire') heldWeapon(f, characterPoint(f, animation, standardPreview && geometry ? PROTOTYPE_WEAPON_HAND : geometry?.hand), asset?.authored, asset?.imageKey);
  // team pennant flag above the frog: a second team-colour cue near the label, readable even
  // when the under-foot disc is occluded. It waves on a frog's turn unless reduced-motion is on.
  const flagW = 15 * mk, flagH = 10 * mk, poleTop = f.y - 82 - 13 * mk, poleBot = f.y - 82 + 3;
  const wave = turn && !reduce ? Math.sin(t * 5) * 2.2 : 0;
  ctx.strokeStyle = '#2b2410'; ctx.lineWidth = 1.5 * mk;
  ctx.beginPath(); ctx.moveTo(f.x, poleBot); ctx.lineTo(f.x, poleTop); ctx.stroke();
  ctx.fillStyle = band; ctx.strokeStyle = dark; ctx.lineWidth = 1 * mk;
  ctx.beginPath(); ctx.moveTo(f.x, poleTop);
  ctx.lineTo(f.x + flagW, poleTop + flagH / 2 + wave);
  ctx.lineTo(f.x, poleTop + flagH);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // name and health
  ctx.font = 'bold 12px Tahoma, Verdana, sans-serif'; ctx.textAlign = 'center';
  const label = f.name + ' ' + f.hp;
  const bw = ctx.measureText(label).width;
  // label box tinted with the team colour (dark base so text stays high-contrast) + team outline
  const boxRGB = mix(band, '#0c0b08', .62);
  const boxHex = '#' + boxRGB.map(c => c.toString(16).padStart(2, '0')).join('');
  ctx.fillStyle = rgba(boxRGB, .85);
  ctx.fillRect(f.x - bw / 2 - 3, f.y - 82, bw + 6, 15);
  ctx.strokeStyle = rgba(hexRGB(band), 1); ctx.lineWidth = 1.5;
  ctx.strokeRect(f.x - bw / 2 - 3, f.y - 82, bw + 6, 15);
  // pick label text contrast against the actual (dark) box colour instead of a fixed shade
  ctx.fillStyle = readable(boxHex); ctx.fillText(label, f.x, f.y - 70);
  if (turn) { ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.moveTo(f.x - 6, f.y - 96 + bob * 2); ctx.lineTo(f.x + 6, f.y - 96 + bob * 2); ctx.lineTo(f.x, f.y - 87 + bob * 2); ctx.fill(); }
}
// Draw the active frog's weapon at hand height. Ballistic / aimed weapons rotate with `aim`;
// placeables and utilities sit near the hands as a readable icon (no bottom-of-sprite glue).
// `base` corrects art that already points up-right (~−45°) so the tip follows the aim line.
const HOLD = {
  rocket: { w: 32, h: 32, ox: -6, oy: -16, base: Math.PI / 4 },
  drill: { w: 32, h: 32, ox: -6, oy: -16, base: Math.PI / 4 },
  bat: { w: 34, h: 34, ox: -4, oy: -17, base: Math.PI / 4 },
  revolver: { w: 30, h: 24, ox: -2, oy: -12, base: 0 },
  bow: { w: 32, h: 28, ox: -4, oy: -14, base: 0 },
  // Thrown icons sit mostly above the grip so they read as “in hand”, not dangling to the ankles.
  grenade: { w: 22, h: 26, ox: -8, oy: -22, base: 0 },
  cluster: { w: 22, h: 26, ox: -8, oy: -22, base: 0 },
  gold: { w: 26, h: 26, ox: -10, oy: -20, base: 0 },
};
const PLACE_HOLD = new Set(['frogmine', 'mine', 'dynamite', 'candles', 'teleport', 'jetpack', 'rope']);
function heldWeapon(f, hand = { x: f.x, y: f.y - 32 }, precise = false, imageKey) {
  if (heldPixel(hand)) return;
  const img = weaponArt[g.weapon];
  if (!img?.naturalWidth) return;
  const calibrated = imageKey === 'pixel-v06' ? v06WeaponHold(g.weapon) : null;
  const handX = hand.x, handY = hand.y;
  const side = Math.cos(aim) >= 0 ? 1 : -1;
  if (PLACE_HOLD.has(g.weapon)) {
    ctx.drawImage(img, handX + (precise ? 0 : side * 14) - 13, handY - 24, 26, 26);
    return;
  }
  // Thrown bombs stay upright in the hands (slight lean toward aim) so they read clearly at torso height.
  if (['grenade', 'cluster', 'gold','goldv2','bell'].includes(g.weapon)) {
    const h = calibrated || HOLD[g.weapon] || HOLD.gold;
    ctx.save();
    ctx.translate(handX + (precise ? 0 : side * 12), handY - (precise ? 0 : 2));
    ctx.rotate(aim * .18);
    ctx.drawImage(img, h.ox, h.oy, h.w, h.h);
    ctx.restore();
    return;
  }
  const h = calibrated || HOLD[g.weapon] || { w: 28, h: 28, ox: -6, oy: -14, base: 0 };
  ctx.save();
  ctx.translate(handX + (precise ? 0 : Math.cos(aim) * 8), handY + (precise ? 0 : Math.sin(aim) * 8));
  ctx.rotate(aim + h.base);
  // Keep the top of the weapon upright when aiming left of vertical.
  if (Math.cos(aim) < 0) ctx.scale(1, -1);
  ctx.drawImage(img, h.ox, h.oy, h.w, h.h);
  ctx.restore();
}
// The weapon menu shows the same pixel art the frog holds.
function heldIcons() { for (const img of document.querySelectorAll('.pw-weapons [data-w] img')) { const h = heldArt[img.closest('[data-w]').dataset.w]; if (h) { img.src = h.src; img.style.imageRendering = 'pixelated'; } } }
// v13 held pixel art: a 64×64 tile drawn with its grip point on the hand.
function heldPixel(hand) {
  const h = heldArt[g.weapon]; if (!h?.image.naturalWidth) return false;
  const k = h.size / 64, side = Math.cos(aim) >= 0 ? 1 : -1;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(hand.x, hand.y);
  if (h.mode === 'aim') { ctx.rotate(aim + (side < 0 ? -h.base : h.base)); if (side < 0) ctx.scale(1, -1); }
  else { ctx.translate(side * (h.mode === 'throw' ? 4 : 10), h.mode === 'throw' ? 2 : 6); if (side < 0) ctx.scale(-1, 1); if (h.mode === 'throw') ctx.rotate(aim * .12 * side); }
  ctx.drawImage(h.image, -h.grip[0] * k, -h.grip[1] * k, 64 * k, 64 * k);
  ctx.restore(); return true;
}
// Dotted arc that mirrors the real shot (gravity + wind). Shown while aiming ballistic weapons.
function aimArc(f, angle, pwr) {
  const w = WEAPONS[g.weapon];
  if (!w || w.utility || PLACE_HOLD.has(g.weapon) || g.weapon === 'bat' || ['melee','salvo','strike','guide'].includes(w.role)) return;
  const origin = projectileOrigin(f, angle);
  const speed = (g.weapon === 'revolver' ? 1 : Math.max(.08, Math.min(1, pwr))) * w.power;
  let x = origin.x, y = origin.y, vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed;
  const grav = G * (w.gravity ?? 1);
  const s = ui;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 248, 210, 0.55)';
  ctx.fillStyle = 'rgba(255, 210, 90, 0.9)';
  ctx.lineWidth = 1.6 * s;
  ctx.setLineDash([3.5 * s, 5.5 * s]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  let hitX = x, hitY = y;
  for (let i = 0; i < 220; i++) {
    vy += grav * STEP;
    if (w.wind) vx += g.wind * WIND_ACC * STEP;
    x += vx * STEP; y += vy * STEP;
    if (x < -20 || x > W + 20 || y > WATER + 30 || y < -80) break;
    if (solid(g.mask, x, y)) break;
    ctx.lineTo(x, y);
    hitX = x; hitY = y;
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(hitX, hitY, 3.2 * s, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.2 * s; ctx.stroke();
  ctx.restore();
}
// ---------- effects: flying dirt and smoke after a blast, sparkles for the teleport ----------
function debris(x, y, r) {
  if (reduce) return;
  for (let i = 0; i < Math.min(26, 8 + r / 2); i++) { const a = -Math.PI * Math.random(), v = 120 + Math.random() * 260;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 1, life: .9 + Math.random() * .6, t: 0, s: 2 + Math.random() * 3, c: Math.random() < .3 ? '#6fae4c' : Math.random() < .5 ? '#7a4e33' : '#5c3a26' }); }
  for (let i = 0; i < 6; i++) parts.push({ x: x + (Math.random() - .5) * r, y: y + (Math.random() - .5) * r * .6, vx: (Math.random() - .5) * 30, vy: -20 - Math.random() * 30, g: 0, life: 1.4, t: 0, s: r * .35 + Math.random() * 8, c: 'smoke' });
}
// a frog at 0 HP pops: green bits and a little smoke on top of the normal blast debris
function frogPop(x, y) {
  shake = Math.max(shake, 7); beep(110, .3);
  if (reduce) return;
  for (let i = 0; i < 22; i++) { const a = -Math.PI * Math.random(), v = 90 + Math.random() * 230;
    parts.push({ x, y: y - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 1, life: .8 + Math.random() * .7, t: 0, s: 3 + Math.random() * 3, c: ['#5fbf4a', '#3e8d34', '#9be37a', '#2f7de1'][i % 4] }); }
}
function sparkle(x, y) { if (reduce) return; for (let i = 0; i < 18; i++) { const a = Math.random() * 7, v = 40 + Math.random() * 120; parts.push({ x, y: y - 25, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0, life: .7, t: 0, s: 2.5, c: '#bdf3ff' }); } }
function drawParts(dt) {
  parts = parts.filter(p => (p.t += dt) < p.life);
  for (const p of parts) {
    p.vy += p.g * G * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const k = 1 - p.t / p.life;
    if (p.c === 'smoke') { ctx.fillStyle = `rgba(70,70,70,${.35 * k})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1.4 - k * .4), 0, 7); ctx.fill(); }
    else { ctx.globalAlpha = Math.min(1, k * 1.5); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); ctx.globalAlpha = 1; }
  }
}
const SPIN = { gold: 5, toe: 6, shard: 8, pickaxe: 13 }, ALONG = new Set(['rocket', 'revolver', 'bow', 'drill']);
function shot(s) {
  if (s.type === 'candles' && s.sink != null) {
    // stuck candle: it bores down its own shaft over CANDLE_SINK seconds
    const k = Math.min(1, s.sink / CANDLE_SINK), depth = k * CANDLE_DEPTH;
    ctx.save();
    if (!drawWeaponClip('candles', 'flight', reduce ? 0 : s.t, s.x, s.y - 12 + depth)) { ctx.fillStyle = '#e0414c'; ctx.fillRect(s.x - 4, s.y - 22 + depth, 8, 20); }
    ctx.restore();
    if (!reduce && k < .6) { ctx.fillStyle = `rgba(120,80,50,${.6 - k})`; for (let i = -2; i <= 2; i++) ctx.fillRect(s.x + i * 5 - 1, s.y - 2 - Math.abs(Math.sin(s.sink * 9 + i)) * 4, 3, 3); }
    return;
  }
  ctx.save(); ctx.translate(s.x, s.y);
  if (!WEAPON_FALLBACK[s.type] && weaponClips.get(s.type + '/flight')?.image.naturalWidth) {
    if (ALONG.has(s.type)) ctx.rotate(Math.atan2(s.vy, s.vx)); else if (SPIN[s.type] && !reduce) ctx.rotate(s.t * SPIN[s.type]);
    drawWeaponClip(s.type, 'flight', s.t, 0, 0); ctx.restore();
    const fuse = s.type === 'dynamite' ? 5 : WEAPONS[s.type]?.fuse;
    if (fuse) { ctx.fillStyle = '#fff3ba'; ctx.font = 'bold 12px Tahoma'; ctx.textAlign = 'center'; ctx.fillText(String(Math.max(1, Math.ceil(fuse - s.t))), s.x, s.y - 22); }
    return;
  }
  if(s.type==='drill'){ctx.rotate(Math.atan2(s.vy,s.vx));ctx.fillStyle='#708454';ctx.fillRect(-10,-4,14,8);ctx.fillStyle='#a8b4ba';ctx.beginPath();ctx.moveTo(4,-5);ctx.lineTo(13,0);ctx.lineTo(4,5);ctx.fill();ctx.restore();return;}
  if(WEAPON_FALLBACK[s.type]){
    if(s.type==='donkey' && s.warning){
      ctx.strokeStyle='#d7deea';ctx.setLineDash([5,4]);ctx.strokeRect(-20,-8,40,16);ctx.setLineDash([]);
      if(!drawWeaponClip('donkey','activation',s.t,0,-48)) {const image=flightArt.donkey;if(image.naturalWidth)ctx.drawImage(image,-16,-60,32,32);}
      ctx.restore();return;
    }
    if(['doge','moon'].includes(s.type))ctx.rotate(Math.atan2(s.vy,s.vx));
    else if(['goldv2','megatoe','bell'].includes(s.type)&&!reduce)ctx.rotate(s.t*4);
    if(!drawWeaponClip(s.type,'flight',s.t-(s.type==='donkey'?WEAPONS.donkey.warn:0),0,s.type==='donkey'?-30:0)){
      const image=flightArt[s.type],size=s.type==='goldv2'?58:s.type==='donkey'?56:s.type==='megatoe'?12:s.type==='pep'?14:32;
      if(image?.naturalWidth){if(s.type==='megatoe')ctx.drawImage(image,11,3,16,18,-6,-7,12,14);else ctx.drawImage(image,-size/2,-size/2,size,size);}
    }
    ctx.restore();
    if(WEAPONS[s.type].fuse){ctx.fillStyle='#fff';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText(Math.max(1,Math.ceil(WEAPONS[s.type].fuse-s.t)),s.x,s.y-34);}
    return;
  }
  if(s.type==='dynamite'){ctx.drawImage(weaponArt.dynamite,-10,-18,20,25);ctx.fillStyle='#fff3ba';ctx.font='bold 12px monospace';ctx.fillText(Math.max(1,Math.ceil(5-s.t)),0,-22);}
  else if (WEAPONS[s.type].fuse) {
    ctx.fillStyle = ['gold','toe'].includes(s.type)?'#ffd257':s.type==='cluster'?'#c95d36':'#436d32'; if(['gold','toe'].includes(s.type)){ctx.rotate(s.t*5);ctx.fillRect(-5,-9,8,15);for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(-5+i*3,-9,2.5,0,7);ctx.fill();}} ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#8fd27d'; ctx.fillRect(-1, -7, 3, 3);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Tahoma'; ctx.textAlign = 'center'; ctx.fillText(String(Math.max(1, Math.ceil(WEAPONS.grenade.fuse - s.t))), 0, -10);
  } else if (s.type==='revolver'||s.type==='bow'){ctx.rotate(Math.atan2(s.vy,s.vx));ctx.fillStyle=s.type==='bow'?'#e2b67e':'#fff4bb';ctx.fillRect(-14,-1,22,2);ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(4,-4);ctx.lineTo(4,4);ctx.fill();} else if (s.type === 'rocket' || s.type === 'moon') {
    ctx.rotate(Math.atan2(s.vy, s.vx)); ctx.fillStyle = s.type==='moon'?'#d5deea':'#f2f2f2'; ctx.fillRect(-7, -2.5, 12, 5); ctx.fillStyle = s.type==='moon'?'#ffe680':'#e23b3b'; ctx.fillRect(5, -2.5, 3, 5);
    ctx.fillStyle = '#ffb000'; ctx.fillRect(-11 - Math.random() * 4, -1.5, 4, 3);
  } else {
    ctx.fillStyle = '#7a1218'; ctx.fillRect(-1, -16, 2, 30); ctx.fillStyle = '#e0414c'; ctx.fillRect(-5, -10, 10, 18);
  }
  ctx.restore();
}
function draw(t) {
  ctx.save();
  updateCamera(visualDt || 0);
  ctx.scale(zoom, zoom); ctx.translate(OX - camL, OY - camT);
  if (shake > 0 && !reduce) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  sky(t);
  drawMapDecorations();
  ctx.drawImage(ground, 0, 0);
  // Small rooted details follow the real surface, and disappear with destroyed soil.
  for(let x=135;x<W-120;x+=39){
    let y=0;while(y<WATER && !g.mask[y*W+x])y++;
    if(y>=WATER)continue;
    ctx.strokeStyle='#a6c65b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y-9);ctx.moveTo(x,y);ctx.lineTo(x+5,y-7);ctx.stroke();
    if(x%3===0){ctx.fillStyle='#ede0ae';ctx.fillRect(x+11,y-11,3,10);ctx.fillStyle='#c1684d';ctx.beginPath();ctx.ellipse(x+12,y-12,7,4,0,Math.PI,Math.PI*2);ctx.fill();}
  }
  drawWeaponEffects();
  drawHelmetFlights(); // Behind frogs/labels/flags so cosmetic debris cannot obscure identification.
  for (const f of g.frogs) if (f.alive || (f.gone === 'ko' && animator.sample(f, reduce).alpha > 0 && !reduce)) frog(pose(f), t);
    else if (f.gone === 'ko') { ctx.fillStyle = '#9aa3a8'; ctx.fillRect(f.x - 6, f.y - 14, 12, 14); ctx.beginPath(); ctx.arc(f.x, f.y - 14, 6, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#555'; ctx.font = 'bold 7px Tahoma'; ctx.textAlign = 'center'; ctx.fillText('RIP', f.x, f.y - 7); }
  for(const m of g.mines) {
    if(m.type==='frogmine'&&drawWeaponClip('frogmine','activation',m.t,m.x,m.y,reduce&&m.t<1))continue;
    if(m.type==='mine'&&drawWeaponClip('mine','flight',m.t,m.x,m.y,reduce))continue;
    const art=weaponArt[m.type]||weaponArt.mine;const arm=WEAPONS[m.type]?.arm??1;
    if(art.naturalWidth)ctx.drawImage(art,m.x-10,m.y-13,20,20);
    if(m.t>arm){ctx.fillStyle=reduce||Math.sin(t*8)>0?'#ff6b45':'#602d28';ctx.fillRect(m.x-2,m.y-12,4,3);}
  }
  // rope and jetpack flame of the frog whose turn it is
  for (const f of g.frogs) if (f.alive && f.rope) { ctx.strokeStyle = '#d8b878'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x, f.y - 30); ctx.lineTo(f.rope.x, f.rope.y); ctx.stroke(); ctx.fillStyle = '#a8b4ba'; ctx.beginPath(); ctx.arc(f.rope.x, f.rope.y, 3.5, 0, 7); ctx.fill(); }
  for (const f of g.frogs) if (f.alive && f.jet) { if (drawWeaponClip('jetpack', 'flight', animator.time, f.x - f.face * 12, f.y - 28)) {} else { ctx.fillStyle = '#c95d36'; ctx.fillRect(f.x - f.face * 12 - 4, f.y - 40, 8, 22); } if (!weaponClips.get('jetpack/flight')?.image.naturalWidth && g.ctl && (g.ctl.y < 0 || g.ctl.x) && g.frogs[g.current] === f) { ctx.fillStyle = Math.random() < .5 ? '#ffc05b' : '#fff1b8'; ctx.beginPath(); ctx.moveTo(f.x - f.face * 12 - 4, f.y - 18); ctx.lineTo(f.x - f.face * 12 + 4, f.y - 18); ctx.lineTo(f.x - f.face * 12, f.y - 4 + Math.random() * 8); ctx.fill(); }
    ctx.fillStyle = '#000a'; ctx.fillRect(f.x - 16, f.y - 76, 32, 4); ctx.fillStyle = '#ffc05b'; ctx.fillRect(f.x - 16, f.y - 76, 32 * Math.max(0, f.jet.fuel) / 3.5, 4); }
  for (const s of g.shots) shot(pose(s));
  for (const s of g.shots) offscreenMarker(s);
  for (const s of g.shots) if (WEAPONS[s.type]?.role === 'guide') {
    // Doge countdown: big number above it, red and pulsing for the last two seconds.
    const left = WEAPONS[s.type].lifetime - s.t, n = Math.max(0, Math.ceil(left)), hot = left <= 2, k = hot && !reduce ? 1 + .18 * Math.abs(Math.sin(s.t * 9)) : 1;
    const size = Math.round(18 * ui * k);
    ctx.font = `bold ${size}px Tahoma, Verdana, sans-serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = '#000c'; ctx.strokeText(String(n), s.x, s.y - 26 * ui);
    ctx.fillStyle = hot ? '#ff5a3c' : '#ffe680'; ctx.fillText(String(n), s.x, s.y - 26 * ui);
  }
  drawParts(visualDt);
  for (const b of g.booms) {
    if(authoredExplosionAt(b))continue; // Keep the PNG burst visible; physics/debris are unchanged.
    const k = b.t / .5;
    for(let i=0;i<12;i++){const a=i*Math.PI/6,r=b.r*(.6+k*2);ctx.fillStyle=i%2?'#e8b85c':'#674b3e';ctx.fillRect(b.x+Math.cos(a)*r,b.y+Math.sin(a)*r+35*k*k,4*(1-k),4*(1-k));}
    ctx.fillStyle = `rgba(255,${200 - k * 150},40,${1 - k})`; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (.6 + k * .9), 0, 7); ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (.4 + k * 1.4), 0, 7); ctx.stroke();
  }
  drawFootprints();
  water(t);
  splashes = splashes.filter(s => (s.t += visualDt) < .8);
  for (const s of splashes) { ctx.fillStyle = `rgba(220,240,255,${1 - s.t / .8})`; for (let i = -3; i <= 3; i++) ctx.fillRect(s.x + i * 5, WATER - Math.sin((s.t / .8) * Math.PI) * (20 - Math.abs(i) * 4), 3, 6); }
  ctx.font = 'bold 16px Tahoma, Verdana, sans-serif'; ctx.textAlign = 'center';
  for (const x of g.texts) { ctx.globalAlpha = Math.max(0, 1 - x.t / 1.4); ctx.fillStyle = '#000'; ctx.fillText(x.text, x.x + 1, x.y - x.t * 30 + 1); ctx.fillStyle = x.text[0] === '-' ? '#ff4a4a' : '#fff'; ctx.fillText(x.text, x.x, x.y - x.t * 30); ctx.globalAlpha = 1; }
  // aim: a crosshair for the frog whose turn it is (not shown for the CPU before it decides)
  if (g.phase === 'aim' && (!isCpu(g.team) || cpu?.aiming)) {
    const f = me(g);
    if (g.weapon === 'teleport') {
      ctx.strokeStyle = '#9fe3ff'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(aimX, aimY - 25, 16, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#9fe3ff'; ctx.font = 'bold 11px Tahoma'; ctx.textAlign = 'center'; ctx.fillText('TELEPORT HERE', aimX, aimY - 48);
    } else if (g.weapon === 'rope' && !f.rope) {
      // rope preview: where the hook would catch along the aim, or a red line when nothing is in reach
      const ox = f.x, oy = f.y - 30, dx = Math.cos(aim), dy = Math.sin(aim), s = ui; let hit = null, end = ROPE_MAX;
      for (let d = 14; d <= ROPE_MAX; d += 3) { const x = ox + dx * d, y = oy + dy * d; if (x < 0 || x >= W || y < 0 || y >= WATER) { end = d; break; } if (g.mask[Math.floor(y) * W + Math.floor(x)]) { hit = [x, y]; break; } }
      const ex = hit ? hit[0] : ox + dx * end, ey = hit ? hit[1] : oy + dy * end;
      ctx.strokeStyle = hit ? '#d8f5a2' : '#ff6b5a'; ctx.lineWidth = 2 * s; ctx.setLineDash([5 * s, 5 * s]); ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
      if (hit) { ctx.strokeStyle = '#000a'; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.arc(ex, ey, 6 * s, 0, 7); ctx.stroke(); ctx.strokeStyle = '#d8f5a2'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(ex, ey, 6 * s, 0, 7); ctx.stroke(); }
      else { ctx.font = `bold ${Math.round(11 * s)}px Tahoma`; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText('NOTHING TO HOOK', ex + 1, ey - 8 * s + 1); ctx.fillStyle = '#ff6b5a'; ctx.fillText('NOTHING TO HOOK', ex, ey - 8 * s); }
    } else if (targeted(g.weapon)) {
      // Map strikes: a drop line and a target ring where it lands. No aim line, no power meter.
      const col = g.weapon === 'donkey' ? '#d7deea' : g.weapon === 'rain' ? '#7ee07a' : '#e0414c', s = ui;
      let gy = Math.max(0, Math.min(WATER - 1, aimY)); while (gy < WATER && !g.mask[Math.floor(gy) * W + Math.floor(aimX)]) gy++;
      ctx.strokeStyle = col; ctx.lineWidth = 2 * s; ctx.setLineDash([6 * s, 6 * s]); ctx.beginPath(); ctx.moveTo(aimX, -OY); ctx.lineTo(aimX, gy); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#000a'; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.ellipse(aimX, gy, 22 * s, 7 * s, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2.5 * s; ctx.beginPath(); ctx.ellipse(aimX, gy, 22 * s, 7 * s, 0, 0, 7); ctx.stroke();
      const label = { candles: 'CANDLES DROP HERE', rain: 'PEP RAIN HERE', donkey: 'DONKEY LANDS HERE' }[g.weapon] || 'TARGET';
      ctx.font = `bold ${Math.round(12 * s)}px Tahoma`; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(label, aimX + 1, gy - 15 * s + 1); ctx.fillStyle = col; ctx.fillText(label, aimX, gy - 15 * s);
    } else {
      const s = ui, ox = f.x, oy = f.y - 32, dx = Math.cos(aim), dy = Math.sin(aim);
      const cx = ox + dx * 52 * s, cy = oy + dy * 52 * s;
      const p = charging ? power : cpu?.charging ? cpu.p : remoteP > 0 ? remoteP : .55;
      // Soft guide from the hand to the crosshair, then a real trajectory preview.
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.moveTo(ox + dx * 14, oy + dy * 14); ctx.lineTo(cx, cy); ctx.stroke();
      aimArc(f, aim, (charging || cpu?.charging || remoteP > 0) ? p : .55);
      ctx.strokeStyle = '#000a'; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.arc(cx, cy, 7 * s, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(cx, cy, 7 * s, 0, 7); ctx.moveTo(cx - 11 * s, cy); ctx.lineTo(cx + 11 * s, cy); ctx.moveTo(cx, cy - 11 * s); ctx.lineTo(cx, cy + 11 * s); ctx.stroke();
      if (charging || cpu?.charging || remoteP > 0) powerMeter(ox, oy, dx, dy, p, s, t);
    }
  }
  // first seconds of a turn on a phone: how the controls work
  if (touchUI.matches && mine() && g.timer > TURN_TIME - 5 && !charging) {
    const text = targeted(g.weapon) ? 'TAP THE MAP TO PICK A SPOT · THEN FIRE' : noPower(g.weapon) ? 'TAP TO AIM · PRESS FIRE' : 'TAP TO AIM · HOLD FIRE TO SHOOT', size = Math.round(13 * ui);
    ctx.font = `bold ${size}px Tahoma, Verdana, sans-serif`; ctx.textAlign = 'center';
    const w = ctx.measureText(text).width + size;
    ctx.globalAlpha = Math.min(1, g.timer - (TURN_TIME - 5)); ctx.fillStyle = '#000b'; ctx.fillRect(W / 2 - w / 2, 8, w, size * 1.8);
    ctx.fillStyle = '#ffe680'; ctx.fillText(text, W / 2, 8 + size * 1.3); ctx.globalAlpha = 1;
  }
  ctx.restore();
}
// A shot above the visible sky: a bouncing arrow at the top edge with the height, so it never just disappears.
function offscreenMarker(s) {
  const top = camT - OY + 6, L = camL - OX, R = L + VW / zoom;
  if (!(s.y < top - 4) || s.x < L || s.x > R) return;
  const bob = reduce ? 0 : Math.sin(performance.now() / 120) * 2, x = Math.max(L + 16 * ui, Math.min(R - 16 * ui, s.x)), y = top + bob;
  ctx.save(); ctx.translate(x, y); ctx.scale(ui, ui);
  ctx.fillStyle = '#000b'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-11, 15); ctx.lineTo(11, 15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(-7, 13); ctx.lineTo(7, 13); ctx.closePath(); ctx.fill();
  ctx.font = 'bold 11px Tahoma, Verdana, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; const guide = WEAPONS[s.type]?.role === 'guide', left = guide ? WEAPONS[s.type].lifetime - s.t : 0;
  const label = Math.round(top - s.y) + 'm' + (guide ? ' · ' + Math.max(0, Math.ceil(left)) + 's' : '');
  ctx.fillText(label, 1, 28);
  ctx.fillStyle = guide && left <= 2 ? '#ff5a3c' : '#ffe680'; ctx.fillText(label, 0, 27); ctx.restore();
}
// The charge: a row of beads growing out of the frog along the aim, green to red, with the percentage above.
// Empty beads stay as outlines, so the full length is visible from the first moment.
function powerMeter(ox, oy, dx, dy, p, s, t) {
  const n = 14;
  for (let i = 1; i <= n; i++) {
    const d = (14 + i * 8) * s, r = (2.2 + i * .5) * s, x = ox + dx * d, y = oy + dy * d, on = i / n <= p + 1e-6;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
    if (on) { ctx.fillStyle = `hsl(${120 - (i / n) * 120} 95% 52%)`; ctx.fill(); ctx.strokeStyle = '#0008'; ctx.lineWidth = 1.5 * s; ctx.stroke(); }
    else { ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = 1.5 * s; ctx.stroke(); }
  }
  if (p >= 1 && !reduce) {   // full power: the last bead pulses
    const d = (14 + n * 8) * s, k = (Math.sin(t * 14) + 1) / 2;
    ctx.strokeStyle = `rgba(255,80,40,${.4 + k * .5})`; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(ox + dx * d, oy + dy * d, (2.2 + n * .5 + 4 + k * 4) * s, 0, 7); ctx.stroke();
  }
  const size = Math.round(15 * s), label = Math.round(p * 100) + '%';
  ctx.font = `bold ${size}px Tahoma, Verdana, sans-serif`; ctx.textAlign = 'center';
  ctx.lineWidth = 4 * s; ctx.strokeStyle = '#000c'; ctx.strokeText(label, ox, oy - 62 - 8 * s);
  ctx.fillStyle = `hsl(${120 - p * 120} 95% 60%)`; ctx.fillText(label, ox, oy - 62 - 8 * s);
}

// ---------- the bar above the field ----------
function hud() {
  for (const t of [0, 1]) {
    const box = $('#hp' + t); box.replaceChildren();
    for (const f of g.frogs.filter(f => f.team === t)) { const i = document.createElement('i'); i.style.width = Math.max(2, f.hp * (innerWidth < 760 ? .22 : .5)) + 'px'; i.title = f.name + ': ' + f.hp;i.style.background=TEAM[t].band; if (!f.alive) i.className = 'dead'; box.append(i); }
  }
  for(const t of [0,1]){$('#name'+t).textContent=TEAM[t].name+(t===1&&isCpu(1)?' (CPU)':isOnline(t)?' (ONLINE)':'');$('#name'+t).style.color=TEAM[t].band;}
  const f = me(g);
  $('#turn').textContent = g.phase === 'over' ? 'Game over' : `${f.name} (${TEAM[g.team].name})`;
  $('#turn').className = 't' + g.team;
  $('#turn').style.color=TEAM[g.team].band;
  $('#timer').textContent = g.phase === 'aim' ? Math.ceil(g.timer) : g.phase === 'guide' ? dogeLeft() + 's' : g.retreat>0?'RUN '+Math.ceil(g.retreat):'·';
  $('#timer').classList.toggle('low', g.phase === 'aim' && g.timer < 6);
  const wi = $('#wind i'); wi.style.width = Math.abs(g.wind) * 50 + '%'; wi.style.marginLeft = g.wind < 0 ? (50 - Math.abs(g.wind) * 50) + '%' : '50%';
  $('#wind').title = 'Wind ' + (g.wind < 0 ? '← ' : g.wind > 0 ? '→ ' : '') + Math.abs(g.wind * 10) + ': it pushes rockets';
  const mine = !paused && g.phase === 'aim' && !isCpu(g.team) && !remoteTurn();
  const guiding = !paused && g.phase === 'guide' && !isCpu(g.team) && !remoteTurn();
  document.querySelectorAll('.pw-controls button').forEach(b => { b.disabled = !mine && !guiding; });
  for(const id of ['#left','#right','#hop'])$(id).disabled=!(movementAllowed()||guiding);
  if (!mine) $('#skip').disabled = true;
  $('#movement').textContent='MOVE '+Math.floor(g.movement);
  document.querySelectorAll('[data-w]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.w === g.weapon)));
  document.querySelectorAll('[data-w]').forEach(b=>{
    const w=b.dataset.w, count=g.ammo[g.team][w];
    const spec=WEAPONS[w];
    b.disabled=!mine || count===0 || (g.pistolShots>0 && w!=='revolver') || spec?.ready===false;
    b.querySelector('small').textContent=spec?.ready===false?'SOON':Number.isFinite(count)?'× '+count:w==='revolver'?(2-g.pistolShots)+' SHOTS':'UNLIMITED';
  });
  const heldWeapon=WEAPONS[g.weapon];
  $('#weapon-name').textContent=heldWeapon.name;
  const blurb=descriptions[g.weapon]||heldWeapon.hud||'';
  $('#weapon-detail').textContent=heldWeapon.ready===false?blurb+' · NOT PLAYABLE YET':blurb+(heldWeapon.utility?' · TURN GOES ON':' · MAX '+heldWeapon.damage+' HP'+(g.weapon==='goldv2'?' + 5 × 12 HP':g.weapon==='cluster'||g.weapon==='gold'?' + FRAGMENTS':''));
  // The FIRE button only shows on touch screens: tap the map to aim or pick a spot, then press here.
  const fu=me(g);
  const stock=g.weapon==='rope'?(fu.rope?'LET GO':'FIRE THE ROPE'):g.weapon==='jetpack'?(fu.jet?'JETPACK OFF':'START JETPACK'):g.weapon==='teleport'?'TELEPORT HERE':g.weapon==='candles'?'DROP CANDLES':g.weapon==='bat'?'SWING THE BAT':g.weapon==='revolver'?'FIRE · '+(2-g.pistolShots)+' LEFT':'HOLD TO FIRE';
  $('#fire').textContent=g.phase==='guide'?'DETONATE':(heldWeapon.fireLabel||stock);
  // phones hide the weapon readout, so the arsenal button names the weapon in hand
  $('#arsenal-open').textContent=touchUI.matches?'▲ '+(WEAPONS[g.weapon].short||'Arsenal'):'Arsenal';
  $('#angle-read').textContent=Math.round(-aim*180/Math.PI)+'°';
}

// ---------- turns, events, CPU ----------
function pixelFrog(f) { return pixelPreview && pixelAssets && (teamPlayers[f.team][Math.floor(f.id/2)] ?? 0) === PIXEL_PLAYER; }
function observeCharacters(events = []) {
  animator.observe(g, events, { charging: charging || !!cpu?.charging || remoteP > 0,
    durationFor: (f, state) => pixelFrog(f) ? clipDuration(pixelAssets.manifest, state) : undefined,
    onHealthDrop: (f, previousHP, time) => {
      if (pixelFrog(f)) {
        const p = authoredPose(animator.sample(f, reduce), f, pixelAssets.imageKey), frame = pixelFrame(pixelAssets, p, reduce);
        helmets.lose(f, previousHP, time, p, reduce, pixelHelmet(frame, pixelAssets.imageKey));
      } else if (standardPreview) helmets.lose(f, previousHP, time, animator.sample(f, reduce), reduce);
    } });
}
function events() {
  observeCharacters(g.events);
  for (const e of g.events) {
    if(e.type==='boom'&&e.weapon&&!WEAPON_FALLBACK[e.weapon]&&e.r>0){
      const key=e.r>=45?'blastL':e.r>=28?'blastM':'blastS',clip=weaponClips.get(key+'/explosion');
      if(clip?.image.naturalWidth)weaponFX.push({weapon:key,role:'explosion',x:e.x,y:e.y,time:animator.time,authored:true,life:clip.frames/clip.fps});
    }
    if(e.type==='boom'&&WEAPON_FALLBACK[e.weapon]){
      const clip=weaponClips.get(e.weapon+'/explosion'),authored=/\/v1[1-5]\//.test(clip?.src||'');
      weaponFX.push({weapon:e.weapon,role:'explosion',x:e.x,y:e.y,time:animator.time,authored,life:e.weapon==='goldv2'?1.8:authored?clip.frames/clip.fps:.6});
    }
    // v14 pickaxe effects: dirt where it bites, a CLANG burst on a frog, a glint when it is caught
    // v15: sound wave when the bell bounces, a swirl where a frog teleports out and back in
    const fx = (weapon, role, x, y) => { const clip = weaponClips.get(weapon + '/' + role); if (clip?.image.naturalWidth) weaponFX.push({ weapon, role, x, y, time: animator.time, authored: true, life: clip.frames / clip.fps }); };
    if (e.type === 'bell') fx('bell', 'bounce', e.x, e.y - 6);
    if (e.type === 'teleport') { fx('teleport', 'flash', e.from.x, e.from.y - 26); fx('teleport', 'flash', e.to.x, e.to.y - 26); }
    const pickFX = { dig: 'dig', pickhit: 'hit', catch: 'catch' }[e.type];
    if (pickFX) { const clip = weaponClips.get('pickaxe/' + pickFX); if (clip?.image.naturalWidth) weaponFX.push({ weapon: 'pickaxe', role: pickFX, x: e.x, y: e.y, time: animator.time, authored: true, life: clip.frames / clip.fps }); }
    if(weaponFX.length>64)weaponFX.shift();
    if (e.type === 'turn' || e.type === 'fire') camFollow = true;
    if (e.type === 'turn') statsTurn();
    if (e.type === 'fire' && stats) stats.weapon = e.weapon || g.weapon;
    if (e.type === 'ko') stats.kos.push({ name: e.name, by: stats.shooter });
    if (e.type === 'turn') { resetSteering();closeArsenal();keys.clear();clearCharge();pending=[];remoteP=0;aimPointer=null;held.l=held.r=held.u=0; const f = me(g); cpu = null; aim = f.face > 0 ? -Math.PI / 4 : -3 * Math.PI / 4; aimX = f.x;
      status(isCpu(g.team) ? `${f.name} (${TEAM[g.team].name}, CPU) is thinking…` : isOnline(g.team) ? `${f.name} (${TEAM[g.team].name}) is playing on the other device…` : touchUI.matches ? `${f.name}: tap the map to aim · hold FIRE to shoot · ◀ ▶ walk · ↑ jump, twice for a backflip` : `${f.name}: A/D move · Space jump · Space ×2 backflip · Right click arsenal · Hold left click fire`); }
    if (e.type === 'fire') {pointerHolds.clear();closeArsenal();keys.clear();held.l=held.r=held.u=held.pitch=0;steerY=null;clearCharge();remoteP=0;status(g.phase==='guide'?(touchUI.matches?'Fly the Doge: ◀ ▶ turn, ↑ climbs, drag on the map to steer up or down, DETONATE blows it up.':'Fly the Doge: A/D turn, W/S nose up / down, Enter or Space detonates.'):g.retreat>0?'RETREAT · 3 seconds to find cover!':'Revolver: aim your second shot.');}
    if (e.type === 'boom') {shake=9;beep(65,.35);if(e.r)debris(e.x,e.y,e.r);}
    if (e.type === 'bell') {beep(880,.08);weaponFX.push({weapon:'bell',role:'activation',x:e.x,y:e.y,time:animator.time,life:.6});}
    if (e.type === 'rope') {beep(520,.06);status('Hooked! A/D swing · W/S shorter/longer · Space lets go. Your turn goes on.');}
    if (e.type === 'unrope') status('Let go of the rope.');
    if (e.type === 'jet') {beep(180,.2);status('Jetpack on: W flies up, A/D sideways. Your turn goes on.');}
    if (e.type === 'teleport') {beep(880,.1);sparkle(e.from.x,e.from.y);sparkle(e.to.x,e.to.y);status('Teleported! Your turn goes on.');}
    if (e.type === 'miss') status(g.weapon==='rope'?'Nothing to hook there. Aim at the ground or a cliff.':'No room there. Pick another spot.');
    if (e.type === 'splash' || e.type === 'plop') splashes.push({ x: e.x ?? W / 2, t: 0 });
    if (e.type === 'ko') { status(`${e.name} popped and is out of the war.`); if (e.x !== undefined) frogPop(e.x, e.y); }
    if (e.type === 'timeout') status('Too slow! The turn goes to the other team.');
    if (e.type === 'over') over();
  }
  g.events.length = 0;
}
function cpuTick(dt) {
  if(!isCpu(g.team))return;
  if(g.phase==='fire'&&g.retreat>0){const dir=retreatDirection(g);if(dir)for(let i=0;i<Math.max(1,Math.round(dt/STEP));i++)walk(g,dir);return;}
  if(g.phase!=='aim')return;
  if (!cpu) cpu = { wait: .65, plan: null,move:0 };
  cpu.wait -= dt;
  if (cpu.wait > 0) return;
  if(!cpu.plan&&cpu.move<.8&&g.movement>80){
    const f=me(g),target=aliveOf(g,1-g.team).sort((a,b)=>Math.abs(a.x-f.x)-Math.abs(b.x-f.x))[0];
    const danger=g.mines.some(m=>Math.hypot(m.x-f.x,m.y-f.y)<85);
    const dir=danger?retreatDirection(g):target&&Math.abs(target.x-f.x)>200?safeDirection(g,target.x>f.x?1:-1):0;
    cpu.move+=dt;
    if(dir){for(let i=0;i<Math.max(1,Math.round(dt/STEP));i++)walk(g,dir);return;}
  }
  if(cpu.plan&&cpu.shotNumber!==g.pistolShots){cpu.plan=null;cpu.t=0;}
  if (!cpu.plan) { cpu.plan = cpuPlan(g);cpu.shotNumber=g.pistolShots; g.weapon = cpu.plan.weapon; cpu.aiming = true; cpu.from = aim; cpu.t = 0; cpu.wait = 0; return; }
  cpu.t += dt;
  const k = Math.min(1, cpu.t / .7);
  if (g.weapon === 'candles') aimX = me(g).x + (cpu.plan.tx - me(g).x) * k;
  else aim = cpu.from + (cpu.plan.angle - cpu.from) * k;
  if (k < 1) return;
  cpu.charging = true; cpu.p = Math.min(cpu.plan.power, (cpu.t - .7) / 1.1);
  if (cpu.p >= cpu.plan.power) { cpu.charging = false; fire(g, cpu.plan.angle, cpu.plan.power, cpu.plan.tx); }
}
// ---------- battle report: who did the damage, the best shot, the knockouts ----------
let stats = null;
function statsReset() { stats = { started: performance.now(), turns: 0, shooter: null, hp: null, frogs: {}, best: null, kos: [] }; }
function statsTurn() {
  if (!stats || !g) return;
  if (stats.hp && stats.shooter != null) {
    const by = g.frogs.find(f => f.id === stats.shooter); let dealt = 0, own = 0;
    for (const f of g.frogs) { const lost = Math.max(0, (stats.hp[f.id] ?? 0) - Math.max(0, f.alive ? f.hp : 0)); if (!lost || !by) continue; if (f.team === by.team) own += lost; else dealt += lost; }
    if (by) { const r = stats.frogs[by.id] ||= { name: by.name, team: by.team, dealt: 0, own: 0, kos: 0 }; r.dealt += dealt; r.own += own; if (dealt && (!stats.best || dealt > stats.best.dmg)) stats.best = { dmg: dealt, name: by.name, team: by.team, weapon: stats.weapon }; }
    for (const k of stats.kos.filter(k => !k.counted)) { k.counted = true; const r = by && stats.frogs[by.id]; const victim = g.frogs.find(f => f.name === k.name); if (r && victim && victim.team !== by.team) r.kos++; }
  }
  stats.hp = Object.fromEntries(g.frogs.map(f => [f.id, f.alive ? f.hp : 0]));
  if (g.phase !== 'over') { stats.turns++; stats.shooter = me(g)?.id ?? null; }
}
function over() {
  if (!stats) statsReset();
  statsTurn();
  const w = g.winner, el = $('#over'), col = w >= 0 ? (teamColors[w] != null ? COLORS[teamColors[w]].hex : TEAM[w].band) : '#5fb8e8';
  el.style.setProperty('--team', col); el.classList.toggle('end-draw', w < 0);
  const title = w === -1 ? 'THE POND WINS' : `${TEAM[w].name} WINS!`;
  $('#over-title').textContent = title; $('#over-title').dataset.text = title;
  const alive = w >= 0 ? g.frogs.filter(f => f.alive && f.team === w) : [];
  $('#over-text').textContent = w >= 0 ? (alive.length === 1 ? `${alive[0].name} is the last frog standing.` : `${alive.length} frogs still standing. ${TEAM[w].name} claim the pond.`) : 'Everybody ended up in the water.';
  const rows = Object.values(stats.frogs), mvp = rows.slice().sort((a, b) => b.dealt + b.kos * 25 - (a.dealt + a.kos * 25))[0];
  const team = t => rows.filter(r => r.team === t).reduce((n, r) => n + r.dealt, 0), t0 = team(0), t1 = team(1), tot = Math.max(1, t0 + t1);
  const secs = Math.round((performance.now() - stats.started) / 1000), time = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  const bestW = stats.best?.weapon && WEAPONS[stats.best.weapon] ? ' · ' + (WEAPONS[stats.best.weapon].short || WEAPONS[stats.best.weapon].name) : '';
  const card = (label, big, small = '') => `<div class="end-card"><span>${label}</span><b>${big}</b><small>${small}</small></div>`;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  $('#end-stats').innerHTML =
    card('MVP', mvp && mvp.dealt ? esc(mvp.name) : '—', mvp && mvp.dealt ? `${mvp.dealt} damage · ${mvp.kos} KO` : 'nobody landed a hit') +
    card('BEST SHOT', stats.best ? stats.best.dmg + ' HP' : '—', stats.best ? esc(stats.best.name) + bestW : '') +
    card('KNOCKOUTS', String(g.frogs.filter(f => !f.alive).length), `in ${stats.turns} turn${stats.turns === 1 ? "" : "s"} · ${time}`) +
    `<div class="end-card end-bar"><span>DAMAGE</span><div class="bar"><i></i><i></i></div><small>${TEAM[0].name} ${t0} · ${t1} ${TEAM[1].name}</small></div>`;
  // the page's CSP blocks style="" in markup, so the bar widths are set through the CSSOM
  $('#end-stats').querySelectorAll('.bar i').forEach((bar, t) => { bar.style.setProperty('--w', ((t ? t1 : t0) / tot * 100).toFixed(1) + '%'); bar.style.setProperty('--c', COLORS[teamColors[t]]?.hex || TEAM[t].band); });
  paintReport(w, secs, time);
  endReport(false); $('#end-online').hidden = true; $('#end-online').replaceChildren();
  if (room && net) reportResult(w, endReason); endReason = '';
  endConfetti(w >= 0 ? col : '#9fe3ff');
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  el.hidden = false; status('Game over.'); endCrew(alive, w);
  $('#again').disabled = !!net && !net.host; $('#again').textContent = net && !net.host ? 'The host starts the rematch' : 'Play again';
}

// ---------- the match stats page (BATTLE REPORT → MATCH STATS) ----------
function frogRows() {
  return (g?.frogs || []).map(f => { const r = stats?.frogs?.[f.id] || {}; return { n: String(f.name).slice(0, 18), t: f.team, d: r.dealt || 0, o: r.own || 0, k: r.kos || 0, a: !!f.alive }; });
}
function paintReport(w, secs, time) {
  const rows = frogRows(), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mapName = MAPS[g.map]?.name || MAPS[opts.map]?.name || '';
  const best = stats.best ? `${stats.best.dmg} HP by ${esc(stats.best.name)}${stats.best.weapon && WEAPONS[stats.best.weapon] ? ' (' + esc(WEAPONS[stats.best.weapon].short || WEAPONS[stats.best.weapon].name) + ')' : ''}` : 'nobody landed a hit';
  const team = t => {
    const list = rows.filter(r => r.t === t).sort((a, b) => b.d + b.k * 25 - (a.d + a.k * 25));
    const sum = k => list.reduce((n, r) => n + r[k], 0), col = COLORS[teamColors[t]]?.hex || TEAM[t].band;
    return `<tbody class="rt"><tr class="rt-head"><th colspan="5"><i class="rt-dot" data-col="${col}"></i>${esc(TEAM[t].name)}${w === t ? ' <em>WINNER</em>' : ''}</th></tr>` +
      list.map(r => `<tr class="${r.a ? '' : 'rt-ko'}"><td>${esc(r.n)}${r.a ? '' : ' <small>†</small>'}</td><td>${r.d}</td><td>${r.k}</td><td>${r.o}</td><td>${r.a ? 'standing' : 'knocked out'}</td></tr>`).join('') +
      `<tr class="rt-sum"><td>Team</td><td>${sum('d')}</td><td>${sum('k')}</td><td>${sum('o')}</td><td>${list.filter(r => r.a).length} of ${list.length} left</td></tr></tbody>`;
  };
  $('#report-meta').innerHTML = `<span><b>${esc(mapName)}</b> map</span><span><b>${stats.turns}</b> turns</span><span><b>${time}</b> played</span><span>best shot <b>${best}</b></span>`;
  $('#report-table').innerHTML = '<thead><tr><th>Frog</th><th>Damage</th><th>KOs</th><th>Own goals</th><th>End</th></tr></thead>' + team(0) + team(1);
  $('#report-table').querySelectorAll('.rt-dot').forEach(d => d.style.setProperty('background', d.dataset.col));   // CSP: no style="" in markup
  $('#report-online').replaceChildren();
}
function endReport(open) {
  $('#over').classList.toggle('report-open', open);
  $('#end-report').hidden = !open;
  (open ? $('#end-report-close') : $('#end-report-open'))?.focus?.({ preventScroll: true });
}

function endConfetti(col) {
  const box = $('#end-confetti'); box.replaceChildren(); if (reduce) return;
  for (let i = 0; i < 70; i++) { const c = document.createElement('i'); c.style.cssText = `left:${Math.random() * 100}%;--d:${2.6 + Math.random() * 2.4}s;--w:${(Math.random() * 1.8).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;background:${[col, '#ffe14d', '#fff6d8', col, '#ff9a1f'][i % 5]}`; box.append(c); }
}
let endRaf = 0;
// Winners do the victory dance: the pixel v06 clip when it is loaded, the portrait art otherwise.
function endCrew(frogs, w) {
  cancelAnimationFrame(endRaf);
  const c = $('#end-crew'), x = c.getContext('2d'), t0 = performance.now();
  const loop = now => {
    if ($('#over').hidden) return;
    const t = (now - t0) / 1000; x.clearRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false;
    if (w < 0) { x.fillStyle = '#2b7fb8'; x.beginPath(); x.moveTo(0, 150); for (let i = 0; i <= c.width; i += 12) x.lineTo(i, 150 + Math.sin(i * .04 + t * 3) * 6); x.lineTo(c.width, 190); x.lineTo(0, 190); x.fill(); }
    const n = frogs.length, gap = Math.min(150, c.width / Math.max(1, n));
    frogs.forEach((f, i) => {
      const cx = c.width / 2 + (i - (n - 1) / 2) * gap, delay = .25 + i * .18, k = Math.min(1, Math.max(0, (t - delay) * 3)); if (!k) return;
      const hop = reduce ? 0 : Math.abs(Math.sin((t - delay) * 4 + i)) * 14;
      x.save(); x.translate(cx, 182 - hop); x.globalAlpha = k;
      x.fillStyle = '#0006'; x.beginPath(); x.ellipse(0, hop, 34 - hop, 7, 0, 0, 7); x.fill();
      const choice = teamPlayers[f.team][Math.floor(f.id / 2)] ?? 0;
      if (pixelPreview && pixelAssets && choice === PIXEL_PLAYER) {
        const frame = spriteFrame(pixelAssets.manifest, 'victory', reduce ? 0 : t - delay), q = frameGeometry(frame), h = pixelHelmet(frame, pixelAssets.imageKey);
        x.scale(1.45 * (i % 2 ? -1 : 1), 1.45); x.drawImage(pixelAssets.image, q.sx, q.sy, q.sw, q.sh, q.x, q.y, q.width, q.height);
        x.drawImage(pixelAssets.helmet, ...h.rect, h.x, h.y, h.width, h.height);
      } else { const img = playerArt[choice]; if (img?.naturalWidth) { const p = PLAYERS[choice], [sx, sy, sw, sh] = p.rect || [0, 0, img.naturalWidth, img.naturalHeight], hh = 120, ww = hh * sw / sh; x.drawImage(img, sx, sy, sw, sh, -ww / 2, -hh, ww, hh); } }
      x.restore();
      x.font = 'bold 15px Tahoma, Verdana, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#000'; x.fillText(f.name, cx + 1, 46 + 1); x.fillStyle = '#fff0bd'; x.fillText(f.name, cx, 46);
    });
    endRaf = requestAnimationFrame(loop);
  };
  endRaf = requestAnimationFrame(loop);
}
// ---------- start ----------
// What both devices need to build the same match. Names, colors and characters are only looks.
function readPacks() {
  const on = {};
  document.querySelectorAll('#arsenal-packs [data-pack]').forEach(box => { if (box.checked) on[box.dataset.pack] = true; });
  return normalizePacks(on);
}
function menuSetup() {
  return { seed: opts.mapSeed, map: opts.map, perTeam: opts.n, packs: readPacks(),
    names: [0, 1].map(t => $('#team' + t).value.trim().slice(0, 18) || (t ? 'FUD' : 'PEP')),
    colors: [...teamColors], players: teamPlayers.map(list => list.slice()) };
}
// A setup may come from the other device, so every value is checked before use.
function applyLooks(s) {
  for (const t of [0, 1]) {
    const name = typeof s.names?.[t] === 'string' ? s.names[t].trim().slice(0, 18) : '';
    TEAM[t].name = name || (t ? 'FUD' : 'PEP');
    const c = s.colors?.[t];
    if (Number.isInteger(c) && c >= 0 && c < COLORS.length) teamColors[t] = c;
    s.players?.[t]?.slice?.(0, teamPlayers[t].length).forEach((p, i) => { if (Number.isInteger(p) && p >= 0 && p < PLAYERS.length) teamPlayers[t][i] = p; });
  }
  if (teamColors[0] === teamColors[1]) teamColors[1] = (teamColors[0] + 1) % COLORS.length;
  for (const t of [0, 1]) { TEAM[t].band = COLORS[teamColors[t]].hex; TEAM[t].text = '#fff0cc'; }
}
function start() {
  const setup = menuSetup();
  if (net && room) setup.mid = newMid();   // the id both devices report the result under (update_frogageddon_stats.sql)
  if (net) { net.begin(setup); if (!net.g) menuButton(); return; }   // online: starts when the other device is there
  if (opts.mode === 'online') return;   // online, but no room yet
  seed = setup.seed; applyLooks(setup);
  g = newGame({ seed, map: setup.map, perTeam: setup.perTeam, cpu: [false, opts.mode === 'cpu'], level: opts.level, packs: setup.packs });
  startTurn(g); launch();
}
function launch() {
  animator.reset(); helmets.restore(g);weaponFX=[];resetSteering();
  statsReset();zoom=1;camL=camT=0;camFollow=true;if(touchUI.matches)setZoom(1.8);uiFor();paused=false;$('#pause').textContent='Pause';acc=0;pending=[];remoteP=0;clearCharge();held.l=held.r=held.u=0;mountExpansion(g.packs);paintGround();events();hud();
  $('#menu').hidden = true; $('#over').hidden = true; cv.focus({ preventScroll: true });
}
// One step of this device's input: held keys and buttons as bits, plus the queued actions.
function localInput() {
  if(mine()&&arsenal.hidden&&!me(g).rope&&!me(g).jet){const dir=(keys.has("KeyS")||keys.has("ArrowDown")?1:0)-(keys.has("KeyW")||keys.has("ArrowUp")?1:0);aim+=dir*1.5*STEP*(me(g).face||1);}
  if (!movementAllowed() && !guiding()) return { m: 0, a: pending.splice(0) };
  const up = keys.has('KeyW') || keys.has('ArrowUp') || held.u || held.pitch < 0, down = keys.has('KeyS') || keys.has('ArrowDown') || held.pitch > 0;
  return { m: (held.l ? KEY.L : 0) | (held.r ? KEY.R : 0) | (up ? KEY.U : 0) | (down ? KEY.D : 0), a: pending.splice(0) };
}
function frame(now) {
  const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
  visualDt=paused?0:dt;
  animator.advance(visualDt);
  if (g && !paused && !['over','menu'].includes(g.phase)) {
    if (charging) { power = Math.min(1, (now - chargeAt) / 1300); $('#power').style.width = power * 100 + '%'; fb.style.setProperty('--charge', power.toFixed(3)); }
    acc += dt;
    while (acc >= STEP) {
      for(const o of [...g.frogs,...g.shots])previousPose.set(o,{x:o.x,y:o.y});
      if (!net) applyInput(g, localInput());
      else if (net.drives()) { net.view = [aim, aimX, aimY, charging ? power : 0]; net.advance(localInput()); }
      else {
        // the other device's turn: replay its steps; catch up when they arrive in a bunch
        const lag = net.backlog();
        if (!net.pump(lag > 12 ? lag - 6 : 1)) acc = STEP;
      }
      acc -= STEP;
      for (const r of g.dirty) paintGround(...r); g.dirty.length = 0;
      events();
      if (g.phase === 'over') break;
    }
    cpuTick(dt);
    shake = Math.max(0, shake - dt * 30);
    hudTime+=dt;if(hudTime>.08){hud();hudTime=0;}
  }
  if (g && !paused) {
    observeCharacters();
    draw(animator.time);
  }
  requestAnimationFrame(frame);
}

// ---------- controls ----------
const mine = () => !paused && g && g.phase === 'aim' && !isCpu(g.team) && !remoteTurn();
const guiding = () => !paused && g && g.phase === 'guide' && !isCpu(g.team) && !remoteTurn() && $('#menu').hidden;
const movementAllowed=()=>!paused&&g&&!isCpu(g.team)&&!remoteTurn()&&canMove(g)&&$('#menu').hidden;
const keys=new Set(), pointerHolds=new PointerHolds();
function resetSteering(){pointerHolds.clear();keys.clear();held.l=held.r=held.u=held.pitch=0;steerY=null;aimPointer=null;}
const arsenal=document.createElement('div');
arsenal.className='pw-arsenal';arsenal.hidden=true;arsenal.setAttribute('role','dialog');arsenal.setAttribute('aria-label','Choose a weapon');
arsenal.innerHTML='<div class="arsenal-title">ARSENAL <span>1–0 · C R J T · ESC TO CLOSE</span><button type="button" aria-label="Close weapon selection">×</button></div><div class="pw-weapons">'+$('#weapon-options').innerHTML+'</div>';
document.body.append(arsenal);
for(const b of arsenal.querySelectorAll('[data-w]'))b.setAttribute('aria-label',WEAPONS[b.dataset.w].name);
function mountExpansion(packs) {
  const box = arsenal.querySelector('.pw-weapons');
  box.querySelectorAll('[data-pack]').forEach(b => b.remove());
  const list = hudWeapons(packs);
  for (const w of list) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.w = w.id; b.dataset.pack = w.pack;
    b.title = w.name + ' · key ' + w.key;
    b.setAttribute('aria-label', w.name);
    const artId={goldv2:'golden_foot_v2',bell:'bell_bomb',frogmine:'frog_mine',moon:'moon_rocket',ban:'ban_hammer',rain:'pep_rain',doge:'doge_flyer',donkey:'silver_donkey',pickaxe:'pickaxe'}[w.id];
    b.innerHTML = '<span class="weapon-key">'+w.key+'</span><img src="art/arsenal-polish/hud_64/'+artId+'.png" alt=""><span>'+w.short+'</span><small></small>';
    b.querySelector('img').onerror=e=>{e.target.onerror=null;e.target.src='img/pondwars/'+w.id+'.svg';};
    b.addEventListener('click', () => chooseWeapon(w.id));
    box.append(b);
    if (!weaponArt[w.id]) { const img = new Image(); img.src = 'img/pondwars/' + (WEAPON_FALLBACK[w.id]||w.id) + '.svg'; weaponArt[w.id] = img; }
  }
  heldIcons();
  const extra = list.map(w => w.key).join(' ');
  arsenal.querySelector('.arsenal-title span').textContent = '1–0 · C R J T' + (extra ? ' · ' + extra : '') + ' · ESC TO CLOSE';
}
arsenal.addEventListener('focusin',e=>{const b=e.target.closest('[data-w]');if(b)arsenal.querySelector('.arsenal-title span').textContent=WEAPONS[b.dataset.w].name;});
function clearCharge(){charging=false;power=0;$('#power').style.width='0%';$('#fire').style.setProperty('--charge','0');}
function closeArsenal(focus=false){arsenal.hidden=true;if(focus)cv.focus({preventScroll:true});}
function openArsenal(x,y){
  if(!mine())return;
  if(!arsenal.hidden){closeArsenal(true);return;}
  clearCharge();keys.clear();held.l=held.r=0;arsenal.hidden=false;hud();
  const r=arsenal.getBoundingClientRect();
  arsenal.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+'px';
  arsenal.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+'px';
  arsenal.querySelector('[data-w]:not(:disabled)')?.focus({preventScroll:true});
}
arsenal.addEventListener('pointerover',e=>{const b=e.target.closest('[data-w]');if(b)arsenal.querySelector('.arsenal-title span').textContent=WEAPONS[b.dataset.w].name;});
arsenal.querySelector('.arsenal-title button').onclick=()=>closeArsenal(true);
// Which kind of pointer was used last: a long press with a finger must not open the arsenal or a browser menu.
let lastPointer = 'mouse', aimPointer = null;
document.addEventListener('pointerdown', e => { lastPointer = e.pointerType || 'mouse'; }, true);
cv.addEventListener('contextmenu',e=>{e.preventDefault();if(lastPointer==='mouse')openArsenal(e.clientX,e.clientY);});
arsenal.addEventListener('contextmenu',e=>{e.preventDefault();closeArsenal(true);});
document.addEventListener('pointerdown',e=>{if(!arsenal.hidden&&!arsenal.contains(e.target)&&e.button===0){closeArsenal(true);e.preventDefault();e.stopPropagation();}},true);
// iPhone: holding a finger down selects text and shows the copy/paste bubble. Only the name fields may select text.
const typing = t => (t?.nodeType === 1 ? t : t?.parentElement)?.closest?.('input,textarea,select');
document.addEventListener('selectstart', e => { if (!typing(e.target)) e.preventDefault(); });
document.addEventListener('contextmenu', e => { if (lastPointer !== 'mouse' && !typing(e.target)) e.preventDefault(); });
const unselect = () => { const s = getSelection?.(); if (s && s.rangeCount && !typing(s.anchorNode)) s.removeAllRanges(); };
// The battlefield and the hold buttons run on pointer events. Cancelling touchstart stops the long-press
// loupe, the callout and double-tap zoom on iOS; pointer events still arrive.
for (const el of [cv, $('#fire'), $('#left'), $('#right'), $('#hop')]) el.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); unselect(); }, { passive: false });
function jump(){if(!movementAllowed()||!arsenal.hidden)return;clearCharge();pending.push({t:'jump'});}
function toWorld(e) { const r = cv.getBoundingClientRect(); const scale=Math.min(r.width/VW,r.height/VH),padX=(r.width-VW*scale)/2,padY=(r.height-VH*scale)/2; return [((e.clientX-r.left-padX)/scale)/zoom+camL-OX,((e.clientY-r.top-padY)/scale)/zoom+camT-OY]; }
function toCanvas(e) { const r = cv.getBoundingClientRect(); const scale=Math.min(r.width/VW,r.height/VH),padX=(r.width-VW*scale)/2,padY=(r.height-VH*scale)/2; return [(e.clientX-r.left-padX)/scale,(e.clientY-r.top-padY)/scale]; }
function aimAt(e) {
  if (guiding()) {
    const [, y] = toWorld(e);
    if (steerY == null) { steerY = y; return; }
    const dy = y - steerY; steerY = y;
    held.pitch = dy > 2 ? 1 : dy < -2 ? -1 : 0;
    return;
  }
  if (!mine()) return;
  const [x, y] = toWorld(e), f = me(g), d = x >= f.x ? 1 : -1;
  aimX = Math.max(30, Math.min(W - 30, x)); aimY = y; aim = Math.atan2(y - (f.y - 32), x - f.x);
  pending = pending.filter(a => a.t !== 'face');
  if (f.face !== d) pending.push({ t: 'face', d });
}
// Weapons with no throw strength (map strikes, placed items, melee, utilities, the Doge launch) fire on press:
// no power meter, the target is wherever you last aimed or tapped.
function noPower(id) { const w = WEAPONS[id]; return !!(w && (w.utility || w.tap || id === 'candles')); }
function targeted(id) { return id === 'candles' || ['strike', 'salvo'].includes(WEAPONS[id]?.role); }
function beginCharge() { if (guiding()) { pending.push({ t: 'detonate' }); return; } if (!mine() || charging || !arsenal.hidden) return;
  if (noPower(g.weapon)) { clearCharge(); pending.push({ t: 'fire', a: aim, p: 1, x: aimX, y: aimY }); return; }
  charging = true; chargeAt = performance.now(); power = 0; }
function release(cancelShort) {
  if (!charging) return;
  const heldFor = performance.now() - chargeAt; clearCharge();
  if (!mine()) return;
  if (WEAPONS[g.weapon].utility || WEAPONS[g.weapon].tap) { pending.push({ t: 'fire', a: aim, p: 1, x: aimX, y: aimY }); return; }   // utilities and tap weapons: a tap is enough
  if (cancelShort && heldFor < 180) return;   // a short click only aims
  pending.push({ t: 'fire', a: aim, p: Math.max(.08, Math.min(1, heldFor / 1300)), x: aimX, y: aimY });
}
// Mouse: move to aim, hold the left button to charge, let go to fire.
// Touch and pen: tap or drag on the battlefield only aims; the FIRE button charges and fires.
// One thumb can hold FIRE while the other finger keeps adjusting the aim.
// Two fingers on the battlefield: pinch to zoom, move both to pan (like a photo). One finger still aims.
const touches = new Map(); let pinch = null;
function pinchState() { const [a, b] = [...touches.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; }
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return;
  touches.set(e.pointerId, toCanvas(e));
  if (touches.size === 2) { pinch = { ...pinchState(), z: zoom }; if (aimPointer !== null) { aimPointer = null; held.pitch = 0; steerY = null; } }
}, true);
cv.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, toCanvas(e));
  if (pinch && touches.size === 2) {
    const p = pinchState(); setZoom(pinch.z * p.d / pinch.d, p.mx, p.my);
    camL -= (p.mx - pinch.mx) / zoom; camT -= (p.my - pinch.my) / zoom; clampCam(); pinch.mx = p.mx; pinch.my = p.my; camFollow = false;
    e.stopImmediatePropagation();
  }
}, true);
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; }, true);
cv.addEventListener('wheel', e => { if (!g || !$('#menu').hidden) return; e.preventDefault(); const [px, py] = toCanvas(e); setZoom(zoom * Math.exp(-e.deltaY * .0015), px, py); }, { passive: false });
cv.addEventListener('pointerdown', e => {
  if (e.button) return; e.preventDefault(); unselect(); cv.focus({ preventScroll: true });
  if (pinch) return;
  if (e.pointerType === 'mouse') { cv.setPointerCapture(e.pointerId); aimAt(e); beginCharge(); return; }
  if (aimPointer !== null) return;
  aimPointer = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch {} aimAt(e);
});
cv.addEventListener('pointermove', e => { if (pinch) return; if (e.pointerType === 'mouse' || e.pointerId === aimPointer) aimAt(e); });
cv.addEventListener('pointerup',e=>{if(e.pointerId===aimPointer){held.pitch=0;steerY=null;aimPointer=null;}else if(e.pointerType==='mouse')release(true);});
cv.addEventListener('pointercancel', e => { if (e.pointerId === aimPointer) {aimPointer=null;held.pitch=0;steerY=null;} else if (e.pointerType === 'mouse') clearCharge(); });
cv.addEventListener('lostpointercapture', e => { if (e.pointerId === aimPointer) {aimPointer=null;held.pitch=0;steerY=null;} else if (e.pointerType === 'mouse' && charging) clearCharge(); });
// Zoom buttons in the top-right corner of the battlefield.
const zoomBar = document.createElement('div'); zoomBar.className = 'pw-zoom';
zoomBar.innerHTML = '<button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="fit" aria-label="Show the whole map">⤢</button>';
cv.parentElement.append(zoomBar);
zoomBar.addEventListener('pointerdown', e => e.stopPropagation());
zoomBar.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; const z = b.dataset.z; setZoom(z === 'in' ? zoom * 1.35 : z === 'out' ? zoom / 1.35 : 1); camFollow = true; cv.focus({ preventScroll: true }); });
const fb = $('#fire');
bindHold(fb,beginCharge,()=>release(false),clearCharge);
for (const [id, k] of [['#left', 'l'], ['#right', 'r']]) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}pointerHolds.press(k,e.pointerId);held[k]=1; });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t,e=>{pointerHolds.release(k,e.pointerId);held[k]=Number(pointerHolds.active(k));});
}
$('#arsenal-open').onclick=e=>{const r=e.target.getBoundingClientRect();openArsenal(r.left,r.top-250);};
// ↑ reacts on touch-down (a quick second tap is the backflip); hold it to fly up with the jetpack.
// A keyboard "click" on the focused button (detail 0) still jumps.
const hopButton = $('#hop');
hopButton.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); try { hopButton.setPointerCapture(e.pointerId); } catch {} if(g&&g.phase==='guide'){pointerHolds.press('u',e.pointerId);held.u=1;} else if (g && me(g).jet) held.u = 1; else jump(); });
hopButton.addEventListener('click', e => { if (e.detail === 0) jump(); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) hopButton.addEventListener(t,e=>{pointerHolds.release('u',e.pointerId);held.u=Number(pointerHolds.active('u'));});
$('#skip').addEventListener('click', () => { if (mine()) { pending.push({ t: 'skip' }); status('Turn skipped.'); } });
function chooseWeapon(w) {
  const spec = WEAPONS[w];
  if (mine() && spec && !g.pistolShots && weaponAllowed(g, w) && spec.ready !== false && g.ammo[g.team][w] !== 0) {
    clearCharge(); pending.push({ t: 'weapon', w }); closeArsenal(true);
  }
}
document.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', () => chooseWeapon(b.dataset.w)));
document.addEventListener('keydown', e => {
  if(e.code==='Escape'){closeArsenal(true);return;}
  if (!g || e.target.closest('input,textarea,select') || !$('#menu').hidden || !$('#over').hidden || !$('#home').hidden) return;
  const k=e.code;
  if(['Equal','NumpadAdd','Minus','NumpadSubtract'].includes(k)){e.preventDefault();setZoom(zoom*(['Equal','NumpadAdd'].includes(k)?1.25:.8));camFollow=true;return;}
  if(k==='Enter'){e.preventDefault();if(!e.repeat&&guiding()){pending.push({t:'detonate'});return;}if(!e.repeat)beginCharge();return;}
  if(k==='Space'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&guiding()){pending.push({t:'detonate'});return;}if(!e.repeat)jump();return;}
  if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k)){
    e.preventDefault();if((movementAllowed()||guiding())&&arsenal.hidden){keys.add(k);held.l=keys.has('ArrowLeft')||keys.has('KeyA');held.r=keys.has('ArrowRight')||keys.has('KeyD');}
  }else if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(k)){
    e.preventDefault();if((mine()||guiding())&&arsenal.hidden)keys.add(k);
  }else if((/^Digit[0-9]$/.test(k)||['KeyC','KeyR','KeyJ','KeyT'].includes(k))&&mine()){
    const w={KeyC:'candles',KeyR:'rope',KeyJ:'jetpack',KeyT:'teleport'}[k]||['drill','rocket','bat','grenade','cluster','revolver','bow','gold','mine','dynamite'][Number(k.slice(-1))];
    chooseWeapon(w);
  }else if(mine()){
    const extra=hudWeapons(g.packs).find(w=>w.code===k);
    if(extra)chooseWeapon(extra.id);
  }
},true);
document.addEventListener('keyup',e=>{if(e.code==='Enter'){e.preventDefault();release(false);}keys.delete(e.code);if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){held.l=keys.has('ArrowLeft')||keys.has('KeyA');held.r=keys.has('ArrowRight')||keys.has('KeyD');}if(e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();}},true);
// Online the other device keeps playing, so leaving the tab only lets go of the controls.
function pauseGame(){closeArsenal();resetSteering(); if(net){clearCharge();return;} if(!g || ['menu','over'].includes(g.phase))return;paused=true;pending=[];clearCharge();$('#pause').textContent='Resume';status('PAUSED · The pond can wait.');hud();}
window.addEventListener('blur',pauseGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame();});
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data==='pondwars-pause')pauseGame();});
$('#pause').onclick=()=>{if(paused){paused=false;last=performance.now();acc=0;$('#pause').textContent='Pause';status(isCpu(g.team)?'CPU is planning its move…':g.retreat>0?'RETREAT · Find cover!':'Your turn · Aim, move or select a weapon.');cv.focus();}else pauseGame();};
$('#sound').onclick=()=>{soundOn=!soundOn;$('#sound').textContent='Sound: '+(soundOn?'on':'off');if(soundOn)beep(440);};
$('#restart').onclick=()=>{pauseGame();$('#menu').hidden=false;};


// the menu
function pick(sel, key, parse) {
  document.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll(sel).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    opts[key] = parse(b.dataset[key]); $('#levels').hidden = opts.mode !== 'cpu';paintPlayers();
  }));
}
const COLORS=[{name:'Blue',hex:'#4f9ef0'},{name:'Red',hex:'#ef6c63'},{name:'Green',hex:'#70c963'},{name:'Yellow',hex:'#edcf54'},{name:'Purple',hex:'#bc92e9'},{name:'Orange',hex:'#ef9a4f'}],teamColors=[0,1];
function portrait(canvas,index){
  if (pixelPreview && pixelAssets && index === PIXEL_PLAYER) {
    const c=canvas.getContext('2d'), frame=spriteFrame(pixelAssets.manifest,'idle',0), q=frameGeometry(frame), h=pixelHelmet(frame, pixelAssets.imageKey);
    c.clearRect(0,0,48,52);c.save();c.translate(24,52);c.scale(.75,.75);c.imageSmoothingEnabled=false;
    c.drawImage(pixelAssets.image,q.sx,q.sy,q.sw,q.sh,q.x,q.y,q.width,q.height);
    c.drawImage(pixelAssets.helmet,...h.rect,h.x,h.y,h.width,h.height);c.restore();return;
  }
  const img=playerArt[index],p=PLAYERS[index],c=canvas.getContext('2d');c.clearRect(0,0,48,52);
  if(!img.naturalWidth)return;
  const [sx,sy,sw,sh]=p.rect||[0,0,img.naturalWidth,img.naturalHeight],h=48,w=Math.min(46,h*sw/sh);
  c.imageSmoothingEnabled=sw>50;c.drawImage(img,sx,sy,sw,sh,(48-w)/2,52-h,w,h);
}
function paintPlayers(){
  for(const team of [0,1]){
    const box=$('#players'+team);box.replaceChildren();
    if (standardPreview) { box.textContent = 'Standard Pepe · detachable helmet · art prototype v02'; continue; }
    for(let slot=0;slot<opts.n;slot++){
      const row=document.createElement('label');row.className='player-row';
      const thumb=document.createElement('canvas');thumb.width=48;thumb.height=52;thumb.setAttribute('aria-hidden','true');portrait(thumb,teamPlayers[team][slot]);
      const caption=document.createElement('span');caption.textContent='Frog '+(slot+1);
      const select=document.createElement('select');select.setAttribute('aria-label','Team '+(team+1)+' frog '+(slot+1)+' character');
      PLAYERS.forEach((p,i)=>{const option=document.createElement('option');option.value=i;option.textContent=artQA && pixelPreview && p.id === 'classic' ? p.name + ' · pixel ' + pixelLabel + ' QA' : p.name;select.append(option);});select.value=teamPlayers[team][slot];
      select.onchange=()=>{teamPlayers[team][slot]=Number(select.value);portrait(thumb,Number(select.value));};
      row.append(thumb,caption,select);box.append(row);
    }
  }
}
function paintColors(){
  document.querySelectorAll('.color-pick').forEach(box=>{
    const team=Number(box.dataset.team);box.replaceChildren();
    COLORS.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.className='color-swatch';b.style.background=c.hex;b.title=c.name;b.setAttribute('aria-label',c.name);b.setAttribute('aria-pressed',String(teamColors[team]===i));b.disabled=teamColors[1-team]===i;b.onclick=()=>{teamColors[team]=i;paintColors();};box.append(b);});
  });
}
function mapPreview(recommend=false){
  const info=MAPS[opts.map];if(recommend)opts.n=info.recommended;opts.n=Math.min(opts.n,info.max);
  syncQuick(info);
  $('#map-info').textContent=info.name+' · up to '+info.max+' frogs / team';
  const c=$('#map-preview').getContext('2d'),mask=makeTerrain(opts.mapSeed,opts.map);c.fillStyle='#264c68';c.fillRect(0,0,300,150);
  c.fillStyle='#9fc15d';for(let y=0;y<H;y+=4)for(let x=0;x<W;x+=4)if(mask[y*W+x])c.fillRect(x/4,y/4,1,1);
  c.fillStyle='#4b9ab1';c.fillRect(0,WATER/4,300,(H-WATER)/4);
  paintPlayers(); updatePixelCompare();
}
$('#map-choice').onchange=e=>{opts.map=e.target.value;opts.mapSeed=crypto.getRandomValues(new Uint32Array(1))[0];mapPreview(true);};
$('#reroll-map').onclick=()=>{opts.mapSeed=crypto.getRandomValues(new Uint32Array(1))[0];mapPreview();};
$('#roll-map').onclick=()=>{const maps=[...$('#map-choice').options].filter(o=>!o.disabled).map(o=>o.value);opts.map=maps[Math.floor(Math.random()*maps.length)];$('#map-choice').value=opts.map;opts.mapSeed=crypto.getRandomValues(new Uint32Array(1))[0];mapPreview(true);};
// The Match tab's three dropdowns (CPU, frogs per team, battlefield) mirror the full setup in the other tabs.
function syncQuick(info=MAPS[opts.map]){
  for(const o of $('#frogs').options)o.disabled=Number(o.value)>info.max;
  $('#frogs').value=String(opts.n); $('#cpu-level').value=String(opts.level);
  const q=$('#map-quick-choice'),list=[...$('#map-choice').options].filter(o=>!o.disabled);
  if(q.options.length!==list.length+1||[...q.options].some((o,i)=>i<list.length&&o.value!==list[i].value)){
    q.replaceChildren(...list.map(o=>new Option(o.textContent,o.value)),new Option('🎲 Surprise me','*random'));
  }
  q.value=opts.map;
}
$('#frogs').addEventListener('change',e=>{opts.n=Number(e.target.value);mapPreview();menuSummary();});
$('#cpu-level').addEventListener('change',e=>{opts.level=Number(e.target.value);menuSummary();});
$('#map-quick-choice').addEventListener('change',e=>{if(e.target.value==='*random'){$('#roll-map').click();}else{$('#map-choice').value=e.target.value;$('#map-choice').onchange({target:$('#map-choice')});}menuSummary();});
function syncMapPacks(){
  const on=new Set([...document.querySelectorAll('#map-packs [data-mappack]:checked')].map(b=>b.dataset.mappack));
  document.querySelectorAll('#map-choice [data-mappack]').forEach(o=>{o.hidden=o.disabled=!on.has(o.dataset.mappack);});
  if($('#map-choice').selectedOptions[0]?.disabled){opts.map='island';$('#map-choice').value='island';}
  mapPreview(true);
}
// Everything is on by default; ?maps= / ?packs= still pick a subset (or 'none' for the classic game).
const mapPreset=new URLSearchParams(location.search).get('maps')??'all';
document.querySelectorAll('#map-packs [data-mappack]').forEach(box=>{
  if(mapPreset==='all'||mapPreset===box.dataset.mappack||(mapPreset==='1'&&box.dataset.mappack==='maps1')||(mapPreset==='2'&&box.dataset.mappack==='maps2'))box.checked=true;
  box.addEventListener('change',()=>{syncMapPacks();menuSummary();});
});
const presetPacks = normalizePacks(new URLSearchParams(location.search).get('packs')??'all');
document.querySelectorAll('#arsenal-packs [data-pack]').forEach(box => { if (presetPacks[box.dataset.pack]) box.checked = true; box.addEventListener('change', menuSummary); });
$('#map-choice').value=opts.map;paintColors();mapPreview();syncMapPacks();
// ---- menu tabs: Match · Teams · Map · Arsenal · How to play, and a one-line summary above START ----
function menuTab(name){document.querySelectorAll('.menu-tabs [data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===name)));document.querySelectorAll('.menu-panel').forEach(p=>{p.hidden=p.dataset.panel!==name;});}
document.querySelectorAll('.menu-tabs [data-tab]').forEach(b=>b.addEventListener('click',()=>menuTab(b.dataset.tab)));
function menuSummary(){
  const packs=Object.keys(readPacks()).length,maps=document.querySelectorAll('#map-packs [data-mappack]:checked').length;
  const vs=opts.mode==='cpu'?'vs CPU · '+['Easy','Normal','Hard'][opts.level]:'2 players';
  $('#menu-summary').textContent=vs+' · '+opts.n+' frogs each · '+($('#map-choice').selectedOptions[0]?.textContent.split(' · ')[0]||'')+' · '+(packs?packs+' weapon pack'+(packs>1?'s':''):'classic weapons')+(maps?' · '+(maps*1===2?'all maps':'extra maps'):'');
}
for(const el of document.querySelectorAll('#menu button,#menu select'))el.addEventListener('click',()=>setTimeout(menuSummary));
$('#map-choice').addEventListener('change',menuSummary);menuSummary();

pick('[data-mode]', 'mode', String);
$('#go').addEventListener('click', start); $('#again').addEventListener('click', start);
$('#tomenu').addEventListener('click', () => { if (room) { $('#over').hidden = true; $('#menu').hidden = false; } else showHome(); });
$('#end-report-open').addEventListener('click', () => endReport(true));
$('#end-report-close').addEventListener('click', () => endReport(false));

// ---------- online ----------
// Two devices, one match. The rooms are on the PondOS server (pondwars-online.mjs), the match is NetMatch.
// ?net=host / ?net=join in two tabs of one browser still runs the old local test (nothing leaves the device).
let room = null, onlineTimers = [], onlineNote = '', onlineBusy = false, claimable = false, skipHome = false;
const home = $('#home');
const MODE_TEXT = { cpu: ['SINGLE PLAYER', 'You against the CPU'], duo: ['ONE DEVICE', 'Two players take turns on this screen'], online: ['ONLINE', 'Two devices · invite a fren'] };
const online$ = () => $('#online-panel');
const escH = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GUEST_HIDE = ['.team-setup', '.player-setup', '.map-setup', '.match-rules', '#arsenal-packs', '.quick-setup'];
function menuForRoom(on, guest) {
  $('#levels').hidden = on || opts.mode !== 'cpu';
  for (const s of GUEST_HIDE) document.querySelectorAll('#menu ' + s).forEach(el => { el.hidden = on && guest; });
  $('#menu-back').hidden = on;   // inside a room: Leave room is the way out
  document.querySelectorAll('.menu-tabs [data-tab]').forEach(t => { if (t.dataset.tab !== 'match' && t.dataset.tab !== 'help') t.hidden = on && guest; });
  for (const id of ['#pause', '#restart']) $(id).disabled = on && !!net;
}
function wireNet(n) {
  net = n; opts.mode = 'net';
  net.onstart = (game, setup) => { g = game; applyLooks(setup); launch(); bar(''); };
  net.onrestore = () => { helmets.restore(g); weaponFX = []; resetSteering(); status('Back in sync with your fren.'); if (g.phase === 'over') over(); };
  net.onview = v => {
    if (net.drives() || !v.every(Number.isFinite)) return;
    aim = v[0]; aimX = Math.max(30, Math.min(W - 30, v[1])); aimY = v[2]; remoteP = Math.max(0, Math.min(1, v[3]));
  };
  net.onpeer = () => { menuButton(); paintOnline(); };
  net.onproblem = m => { status(m); console.warn('FROGAGEDDON online:', m); };
}
function setupNet(host) {
  const room = (new URLSearchParams(location.search).get('room') || 'test').replace(/[^\w-]/g, '').slice(0, 32) || 'test';
  wireNet(new NetMatch(tabTransport(room), { host }));
  skipHome = true; $('#menu').hidden = false;
  menuForRoom(true, !host);
  if (!host) { net.join(); const ping = setInterval(() => { if (net.g) clearInterval(ping); else net.join(); }, 1000); }
}
function setUrlRoom(code) {
  try { const u = new URL(location.href); if (code) u.searchParams.set('online', code); else u.searchParams.delete('online'); history.replaceState(null, '', u); } catch { /* sandboxed */ }
}
// Join or create gave us a room: connect to its channel and wait for the fren (or for the match we left).
function enterRoom(r) {
  const host = r.team === 0, resume = host && r.status === 'playing';
  room = r; setUrlRoom(r.code);
  let t;
  try { t = online.transport(r.code, () => net?.join(), s => { if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') onlineNote = 'The connection hiccuped. Reconnecting…'; paintOnline(); }); }
  catch (e) { onlineNote = 'Could not connect: ' + (e.message || e); room = null; paintOnline(); return; }
  const n = new NetMatch(t, { host, resume, flushEvery: 12, flushOnAct: false, nick: host ? r.host : r.guest });
  // the other player pressed Leave: this side wins
  const inner = t.onmessage; t.onmessage = m => { if (m && m.type === 'bye') return peerLeft(); inner?.(m); };
  wireNet(n);
  n.prep = setup => { const nm = cleanName(n.peerNick || room?.guest); if (nm && (!setup.names[1] || setup.names[1] === 'FUD')) { setup.names[1] = nm; $('#team1').value = nm; } };
  n.onfresh = () => { onlineNote = 'Nobody kept the last match. Set it up and press START.'; room.status = 'waiting'; paintOnline(); menuButton(); };
  if (host && $('#team0').value.trim() === 'PEP') $('#team0').value = cleanName(r.host) || 'PEP';
  menuForRoom(true, !host);
  if (!host) { menuTab('match'); }
  clearOnlineTimers();
  onlineTimers.push(setInterval(() => { if (net && !net.g) net.join(); }, 1500));
  onlineTimers.push(setInterval(() => net?.ping(document.hidden), 3000));
  onlineTimers.push(setInterval(onlineTick, 1000));
  onlineTimers.push(setInterval(() => { if (room) online.beat(room.code); }, 60000));
  onlineTimers.push(setInterval(() => { if (room && !net?.peer) online.state(room.code).then(s => { if (s && room) { Object.assign(room, s); paintOnline(); } }, () => {}); }, 5000));
  onlineNote = ''; paintOnline(); menuButton();
}
const cleanName = v => online.cleanNick(v).slice(0, 18);
function clearOnlineTimers() { onlineTimers.forEach(clearInterval); onlineTimers = []; }
function bar(text, claim) {
  const el = $('#online-bar'); claimable = !!claim;
  el.hidden = !text; $('#online-bar-text').textContent = text || ''; $('#online-claim').hidden = !claim;
}
function otherName() { return (room && (room.team === 0 ? room.guest : room.host)) || net?.peerNick || 'Your fren'; }
// once a second: is the fren still there?
function onlineTick() {
  if (!net || !room) return;
  const w = net.watch();
  if (!net.g || g.phase === 'over' || $('#menu').hidden === false) { bar(''); return; }
  const who = otherName(), theirs = g.team !== net.team;
  if (net.heardAt && w.gone > 12000) {
    const s = Math.round(w.gone / 1000);
    bar(`${who} lost the connection ${s}s ago. Waiting for them to come back…`, s >= 60);
  } else if (theirs && net.peerHidden && w.stalled > 15000) {
    const s = Math.round(w.stalled / 1000);
    bar(`${who} switched away from the game (${s}s). Their turn waits for them.`, s >= 90);
  } else bar('');
}
async function claimWin() {
  if (!room || !net?.g || !claimable) return;
  g.phase = 'over'; g.winner = net.team; bar(''); endReason = 'forfeit'; over();
  try { await online.finish(room.code, null, 'forfeit'); } catch (e) { console.warn(e); }
  status(`${otherName()} did not come back. The pond is yours.`);
}
function peerLeft() {
  if (!net?.g || g.phase === 'over') { onlineNote = `${otherName()} left the room.`; leaveRoom(true); return; }
  g.phase = 'over'; g.winner = net.team; bar(''); endReason = 'forfeit'; over();
  status(`${otherName()} left the match. You win!`);
}
async function leaveRoom(quiet) {
  if (!room) return;
  const code = room.code;
  if (!quiet) {
    // giving up in the middle of a game is a loss on the record (the fren gets the win)
    if (net?.g && g.phase !== 'over') await reportResult(1 - net.team, 'left', true);
    try { net?.t?.send({ type: 'bye' }); } catch { /* offline */ } try { await online.finish(code, null, 'left'); } catch (e) { console.warn(e); }
  }
  try { net?.t?.close(); } catch { /* gone */ }
  clearOnlineTimers(); net = null; room = null; bar(''); setUrlRoom(null);
  menuForRoom(false, false); opts.mode = 'online';
  g = newGame({ seed: 20261103, perTeam: 3 }); paintGround(); g.phase = 'menu';
  $('#over').hidden = true; $('#menu').hidden = false; paintOnline(); menuButton(); menuSummary();
}
// The online part of the Match tab
async function paintOnline() {
  const box = online$(); if (!box) return;
  const show = opts.mode === 'online' || !!room;
  box.hidden = !show; if (!show) return;
  const note = onlineNote ? `<p class="online-note">${escH(onlineNote)}</p>` : '';
  if (room) {
    const host = room.team === 0, peer = !!net?.peer, other = otherName();
    box.innerHTML = `<p class="online-room">ROOM <b>${escH(room.code)}</b>${room.private ? ' · private' : ''}</p>` +
      (host ? (peer || room.guest ? `<p>${escH(other)} is here. Set up the match and press START.</p>` : `<p>Waiting for a fren… Send them the invite link${room.private ? '' : ' or wait for someone from the open rooms list'}.</p>`)
            : (net?.g ? '<p>Match on.</p>' : peer ? `<p>${escH(room.host)} is setting up the match. It starts when they press START.</p>` : `<p>Waiting for ${escH(room.host)} to open the room…</p>`)) +
      note + `<div class="online-row">${host ? '<button type="button" id="online-copy">Copy invite link</button>' : ''}<button type="button" id="online-leave">Leave room</button></div>`;
    box.querySelector('#online-copy')?.addEventListener('click', e => copyInvite(e.target));
    box.querySelector('#online-leave').addEventListener('click', () => leaveRoom(false));
    return;
  }
  if (onlineBusy) { box.innerHTML = '<p>Talking to the pond server…</p>'; return; }
  const be = await online.backend();
  if (room || opts.mode !== 'online') return paintOnline();
  if (!be) { box.innerHTML = '<p>The pond server can\'t be reached right now, so online play is off. CPU and one-device matches still work.</p>'; return; }
  if (!online.signedIn()) {
    box.innerHTML = '<p>Online play uses your PondOS log-on: Discord or guest. It takes a few seconds.</p>' + note +
      '<div class="online-row"><button type="button" class="pw-go" id="online-logon">Log On</button><button type="button" id="online-retry">I\'m logged on</button></div>';
    box.querySelector('#online-logon').addEventListener('click', online.logOn);
    box.querySelector('#online-retry').addEventListener('click', () => location.reload());
    return;
  }
  const nick = $('#online-nick')?.value || await online.myNick();
  box.innerHTML = `<div class="online-row"><label>Your name <input id="online-nick" maxlength="20" value="${escH(nick)}" autocomplete="nickname"></label></div>` +
    '<div class="online-row"><button type="button" class="pw-go" id="online-create">Create a room</button><label class="online-check"><input type="checkbox" id="online-private"> private (link only)</label></div>' +
    '<div class="online-row"><label>Room code <input id="online-code" maxlength="8" autocapitalize="characters" spellcheck="false"></label><button type="button" id="online-join">Join</button></div>' +
    note + '<p class="online-sub">OPEN ROOMS</p><ul class="online-list" id="online-list"><li>Looking…</li></ul>';
  box.querySelector('#online-create').addEventListener('click', () => { const priv = $('#online-private').checked; roomAction(n => online.create(n, priv)); });
  box.querySelector('#online-join').addEventListener('click', () => { const c = online.cleanCode($('#online-code').value); if (!online.CODE_RE.test(c)) { onlineNote = 'A room code has 6 or 8 letters and digits.'; paintOnline(); return; } roomAction(n => online.join(c, n)); });
  box.querySelector('#online-code').addEventListener('keydown', e => { if (e.key === 'Enter') box.querySelector('#online-join').click(); e.stopPropagation(); });
  box.querySelector('#online-nick').addEventListener('keydown', e => e.stopPropagation());
  listRooms();
}
async function listRooms() {
  const ul = $('#online-list'); if (!ul) return;
  let list = [];
  try { list = await online.openRooms() || []; } catch { ul.innerHTML = '<li>Could not load the list.</li>'; return; }
  if (!$('#online-list')) return;
  ul.innerHTML = list.length ? list.map(r => `<li><span>${escH(r.host)}</span><small>${escH(r.code)} · ${ago(r.created_at)}</small><button type="button" data-room="${escH(r.code)}">Join</button></li>`).join('')
    : '<li>No open rooms. Create one and invite a fren!</li>';
  ul.querySelectorAll('[data-room]').forEach(b => b.addEventListener('click', () => roomAction(n => online.join(b.dataset.room, n))));
}
const ago = t => { const m = Math.max(0, Math.round((Date.now() - Date.parse(t)) / 60000)); return m < 1 ? 'just now' : m + ' min ago'; };
async function roomAction(fn, given) {
  const nick = online.cleanNick(given ?? $('#online-nick')?.value);
  if (!nick) { onlineNote = 'Name: 2 to 20 letters, digits, spaces or _ . - (no emoji).'; paintOnline(); return; }
  online.saveNick(nick); onlineBusy = true; onlineNote = ''; paintOnline();
  try { const r = await fn(nick); onlineBusy = false; enterRoom(r); }
  catch (e) { onlineBusy = false; onlineNote = e.message || 'The pond server said no.'; paintOnline(); }
}
async function copyInvite(btn) {
  const url = online.inviteUrl(room.code), old = btn.textContent;
  try { await navigator.clipboard.writeText(url); btn.textContent = 'Copied ✓'; }
  catch { prompt('Copy the invite link:', url); }
  setTimeout(() => { btn.textContent = old; }, 2000);
}
// An invite link (?online=CODE): straight into that room once the log-on is there.
async function openInvite(code) {
  skipHome = true; home.hidden = true; $('#menu').hidden = false; setMode('online');
  const be = await online.backend();
  if (!be || !online.signedIn()) { onlineNote = `Log on to join room ${code}.`; paintOnline(); return; }
  const nick = await online.myNick();
  if (!online.cleanNick(nick)) { onlineNote = `Pick a name, then join room ${code}.`; await paintOnline(); if ($('#online-code')) $('#online-code').value = code; return; }
  roomAction(n => online.join(code, n), nick);
}
$('#online-claim').addEventListener('click', claimWin);
$('#online-bar-leave').addEventListener('click', () => leaveRoom(false));
let crewReady = false, endReason = '';
const reported = new Set();
const newMid = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
// What the server keeps of a game: team totals, the best shot and every frog's line (games.fg_clean_stats checks it).
function resultStats() {
  const rows = frogRows(), secs = Math.round((performance.now() - (stats?.started || performance.now())) / 1000);
  const team = t => rows.filter(r => r.t === t);
  return { teams: [0, 1].map(t => ({ dmg: team(t).reduce((n, r) => n + r.d, 0), kos: team(t).reduce((n, r) => n + r.k, 0), shots: 0 })),
    turns: stats?.turns || 0, secs, map: String(net?.setup?.map || ''), per: net?.setup?.perTeam || 0,
    best: stats?.best ? { dmg: stats.best.dmg, name: String(stats.best.name).slice(0, 18), team: stats.best.team, weapon: WEAPONS[stats.best.weapon]?.short || WEAPONS[stats.best.weapon]?.name || '' } : undefined,
    frogs: rows };
}
// Both devices report; the first report counts, the second reads it back. The answer is both records.
async function reportResult(w, reason, quiet = false) {
  const mid = String(net?.setup?.mid || '');
  if (!room || !/^[a-z0-9]{6,16}$/.test(mid) || reported.has(mid)) return;
  reported.add(mid);
  const why = reason || (w >= 0 ? 'win' : 'draw');
  let r = null;
  try { r = await online.result(room.code, mid, w >= 0 ? w : null, why, resultStats()); }
  catch (e) {
    console.warn('FROGAGEDDON online result', e);
    if (!quiet) { const box = $('#end-online'); box.hidden = false; box.textContent = 'The pond server did not save this result (' + (e.message || 'offline') + ').'; }
    return;
  }
  if (!quiet) paintEndOnline(r);
}
// The online strip on the end screen: both players' records and the score in this room.
function paintEndOnline(r) {
  const box = $('#end-online'); if (!r || !Array.isArray(r.players)) return;
  const line = p => `<div class="eo-p${p.team === net?.team ? ' eo-me' : ''}"><span>${escH(p.nick)}${p.team === net?.team ? ' (you)' : ''}</span><b>${p.wins}W · ${p.losses}L${p.draws ? ' · ' + p.draws + 'D' : ''}</b><small>${p.streak > 1 ? '🔥 ' + p.streak + ' wins in a row' : p.played + ' online game' + (p.played === 1 ? '' : 's')}</small></div>`;
  const rm = r.room || {};
  box.innerHTML = `<p class="eo-k">ONLINE RECORD${r.reason === 'forfeit' || r.reason === 'left' ? ' · won by walkover' : ''}</p><div class="eo-row">${line(r.players[0])}<div class="eo-room"><span>THIS ROOM</span><b>${rm.host ?? 0} : ${rm.guest ?? 0}</b><small>${rm.games ?? 1} game${rm.games === 1 ? '' : 's'}${rm.draws ? ' · ' + rm.draws + ' draw' + (rm.draws === 1 ? '' : 's') : ''}</small></div>${line(r.players[1])}</div>`;
  box.hidden = false;
  $('#report-online').innerHTML = box.innerHTML;
}
function menuButton() {
  const go = $('#go');
  if (!crewReady) { go.disabled = true; go.textContent = 'LOADING THE CREW…'; return; }
  if (opts.mode === 'online' && !room) { go.disabled = true; go.textContent = 'CREATE OR JOIN A ROOM ↑'; return; }
  if (net && room && net.resume) { go.disabled = true; go.textContent = 'GETTING THE MATCH BACK…'; return; }
  if (net && !net.host) { go.disabled = true; go.textContent = room ? 'WAITING FOR THE HOST TO START…' : 'WAITING FOR THE HOST TAB…'; return; }
  if (net && !net.peer) { go.disabled = !!net.waiting; go.textContent = net.waiting ? (room ? 'WAITING FOR A FREN TO JOIN…' : 'WAITING FOR THE ?net=join TAB…') : room ? 'START ONLINE MATCH →' : 'START ONLINE TEST →'; return; }
  go.disabled = false; go.textContent = net ? (room ? 'START ONLINE MATCH →' : 'START ONLINE TEST →') : 'START THE WAR →';
}
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { onlineNote = ''; paintOnline(); menuButton(); }));
const netParam = new URLSearchParams(location.search).get('net');
const inviteCode = online.cleanCode(new URLSearchParams(location.search).get('online'));
if ((netParam === 'host' || netParam === 'join') && 'BroadcastChannel' in window) setupNet(netParam === 'host');
else if (online.CODE_RE.test(inviteCode)) openInvite(inviteCode);

// ---------- title screen: any key, click or tap continues to the menu ----------
const title = $('#title'), titleArt = $('#title-art');
const noArt = () => title.classList.add('no-art');   // without the picture a painted fireball stays behind the logo
titleArt.addEventListener('error', noArt);
if (titleArt.complete && !titleArt.naturalWidth) noArt();
if (!reduce) for (let i = 0; i < 18; i++) {
  const e = document.createElement('i');
  e.style.left = (3 + Math.random() * 94) + '%';
  e.style.setProperty('--d', (4 + Math.random() * 5).toFixed(2) + 's');
  e.style.setProperty('--w', (Math.random() * 6).toFixed(2) + 's');
  e.style.setProperty('--x', Math.round((Math.random() - .5) * 160) + 'px');
  $('#title-embers').append(e);
}
function leaveTitle(e) {
  if (title.hidden || title.classList.contains('leaving')) return;
  e?.preventDefault(); e?.stopImmediatePropagation();
  title.classList.add('leaving'); beep(70, .5);
  setTimeout(() => { title.hidden = true; if (skipHome) ($('#go').disabled ? $('#menu') : $('#go')).focus?.({ preventScroll: true }); else showHome(); }, reduce ? 0 : 450);
}
title.addEventListener('click', leaveTitle);   // click, not pointerdown: the tap must not land on the menu below
window.addEventListener('keydown', e => { if (!title.hidden && !['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) leaveTitle(e); }, true);
title.focus({ preventScroll: true });

// ---------- main menu: SINGLE PLAYER · MULTIPLAYER (online / one device) · EXIT ----------
// Three big choices, then the setup screen of that mode: the Match tab has only dropdowns, the rest is optional.
function setMode(mode) {
  opts.mode = mode;
  document.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.mode === mode)));
  $('#levels').hidden = mode !== 'cpu';
  const [t, sub] = MODE_TEXT[mode] || MODE_TEXT.cpu; $('#menu-mode').textContent = t; $('#menu-mode-sub').textContent = sub;
  $('#menu').classList.toggle('menu-online', mode === 'online');
  $('#menu').classList.toggle('menu-duo', mode === 'duo');
  onlineNote = ''; paintPlayers(); paintOnline(); menuButton(); menuSummary();
}
function showHome(sub = false) {
  if (room) return;   // inside an online room the way out is Leave room
  $('#menu').hidden = true; $('#over').hidden = true;
  $('#home-main').hidden = sub; $('#home-multi').hidden = !sub;
  home.hidden = false; homeRecord();
  (sub ? $('#home-multi') : $('#home-main')).querySelector('button').focus({ preventScroll: true });
}
function openSetup(mode) {
  home.hidden = true; setMode(mode); menuTab('match'); $('#menu').hidden = false;
  ($('#go').disabled ? $('#menu') : $('#go')).focus?.({ preventScroll: true });
}
function exitGame() {
  let framed = false; try { framed = window.self !== window.top; } catch { framed = true; }
  if (framed) { try { parent.postMessage({ type: 'pondwars-close' }, location.origin); return; } catch { /* below */ } }
  location.href = '../meme/';
}
// "ONLINE RECORD · 5 W · 2 L" under the buttons, only for someone already logged on (no server call otherwise)
async function homeRecord() {
  const el = $('#home-record');
  let has = false; try { has = Object.keys(localStorage).some(k => /^sb-[a-z0-9]+-auth-token$/.test(k)); } catch { /* private mode */ }
  if (!has) { el.hidden = true; return; }
  const be = await online.backend();
  if (!be || !online.signedIn()) { el.hidden = true; return; }
  try {
    const r = await online.me();
    if (!r) { el.hidden = true; return; }
    el.innerHTML = r.played ? `ONLINE RECORD · <b>${r.wins}</b> W · <b>${r.losses}</b> L${r.draws ? ` · <b>${r.draws}</b> D` : ''}${r.best_streak > 1 ? ` · best streak <b>${r.best_streak}</b>` : ''}`
      : 'ONLINE RECORD · no online wars yet. Grab a fren and start one!';
    el.hidden = false;
  } catch { el.hidden = true; }
}
// ONLINE opens on Sunday 13 December 2026, 19:00 Warsaw (owner). Before that only a tester browser (/meme/?beta=pondwars)
// and invite links see it.
const FG_ONLINE = (() => { try { if (localStorage.getItem('pondos-beta') === 'pondwars') return true; } catch { /* private mode */ } return Date.now() >= Date.parse('2026-12-13T19:00:00+01:00'); })();
if (!FG_ONLINE) { home.querySelector('[data-home=online]').hidden = true; home.querySelector('[data-home=multi] small').textContent = 'Two players on one device'; }
const HOME_GO = { single: () => openSetup('cpu'), multi: () => showHome(true), exit: exitGame, online: () => openSetup('online'), duo: () => openSetup('duo'), back: () => showHome(false) };
home.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', () => { beep(520, .06); HOME_GO[b.dataset.home](); }));
home.addEventListener('keydown', e => {
  const list = [...home.querySelectorAll('.home-nav:not([hidden]) button:not([hidden])')], i = list.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); list[(i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length]?.focus(); }
  else if (e.key === 'Escape' && !$('#home-multi').hidden) { e.preventDefault(); showHome(false); }
});
$('#menu-back').addEventListener('click', () => showHome(opts.mode !== 'cpu'));
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || $('#menu').hidden || room || !home.hidden || !title.hidden || e.target.closest('input,select,textarea')) return;
  if (g && g.phase !== 'menu' && $('#over').hidden) return;   // a paused match: Esc does not throw it away
  showHome(opts.mode !== 'cpu');
});
if (!skipHome) $('#menu').hidden = true;

// a quiet island behind the menu
g = newGame({ seed: 20261103, perTeam: 3 }); paintGround(); g.phase = 'menu';
requestAnimationFrame(frame);
menuButton();
Promise.all([...playerArt.map(img=>img.decode().catch(()=>null)), loadStandardPrototype(), loadPixelPrototype()]).then(()=>{paintPlayers();crewReady=true;menuButton();}).catch(error => {
  $('#go').disabled = true; $('#go').textContent = 'PROTOTYPE ART UNAVAILABLE';
  status('Prototype assets could not load. Reload or open the beta without the art query parameter.');
  console.warn('FROGAGEDDON prototype assets:', error);
});

// Asset loading is isolated from gameplay and from the legacy player registry.
async function loadStandardPrototype() {
  if (!standardPreview) return;
  $('#art-prototype').hidden = false;
  $('.pw-chrome small').textContent = ' / 2.0 ART PROTOTYPE v02';
  cv.setAttribute('aria-label', 'FROGAGEDDON 2.0 standard frog art prototype v02 battlefield');
  const base = 'img/pondwars/players/standard-v02/';
  const response = await fetch(base + 'manifest_prototype.json');
  if (!response.ok) throw new Error('Prototype manifest unavailable');
  const manifest = await response.json();
  if (!validateManifest(manifest) || manifest.frameSize[0] !== 512 || manifest.frameSize[1] !== 512) throw new Error('Invalid prototype manifest');
  const [image, helmet, cutout] = await Promise.all(['standard_frog_no_helmet.png','helmet_overlay_on_512_canvas.png','helmet_cutout.png'].map(async file => {
    const img = new Image(); img.src = base + file; await img.decode(); return img;
  }));
  if ([image, helmet].some(img => img.naturalWidth !== 512 || img.naturalHeight !== 512) || cutout.naturalWidth !== 320 || cutout.naturalHeight !== 120) throw new Error('Prototype layer dimensions differ from manifest');
  standardAssets = { manifest, image, helmet, cutout };
}
function drawHelmetFlights() {
  if (!standardAssets && !pixelAssets) return;
  for (const p of helmets.sample(animator.time, reduce)) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rotation);
    ctx.scale(p.face * p.sx, p.sy); ctx.globalAlpha = p.alpha;
    if (p.imageKey === pixelAssets?.imageKey) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(pixelAssets.helmet,...p.rect,-p.width/2,-p.height/2,p.width,p.height);
    } else ctx.drawImage(standardAssets.cutout, -p.width/2,-p.height/2,p.width,p.height);
    ctx.restore();
  }
}

async function loadPixelPrototype() {
  if (!pixelPreview) return;
  cv.style.imageRendering = 'pixelated';
  if (artQA) {
  $('#art-prototype').hidden = false;
  $('#art-prototype').textContent = 'PIXEL ART ' + pixelLabel + ' · QA alternative for Classic Pepe · not production-approved art. Other skins remain available.';
  $('.pw-chrome small').textContent = ' / PIXEL ' + pixelLabel + ' QA';
  cv.setAttribute('aria-label', 'FROGAGEDDON pixel ' + pixelLabel + ' QA battlefield');
  pixelCompareLinks = ['pixel-v04','pixel-v06'].map(key => {
    const a=document.createElement('a');a.dataset.art=key;a.textContent=key+' · same map';
    a.target='_blank';a.rel='noopener';$('#art-prototype').append(' · ',a);return a;
  });
  }
  updatePixelCompare();
  const base = 'img/pondwars/players/'+artMode+'/';
  const data = await Promise.all(['manifest.json','qa-anchors.json'].map(async file => {
    const r = await fetch(base+file); if (!r.ok) throw new Error('Pixel QA metadata unavailable'); return r.json();
  }));
  const manifest = compilePixelManifest(...data, { frameCount: artMode === 'pixel-v06' ? 53 : 49 });
  const [image, helmet] = await Promise.all(['atlas.png','helmet_pose_atlas.png'].map(async file => {
    const img = new Image(); img.src = base+file; await img.decode();
    if (img.naturalWidth !== 1024 || img.naturalHeight !== (artMode === 'pixel-v06' ? 1024 : 896)) throw new Error('Pixel atlas dimensions mismatch'); return img;
  }));
  for (const clip of Object.values(manifest.clips)) for (const f of clip.frames) {
    if (f.rect[0]+128 > image.naturalWidth || f.rect[1]+128 > image.naturalHeight) throw new Error('Pixel frame outside atlas');
  }
  registerCharacterAnimation('classic', manifest, image);
  pixelAssets = animationAssets.get('classic'); Object.assign(pixelAssets, { helmet, authored: true, imageKey:artMode });
}

function updatePixelCompare() {
  for (const link of pixelCompareLinks) {
    const url=new URL(location.href);url.searchParams.set('art',link.dataset.art);
    url.searchParams.set('qaSeed',String(opts.mapSeed));url.searchParams.set('qaMap',opts.map);
    url.searchParams.delete('net');url.searchParams.delete('room');link.href=url.href;
  }
}
