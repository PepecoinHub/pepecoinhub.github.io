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
const EYE = {
  left: [77,58,77,65,89,75,102,81,140,82,143,81,151,72,151,62,146,57,133,51,118,47,101,47,88,51,80,55],
  wink: [77,58,77,65,81,69,89,75,102,81,140,82,144,80,143,75,146,72,147,68,151,65,151,63,146,57,133,51,123,49,122,48,119,48,118,47,101,47,97,49,94,49,93,50,88,51,80,55],
  right: [205,67,202,63,202,59,198,57,195,57,194,56,181,56,180,57,175,57,170,59,161,60,160,61,152,62,151,63,146,64,143,67,140,74,140,79,143,82,155,87,170,87,171,86,179,86,180,85,186,85,187,84,194,84,195,83,199,83,201,77,205,72],
};
const LID = {
  left: [139,67,136,67,135,69,133,69,129,72,123,74,121,76,104,76,103,74,95,72,89,68,87,68,87,70,92,75,97,77,101,77,103,79,119,79,120,78,124,78,125,77,133,75,138,70],
  right: [153,67,153,69,159,75,164,76,165,77,168,77,169,78,186,78,187,77,193,76,195,75,196,72,198,72,198,71,200,70,200,67,198,67,193,71,185,75,170,75,169,74,166,74,164,71,162,71,159,69,157,69,155,67],
};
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
    // The eyes are painted out with skin and drawn again. The shapes come from the art itself (256 px adult sprite):
    // EYE = each eye with its outline, wink = the left one without the outline it shares with the right eye,
    // LID = the closed lids of care_rest_02.png.
    const skin = '#83b933';
    const closed = face === 'closed' || face === 'blush';
    if (face !== 'wink') poly(skin,EYE.right);
    poly(skin,face === 'wink' ? EYE.wink : EYE.left);
    for (const [left, x, y] of [[true,114,66],[false,175,72]]) {
      if (!left && face === 'wink') continue;
      ctx.save();
      if (closed || face === 'wink') {
        poly(ink,left ? LID.left : LID.right);
      } else {
        const open = face === 'wide' || face === 'stars';
        const rx=left?32:28, ry=open?17:12;
        dot(ink,x,y,rx+2,ry+2);
        dot('white',x,y,rx-2,ry-2);
        ctx.clip();
        if (face === 'stars') star(x,y,12);
        else {
          const px=x+(face==='left'?-10:face==='right'?10:4);
          const py=y+(face==='up'?-4:open?3:6);
          dot(ink,px,py,open?10:14,open?12:13);
          dot('white',px+2,py-5,2.7);
          dot('white',px-5,py,1.8);
          dot('white',px+6,py+1,1.7);
        }
      }
      ctx.restore();
    }
    if (face === 'blush') {
      dot('#ef9167',75,88,11,5);
      dot('#ef9167',182,90,8,3);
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
