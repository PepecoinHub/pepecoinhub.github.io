// A second, transparent 256px cel follows the HD sprite's foot anchor.
// Never replace the actual pet image: care, hatching and trips own its src.
export const TRICK_LINES = [
  ['wink', 'One eye on you, one on the snacks.'],
  ['jig', 'The floor creaks in exactly the right key.'],
  ['stars', 'Five stars for my favourite human.'],
  ['bounce', 'Personal best! Nearly touched the shelf.'],
];
const beat = (face, ms, x = 0, y = 0, mark = '') => ({ face, ms, x, y, mark });
const hop = d => [beat('closed',100), beat('wide',90,d*3,-7), beat('wide',130,d*5,-12,'shine'),
  beat('',90,d*3,-7), beat('closed',100)];
const step = d => [beat('closed',140,d*4), beat('wink',160,d*6,-3,'note'), beat('',130,d*3)];
const blink = beat('closed',110);
export const MOVES = {
  blush: [blink, beat('blush',570,0,-2), beat('blush',330)],
  wink: [beat('left',200), beat('wink',460,0,-2,'shine'), beat('',210), blink],
  jig: [...step(-1), ...step(1), ...step(-1), ...step(1), beat('wink',330,0,0,'note')],
  bounce: [...hop(-1), ...hop(1), beat('blush',330)],
  stars: [blink, beat('stars',410,0,-3,'shine'), beat('stars',470,0,0,'shine'), blink],
  startled: [beat('wide',110,0,-5), beat('wide',260,0,-2,'bang'), beat('wide',280,0,0,'bang'), blink],
  drowsy: [blink, beat('',170), beat('closed',490,0,0,'sleep'), beat('closed',510,0,0,'sleepHigh')],
  curious: [beat('left',370,-2), blink, beat('up',480,1), blink],
  shy: [beat('left',290), beat('blush',420,-2), beat('left',300)],
  no: [beat('closed',130,-3), beat('closed',130,3), beat('closed',130,-3), beat('left',400)],
};
export function reactionFor(id, count, lampOn, side) {
  switch (id) {
    case 'frog': return ['blush','wink','shy'][count % 3];
    case 'lava_lamp': return lampOn ? 'startled' : 'drowsy';
    case 'pepe_table_lamp': return 'startled';
    case 'chrome_rocking_horse': return 'jig';
    case 'paper_crown': case 'moon_rock': case 'golden_fly': return 'stars';
    case 'mug': return 'blush';
    default: return side;
  }
}
function draw(ctx, face, mark, adult) {
  ctx.clearRect(0,0,256,256);
  const ink = '#11160a', gold = '#ffdb56';
  function poly(color, points) {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i=0; i<points.length; i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.closePath(); ctx.fill();
  }
  function dot(color,x,y,w,h=w) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x,y,w,h,0,0,Math.PI*2); ctx.fill();
  }
  function star(x,y,r) {
    for (const [s,c] of [[r+4,ink],[r,gold]]) {
      const t=s*.32;
      poly(c,[x,y-s,x+t,y-t,x+s,y,x+t,y+t,x,y+s,x-t,y+t,x-s,y,x-t,y-t]);
    }
  }
  if (adult && face) {
    const closed = face === 'closed' || face === 'blush';
    for (const [x,w] of [[123,31],[179,24]]) {
      if (face === 'wink' && x === 179) continue;
      if (closed || face === 'wink') {
        dot('#80b637',x,70,w+1,12);
        poly(ink,[x-w,72, x-w/2,65, x+w/2,65, x+w,72, x+w,77, x+w/2,70, x-w/2,70, x-w,77]);
        continue;
      }
      const h = face === 'wide' || face === 'stars' ? 18 : 10;
      dot(ink,x,70,w+2,h+2); dot('#fff',x,70,w-1,h-1);
      const px=x+(face==='left'?-10:face==='right'?10:0), py=face==='up'?68:70;
      if (face === 'stars') star(x,70,13);
      else {
        dot(ink,px,py,face==='wide'?7:10,face==='wide'?8:9);
        dot('white',px-3,py-3,2.5);
      }
    }
    if (face === 'blush') {
      dot('#ef9167',83,90,13,6); dot('#ef9167',186,89,10,5);
    }
  }
  if (mark === 'shine') { star(35,62,18); star(224,26,12); }
  if (mark === 'note') {
    poly(ink,[211,32,242,22,242,39,220,45,220,77,211,77]);
    dot(ink,205,76,15,12); dot(gold,205,76,11,8);
    poly(gold,[214,34,239,26,239,36,217,42,217,75,214,75]);
  }
  if (mark === 'bang' || mark.startsWith('sleep')) {
    ctx.font='bold 40px monospace'; ctx.strokeStyle=ink; ctx.lineWidth=6;
    const s=mark==='bang'?'!':'Z', x=mark==='sleepHigh'?228:211, y=mark==='sleepHigh'?40:65;
    ctx.strokeText(s,x,y); ctx.fillStyle=gold; ctx.fillText(s,x,y);
  }
}

export function mountGestures(pet, allowed) {
  const doc = pet?.ownerDocument;
  const motion = doc?.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');
  let layer, timer, observer;
  const ready = () => pet?.isConnected && !doc.hidden && !motion?.matches && allowed() &&
    /pepegochi_(adult|froglet|tadpole)_idle\.png(?:\?|$)/.test(pet.src);
  function stop() {
    clearTimeout(timer);
    if (!layer) return;
    observer.disconnect(); layer.remove(); layer = null;
    pet.style.removeProperty('animation');
    pet.style.removeProperty('translate');
  }
  function play(name) {
    stop();
    if (!ready()) return false;
    const seq = MOVES[name] || [beat(name,570,name==='left'?-2:2),blink];
    layer = doc.createElement('canvas');
    layer.className = 'pgr-expression'; layer.setAttribute('aria-hidden','true');
    layer.width = layer.height = 256;
    const { left, top, width } = pet.style;
    Object.assign(layer.style, { position:'absolute', left, top, width, pointerEvents:'none',
      imageRendering:'pixelated', zIndex:81, transform:'translate(-50%, -' + pet.style.getPropertyValue('--foot') + ')' });
    pet.after(layer);
    const ctx = layer.getContext('2d');
    pet.style.animation = 'none';
    observer = new MutationObserver(stop);
    observer.observe(pet, { attributes:true, attributeFilter:['src'] });
    const adult = pet.dataset.sprite === 'adult_idle';
    let index = 0;
    function next() {
      if (!ready() || index === seq.length) { stop(); return; }
      const {face,ms,x,y,mark} = seq[index++];
      layer.dataset.gesture = name;
      pet.style.translate = layer.style.translate = x + '% ' + y + '%';
      draw(ctx,face,mark,adult);
      timer = setTimeout(next,ms);
    }
    next();
    return true;
  }
  doc?.addEventListener('visibilitychange',stop);
  motion?.addEventListener?.('change',stop);
  return { play, stop, dispose() {
    stop(); doc?.removeEventListener('visibilitychange',stop); motion?.removeEventListener?.('change',stop);
  } };
}
