/* PondOS, loaded only when it is opened: PEPSTATION, the console with games made by frens, and the January contest
   (the Community Arcade). Creators send words and a link, never a file: the game runs from the creator's own server in a
   sandboxed frame, nothing of it loads before somebody presses Play, and the robot (scripts/pepstation_robot.mjs) takes the picture and
   measures the game after the host approved it. meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js. */
(function () {
  'use strict';
  // The frame a fren's game runs in. No popups, no downloads, no way to move this page, no camera, clipboard or payments.
  // allow-same-origin means the GAME'S own origin (it needs it to save its progress), never this site: the server and
  // the CSP only let in other hosts.
  var SANDBOX = 'allow-scripts allow-same-origin allow-pointer-lock', ALLOW = 'fullscreen; autoplay; gamepad';
  var HOSTS = /^https:\/\/(?:itch\.io\/embed-upload\/|froppergames\.com(?:\/|$)|(?!pepecoinhub\.)[a-z0-9-]+\.(?:github\.io|netlify\.app|pages\.dev|[a-z0-9-]+\.workers\.dev|vercel\.app)(?:\/|$))/;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // the last whole day before a deadline at midnight UTC: "27 January"
  function lastDay(t) { var d = new Date(Date.parse(t) - 1000); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }
  function firstDay(t) { var d = new Date(Date.parse(t)); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }
  function shareUrl(g) { return 'https://pepecoinhub.com/meme/#pepstation=' + g.id; }
  function phaseLine(d) {
    return d.phase === 'soon' ? 'Send your game from ' + firstDay(d.submit_from) : d.phase === 'open' ? 'Send your game by ' + lastDay(d.submit_to)
      : d.phase === 'check' ? 'Voting opens on ' + firstDay(d.vote_from) : d.phase === 'vote' ? 'Vote until ' + lastDay(d.vote_to)
      : d.phase === 'count' ? 'The jury has the last word' : 'The results are in';
  }
  // a pasted <iframe …> from itch.io is fine too: take the link out of it
  function cleanLink(t) { var m = /src=["'](https:\/\/[^"']+)["']/.exec(t); return (m ? m[1].replace(/&amp;/g, '&') : t).trim(); }
  const SHAPES = { case: 'Case', disc: 'Disc', cart: 'Cartridge', tv: 'Monitor', cab: 'Arcade', block: 'Glass block' };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
  const hostOf = g => { try { return new URL(g.url).host; } catch (e) { return ''; } };
  const COLOURS = ['#e08a1e', '#7f95a3', '#39b26a', '#c99a3c', '#c9512e', '#5b8fc7', '#a8492a', '#4aa3b8', '#8d6bd1'];

  // ---------- sound: oscillators, no files ----------
  let ac = null, loud = keep('pepstation-sound') !== '0';
  const tone = (f, d, v = .05, type = 'sine', at = 0, to = 0) => { if (!loud) return; try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.04, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .05); } catch (e) {} };
  const snd = {
    move() { tone(1900, .03, .018, 'triangle'); tone(240, .05, .03); }, ok() { tone(196, .5, .06); tone(1568, .5, .014, 'sine', .02); tone(2349, .7, .01, 'sine', .05); }, back() { tone(262, .3, .05, 'sine', 0, 131); },
    boot() { tone(41, 4.6, .13, 'sine', .1); tone(82, 4.2, .05, 'triangle', .3); tone(61.5, 4, .05, 'sine', .6); [415, 622, 932].forEach((f, i) => tone(f, 3.2, .012, 'sine', 1.2 + i * .35, f * .985)); tone(55, 1.8, .14, 'sine', 2.75, 38); [1245, 1865, 2489].forEach((f, i) => tone(f, 1.9, .012, 'sine', 2.8 + i * .07)); }
  };

  // ---------- the 3D: a few hard-edged objects and three small shaders, no library ----------
const M={mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o},
 T:(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]),S:s=>new Float32Array([s,0,0,0,0,s,0,0,0,0,s,0,0,0,0,1]),
 X(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])},Y(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])},Z(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])},
 P(f,a,n,z){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])},c:(...m)=>m.reduce(M.mul),D:(x,y,z)=>new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1])};
// a vertex: position 3, normal 3, uv 2, colour 3, material 1 (0 paint, 1 picture, 2 lit screen, 3 rainbow). Colour red -1 = the game's own colour.
const OWN=[-1,0,0],hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
class Mesh{constructor(){this.v=[]}
 tri(a,b,c){this.v.push(...a,...b,...c)}
 quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}
 add(m,x){for(let i=0;i<m.v.length;i+=12){const p=m.v.slice(i,i+12),f=(q,w)=>[0,1,2].map(r=>x[r]*q[0]+x[4+r]*q[1]+x[8+r]*q[2]+x[12+r]*w);const a=f(p,1),n=f(p.slice(3),0);this.v.push(...a,...n,...p.slice(6))}return this}}
const box=(w,h,d,col,r=.05,n=4)=>{const m=new Mesh(),H=[w/2,h/2,d/2];
 for(let ax=0;ax<3;ax++)for(const sg of[1,-1]){const u=(ax+1)%3,v=(ax+2)%3,pt=(i,j)=>{const e=(k,s)=>{const t=k/n;return s*2*(t<.5?-1:1)*0+(k===0?-s:k===n?s:k===1?-s+r:k===n-1?s-r:(-s+r)+(2*s-2*r)*((k-1)/(n-2)))};
   const p=[0,0,0];p[ax]=sg*H[ax];p[u]=e(i,H[u]);p[v]=e(j,H[v]);const q=p.map((x,k)=>Math.max(-H[k]+r,Math.min(H[k]-r,x))),nn=p.map((x,k)=>x-q[k]),l=Math.hypot(...nn)||1;const N=nn.map(x=>x/l);return[...q.map((x,k)=>x+N[k]*r),...N,0,0,...col,0]};
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);sg>0?m.quad(a,b,c,d):m.quad(a,d,c,b)}}return m};
const ball=(rx,ry,rz,col,a=18,b=12,top=1)=>{const m=new Mesh(),pt=(i,j)=>{const t=i/a*6.2832,f=(j/b-.5)*Math.PI,x=Math.cos(f)*Math.sin(t),y=Math.sin(f),z=Math.cos(f)*Math.cos(t),n=[x/rx,y/ry,z/rz],l=Math.hypot(...n);return[x*rx,y*ry,z*rz,...n.map(q=>q/l),0,0,...col,0]};
 for(let i=0;i<a;i++)for(let j=0;j<b;j++)m.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1));return m};
// the 16:9 picture on a w×h plate, cut to fit; k bends it like tube glass
const pic=(w,h,mat=1,k=0)=>{const m=new Mesh(),r=Math.min(1,(w/h)/(16/9)),n=8,pt=(i,j)=>{const x=i/n-.5,y=j/n-.5,z=k*(1-4*x*x)*(1-4*y*y);return[x*w,y*h,z,x*k*3,y*k*3,1,.5+x*r,.5-y,1,1,1,mat]};for(let i=0;i<n;i++)for(let j=0;j<n;j++)m.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1));return m};
const ring=(r0,r1,z,mat,col,flip)=>{const m=new Mesh(),n=48,pt=(r,i)=>{const t=i/n*6.2832,x=Math.cos(t)*r,y=Math.sin(t)*r;return[x,y,z,0,0,flip?-1:1,.5+x/(2*r1)*.5625,.5-y/(2*r1),...col,mat]};for(let i=0;i<n;i++)m.quad(pt(r0,i),pt(r1,i),pt(r1,i+1),pt(r0,i+1));return m};
const I=M.T(0,0,0),K0=[.045,.05,.06],K1=[.1,.11,.125],K2=[.2,.215,.235],W=[1,1,1],LED=[.34,.95,.58],hard=(w,h,d,c)=>box(w,h,d,c,.018);
const glass=(w,h,d)=>{const m=box(w,h,d,W,.02);for(let i=11;i<m.v.length;i+=12)m.v[i]=4;return m},rear=(y,z)=>M.c(M.T(0,y,z),M.Y(Math.PI));
const B={
 disc:()=>new Mesh().add(ring(.24,.86,.012,1,W),I).add(ring(.11,.24,.012,0,K2),I).add(ring(.86,.9,.012,0,[.6,.64,.68]),I).add(ring(.11,.9,-.012,3,W,1),I),
 case:()=>new Mesh().add(hard(1.12,1.56,.17,K0),I).add(pic(1,1),M.T(0,.2,.087)).add(hard(1,.02,.01,OWN),M.T(0,-.36,.086)).add(hard(.42,.05,.01,K2),M.T(-.29,-.5,.086)).add(hard(.24,.03,.01,K1),M.T(-.38,-.6,.086)).add(pic(1,1),rear(.2,-.087)).add(hard(.01,1.3,.07,OWN),M.T(-.558,0,0)),
 cart(){const m=new Mesh().add(hard(1.3,1.2,.24,K1),M.T(0,.08,0)).add(hard(1.02,.3,.2,K0),M.T(0,-.62,0)).add(pic(1.08,.8),M.T(0,.14,.123)).add(pic(1.08,.8),rear(.14,-.123)).add(hard(1.08,.025,.02,OWN),M.T(0,-.34,.118));
  for(let i=0;i<9;i++)m.add(hard(.05,.2,.01,[.55,.47,.28]),M.T(-.4+i*.1,-.64,.102));return m},
 tv:()=>new Mesh().add(hard(1.56,1.24,.5,K0),I).add(hard(1.2,.96,.5,K1),M.T(0,0,-.42)).add(hard(1.44,1.02,.02,[.015,.016,.02]),M.T(0,.06,.252)).add(pic(1.32,.92,2,.03),M.T(0,.06,.283)).add(hard(.12,.02,.02,LED),M.T(.6,-.54,.252)).add(hard(.6,.1,.44,K1),M.T(0,-.68,0)).add(hard(.95,.05,.6,K0),M.T(0,-.75,0)),
 cab(){const m=new Mesh();for(const s of[1,-1])m.add(hard(.05,1.9,.86,K0),M.T(s*.5,.02,-.05)).add(hard(.012,1.86,.03,OWN),M.T(s*.528,.02,.37));
  return m.add(hard(.95,.86,.62,K1),M.T(0,-.5,0)).add(hard(.95,1,.3,K0),M.T(0,.4,-.25)).add(pic(.9,.62,2,.02),M.c(M.T(0,.42,0),M.X(-.2))).add(pic(.92,.17,2),M.T(0,.87,.17)).add(hard(.95,.2,.5,K0),M.T(0,.87,-.09)).add(hard(.95,.05,.42,K2),M.c(M.T(0,-.04,.2),M.X(.2))).add(hard(.03,.18,.03,K2),M.T(-.24,.06,.22)).add(hard(.08,.05,.08,LED),M.T(-.24,.16,.22)).add(hard(.06,.03,.06,OWN),M.T(.08,.01,.23)).add(hard(.06,.03,.06,OWN),M.T(.2,.01,.23)).add(hard(.3,.4,.01,K0),M.T(0,-.56,.313))},
 block:()=>new Mesh().add(pic(1.06,1.06),M.T(0,.12,.03)).add(pic(1.06,1.06),rear(.12,-.03)).add(hard(1.3,.06,.5,K0),M.T(0,-.74,0)).add(hard(1,.012,.01,OWN),M.T(0,-.74,.252)).add(glass(1.26,1.44,.42),M.T(0,.02,0)),
 empty:()=>glass(1,1.4,.3),slab:()=>new Mesh().add(box(1,1,1,K0,.01),I),lit:()=>pic(1,1,2),
 // our console: a black slab that watches you
 con(){const m=new Mesh().add(hard(2,.3,1.3,K1),M.T(0,.08,-.04)).add(hard(2,.13,1.38,K0),M.T(0,-.17,0)).add(hard(.1,.32,1.32,K2),M.T(.62,.085,-.04)).add(hard(1.24,.03,.02,[.01,.01,.012]),M.T(-.2,.12,.615));
  for(const s of[1,-1])m.add(box(.36,.085,.04,LED,.008),M.T(-.2+s*.36,-.005,.615)).add(hard(.4,.09,.02,[.01,.01,.012]),M.T(s*.5,-.17,.69));return m}};
  // Draws the console. `shelf` gives the games on it. Without WebGL it answers null and the names alone do the job.
  function makeStage(cv, shelf) {
    const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: 'low-power' }); if (!gl) return null;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
 ['p','n','uv','c','m'].forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}};
const HP='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
const obj=prog('attribute vec3 p,n,c;attribute vec2 uv;attribute float m;uniform mat4 V,P;varying vec3 N,C,E;varying vec2 U;varying float K;void main(){vec4 e=V*vec4(p,1.);E=e.xyz;N=mat3(V)*n;U=uv;C=c;K=m;gl_Position=P*e;}',
HP+`varying vec3 N,C,E;varying vec2 U;varying float K;uniform sampler2D T;uniform vec3 tint,rim,fade;uniform float lum,fog;
void main(){vec3 v=normalize(-E),n=normalize(N);if(dot(n,v)<0.)n=-n;vec3 l=normalize(vec3(-.55,.75,.6)),b=C.r<0.?tint:C;if(K>.5&&K<2.5)b=texture2D(T,U).rgb;
 vec3 R=reflect(-v,n);float d=max(dot(n,l),0.),r=pow(1.-max(dot(n,v),0.),3.),a=1.;
 // two long studio lamps, seen in every hard surface
 float s=smoothstep(.18,.24,R.y)*(1.-smoothstep(.46,.52,R.y))*smoothstep(-.9,.3,-R.x)+.5*smoothstep(.5,.56,R.x)*(1.-smoothstep(.72,.78,R.x));
 if(K>2.5&&K<3.5){vec2 q=U-.5;float z=pow(abs(cos(atan(q.y,q.x)+n.x*3.)),14.);b=vec3(.2,.22,.25)+z*(.3+.5*cos(6.2832*(vec3(0.,.33,.67)+length(q)*2.2+n.x)));}
 vec3 o=b*(vec3(.3,.34,.4)+d*vec3(.95,.97,1.))+s*vec3(.13,.15,.18)+r*rim;
 if(K>.5&&K<1.5)o=b*(.74+d*.42)+s*.07+r*rim*.6;
 if(K>1.5&&K<2.5)o=b*(.98+.07*sin(U.y*420.))+s*.08;
 if(K<.5&&C.g>.9&&C.r<.4&&C.r>0.)o=C*1.25;
 if(K>3.5){o=vec3(.35,.45,.55)*(s*.9+.1)+rim*(r*1.4+.05);a=clamp(.07+r*.75+s*.3,0.,1.);}
 float g=exp(E.z*fog);gl_FragColor=vec4(mix(vec3(.012,.018,.026),o*lum,g),a*(fade.z<=0.?1.:fade.z*clamp((gl_FragCoord.y-fade.x)/fade.y,0.,1.)));}`);
const bg=prog('attribute vec3 p;void main(){gl_Position=vec4(p.xy,0.,1.);}',
HP+`uniform vec2 r;uniform vec3 spot;uniform float t,on;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*nz(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec2 q=(gl_FragCoord.xy-.5*r)/r.y;float f=fb(q*1.7+vec2(t*.03,-t*.018)+fb(q*2.3-t*.025)*1.3);
 vec3 c=mix(vec3(.008,.012,.019),vec3(.2,.275,.35),smoothstep(.25,.85,f)*(.6+.6*(q.y+.5)));
 vec2 e=(gl_FragCoord.xy-spot.xy)/r.y;e.y*=.8;float g=exp(-dot(e,e)*26.)*spot.z;c+=g*vec3(.17,.25,.31)*(.6+.7*f);
 q.x*=.6;c*=1.-1.1*dot(q,q);c+=(h(gl_FragCoord.xy+fract(t))-.5)*.012;gl_FragColor=vec4(c*on,1.);}`);
const vbo=v=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);return b};
const mesh={};const get=k=>mesh[k]||(()=>{const v=B[k]().v;return mesh[k]={b:vbo(v),n:v.length/12}})();
const full=vbo([-1,-1,0,3,-1,0,-1,3,0]);for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);
const texOf=im=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#0d3329';x.fillRect(0,0,512,512);if(im)x.drawImage(im,0,0,512,512);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t};
const blank=texOf();
const RIM=[.2,.3,.38],GOLD=[1.1,.72,.22];
const put=(k,V,P,o={})=>{const g=get(k),u=obj.u;gl.bindBuffer(gl.ARRAY_BUFFER,g.b);[[3,0],[3,12],[2,24],[3,32],[1,44]].forEach(([n,f],i)=>gl.vertexAttribPointer(i,n,gl.FLOAT,false,48,f));
 gl.uniformMatrix4fv(u.V,false,V);gl.uniformMatrix4fv(u.P,false,P);gl.uniform3fv(u.tint,o.tint||LED);gl.uniform3fv(u.rim,o.rim||RIM);gl.uniform1f(u.lum,o.lum??1);gl.uniform1f(u.fog,o.fog||0);gl.uniform3fv(u.fade,o.fade||[0,1,0]);gl.bindTexture(gl.TEXTURE_2D,o.tex||blank);gl.drawArrays(gl.TRIANGLES,0,g.n)};
let dpr=1;
const flip=new Float32Array([1,0,0,0,0,-1,0,0,0,0,1,0,0,0,0,1]);
// one object standing over a black mirror, in a square of the canvas (CSS pixels)
// big 0: a cell on the shelf; 1: the page of one game, where the object fills its whole part of the screen (GROW: as much as its shape allows)
const GROW={case:1.14,cart:1.1,cab:.94};
const spot=(x,y,w,h,g,spin,size,on,t,tip=0,big=0)=>{const s=Math.min(w*(1.36+.5*big),h*(1.16+.66*big))*(1+((GROW[g.s]||1)-1)*big),X=(x+w/2-s/2)*dpr,Y=cv.height-(y+h/2+s*(.5+.045*big))*dpr;gl.viewport(X,Y,s*dpr,s*dpr);gl.clear(gl.DEPTH_BUFFER_BIT);
 const P=M.P(.5,1,1,30),cam=M.c(M.T(0,.12,-6.9),M.X(.13)),win=!!g.award,k=size*(on?1:.84),lift=.05+(on&&!calm?.05+Math.sin(t*1.3)*.03:0);
 const m=M.c(M.T(0,lift,0),M.X(tip),M.Y(spin),M.S(k)),o={tint:g.rgb||(g.rgb=hex(g.c)),tex:g.tex,rim:win?GOLD:on?[.5,.68,.82]:[.3,.42,.52],lum:on?1.2:.92};
 put(g.s,M.c(cam,m),P,o);gl.clear(gl.DEPTH_BUFFER_BIT);put(g.s,M.c(cam,M.T(0,-1.92,0),flip,m),P,{...o,lum:o.lum*.8,fade:[Y,s*dpr*.2,.3]})};
// the start: one long hall of black slabs over still water, a lit one for every game on the shelf
const HALL=Array.from({length:46},(_,i)=>{const r=n=>{const x=Math.sin(i*91.7+n*37.3)*4371.5;return x-Math.floor(x)};return{x:(i%2?1:-1)*(1.15+r(1)*r(1)*4.2),z:-i*.95-1,h:2.9+r(2)*4,w:.35+r(3)*.7,g:i%3===1?(i-1)/3:-1}});
const hall=(b,w,h)=>{gl.viewport(0,0,w,h);const P=M.P(1.05,w/h,.1,60),go=calm?6:b*2.1+b*b*1.15,end=Math.max(0,Math.min(1,(b-2.7)/.35)),cam=M.c(M.Z(calm?0:Math.sin(b*.6)*.05),M.X(.05),M.T(0,-.75,go));
 for(const f of[1,0]){const base=f?M.c(cam,flip):cam;for(const s of HALL){if(s.z+go>-.3)continue;const o={fog:.085,rim:[.3,.42,.52],lum:(f?.3:1.25)*(1-end)*Math.min(1,b/.7)};put('slab',M.c(base,M.T(s.x,s.h/2,s.z),M.D(s.w,s.h,s.w)),P,o);
  if(s.g>=0&&shelf().length)put('lit',M.c(base,M.T(s.x,Math.min(s.h-.4,1.25),s.z+s.w/2+.012),M.S(s.w*.86)),P,{...o,tex:shelf()[s.g%shelf().length]?.tex})}if(f)gl.clear(gl.DEPTH_BUFFER_BIT)}};
    let lamp = [0, 0, 0], last = 0, turn = 0;
    const rect = e => { const a = e.getBoundingClientRect(), b = cv.getBoundingClientRect(), k = cv.clientWidth / (b.width || 1); return [(a.left - b.left) * k, (a.top - b.top) * k, a.width * k, a.height * k]; };
    const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
    const linger = a => a - .72 * Math.sin(a);   // a full turn that hurries past the back, so the picture is what you mostly see
    // S: { view, since, cells, sel, list, stage, game, drag, from }
    const draw = (t, S) => {
      const dt = Math.min(.05, t - last); last = t; dpr = Math.min(2, devicePixelRatio || 1); const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const b = S.view === 'boot' ? t - S.since : 9; if (!calm) turn += dt * 1.05;
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(bg.p); gl.bindBuffer(gl.ARRAY_BUFFER, full); for (let i = 0; i < 5; i++) gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 12, 0);
      gl.uniform2f(bg.u.r, w, h); gl.uniform1f(bg.u.t, calm ? 3 : t % 600); gl.uniform1f(bg.u.on, S.view === 'boot' ? Math.min(.8, b / 2.2) : 1);
      const lit = S.view === 'shelf' ? S.cells[S.sel] : S.stage; let to = [w / 2, h * .52, S.view === 'boot' ? (b < 2.7 ? 1.5 : .5) : 0];
      if (lit) { const [x, y, a, c] = rect(lit); to = [(x + a / 2) * dpr, h - (y + c * .46) * dpr, 1]; } const k = calm ? 1 : 1 - Math.exp(-dt * 9); lamp = lamp.map((v, i) => v + (to[i] - v) * k); gl.uniform3fv(bg.u.spot, lamp);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.useProgram(obj.p);
      if (S.view === 'boot') hall(b, w, h);
      if (S.view === 'shelf') S.cells.forEach((e, i) => { const [x, y, a, c] = rect(e); if (y > cv.clientHeight || y + c < 0) return; const on = i === S.sel, z = calm ? 1 : ease((t - S.since - Math.min(i, 24) * .06) / .5); if (z > 0) spot(x, y, a, c, S.list[i], on ? linger(turn - S.at) : calm ? .5 : .5 + Math.sin(t * .35 + i * .4) * .12, z, on, t); });
      else if (S.stage && S.game) { const r = rect(S.stage); let big = S.view === 'game' ? 1 : 0; if (S.from) { const z = ease((t - S.since) / .45); big *= z; for (let i = 0; i < 4; i++) r[i] = S.from[i] + (r[i] - S.from[i]) * z; if (z >= 1) S.from = null; } spot(...r, S.game, (calm ? .3 : Math.sin(turn * .45) * .5 + .08) + S.drag[1], .94, true, t, S.drag[0], big); }
    };
    return { draw, rect, texOf, now: () => turn, end: () => { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
  }

  // a game without a picture: its name on a black cover, all inside the middle square that every shape shows
  function cover(title, nick, colour) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), words = String(title || 'Your game').toUpperCase().split(' '); c.width = 640; c.height = 360;
    const g = x.createLinearGradient(0, 0, 640, 360); g.addColorStop(0, '#26323d'); g.addColorStop(1, '#06090d'); x.fillStyle = g; x.fillRect(0, 0, 640, 360);
    x.globalAlpha = .5; x.fillStyle = colour; for (let i = 0; i < 7; i++) x.fillRect(150 + i * 52, 0, 1.5 + i * .6, 360); x.globalAlpha = 1; x.textAlign = 'center'; x.fillStyle = '#eef4f8';
    let z = 64, lines; do { z -= 2; x.font = '600 ' + z + 'px Oxanium, sans-serif'; lines = []; words.forEach(w => { const l = lines[lines.length - 1]; if (l && x.measureText(l + ' ' + w).width < 306) lines[lines.length - 1] = l + ' ' + w; else lines.push(w); }); } while (z > 16 && (lines.length * z * 1.1 > 230 || lines.some(l => x.measureText(l).width > 306)));
    lines.forEach((l, i) => x.fillText(l, 320, 180 - (lines.length - 1) * z * .55 + i * z * 1.1 + z * .35)); x.fillStyle = colour; x.fillRect(290, 318, 60, 4); return c;
  }

  (window.PondParts = window.PondParts || {})['community-arcade'] = function (OS) {
  const communityArcade = (() => {   // its own scope: short names here never meet the ones in meme.js
  const el = (tag, cls, text) => { const x = OS.el(tag, cls ? { class: cls } : {}); if (text != null) x.textContent = text; return x; };
  const btn = (label, cls, fn) => { const b = OS.el('button', { type: 'button', class: cls || 'ps-b' }); b.textContent = label; b.addEventListener('click', fn); return b; };
  const key = (k, label, fn) => { const b = btn(label, 'ps-k', fn); b.dataset.k = k; return b; };
  // what the robot found out: { "12": { pic: "12-ab12cd34.jpg", r: 1.333 } }. r is the shape of the game; none: it fits any window
  let book = null; const facts = () => book || (book = fetch(OS.BASE + 'data/pepstation.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
  const NOT_OURS = 'Games here are made and hosted by their creators, not by Pepecoin Hub.';
  const host = (action, id, t) => OS.chatRpc('gry_ca_host', { p_action: action, p_id: id == null ? null : id, p_text: t == null ? null : t });
  const AWARD = { jury: 'Jury Pick', community: 'Community Choice', both: 'Jury Pick and Community Choice' };
  const openedNow = {};   // games opened on this page load: when (the vote waits a minute)
  // Two games per person. A guest's game belongs to that guest player; when Discord turns out to have a player here already, the code
  // this browser kept moves the game over (gry_ca_claim).
  const active = D => D.mine.filter(g => g.status !== 'rejected').length, room = D => D.owner || active(D) < (D.max || 1);
  const codes = v => { try { return JSON.parse(keep('pepstation-codes', v && JSON.stringify(v)) || '[]'); } catch (e) { return []; } };
  let station = null;     // the open console: { open(id), play(game), reload(), D }

  // ---------- the console ----------
  function communityArcade(want) {
    want = typeof want === 'string' ? want : '';
    if (station) { OS.openApp('frenarcade'); station.go(want); return; }
    return OS.openApp('frenarcade', 'PEPSTATION', 'pep-console', function (A) {
      A.host.classList.add('ps-win'); A.body.classList.add('ps');
      A.body.innerHTML = '<div class="ps-con"><canvas class="ps-gl" aria-hidden="true"></canvas>' +
        '<section class="ps-v ps-ask" hidden><h2>PEPSTATION</h2><p>Play on the full screen? You can leave it any time.</p><div class="ps-acts"></div></section>' +
        '<button type="button" class="ps-v ps-boot" aria-label="Skip the start screen" hidden><span class="ps-logo">PEPSTATION</span><span class="ps-sub">games made by frens</span></button>' +
        '<section class="ps-v ps-shelf" hidden><div class="ps-top"><h2>Pick a game</h2><p class="ps-phase"></p><span class="ps-tools"></span></div><div class="ps-grid"></div><div class="ps-info"><div><h3></h3><p aria-live="polite"></p></div><div class="ps-keys"></div><small class="ps-foot"></small></div></section>' +
        '<section class="ps-v ps-game" hidden><div class="ps-two"><div class="ps-stage"></div><div class="ps-txt"></div></div></section>' +
        '<section class="ps-v ps-send" hidden><div class="ps-two"><div class="ps-stage"><small>This is how it looks on the shelf</small></div><div class="ps-txt"></div></div></section>' +
        '<section class="ps-v ps-play" hidden><div class="ps-bar"><span><b></b> <i></i><small>Not our game. Never connect a wallet, type a seed phrase, log in or send PEP in it.</small></span></div><div class="ps-hostbar" hidden></div><div class="ps-field"></div></section>' +
        '<p class="ps-say" role="status" aria-live="polite"></p></div>';
      A.body.querySelector('.ps-foot').textContent = NOT_OURS;
      const con = A.body.querySelector('.ps-con'), $ = q => con.querySelector(q), VIEWS = ['ask', 'boot', 'shelf', 'game', 'send', 'play'], cv = $('.ps-gl');
      let gameTips = null, D = null, L = [], cur = null, formGame = null, ret = 'game', alive = true, wide = false, failed = false, bootT = 0, waiting = want, seed = Math.random(), sort = keep('pepstation-sort') || 'mix';
      const S = { view: '', since: 0, cells: [], sel: 0, list: [], stage: null, game: null, drag: [0, 0], from: null, at: 0 };
      const stage = makeStage(cv, () => L.filter(g => g.tex)); con.classList.toggle('no-gl', !stage);
      const now = () => performance.now() / 1000;
      const say = (t, bad) => { const p = $('.ps-say'); p.textContent = t || ''; p.classList.toggle('bad', !!bad); clearTimeout(say.t); if (t && !bad) say.t = setTimeout(() => { p.textContent = ''; }, 6000); }, fail = e => say(e.message, true);

      // the picture loop rests while a game runs, while the window is minimized and in a hidden tab
      const loop = () => { if (!alive) return; requestAnimationFrame(loop); if (S.view !== 'play' && !document.hidden && cv.offsetParent) stage.draw(now(), S); };
      const show = v => { if (S.view === 'play' && v !== 'play') $('.ps-field').textContent = ''; S.view = v; S.since = now(); VIEWS.forEach(k => { $('.ps-' + k).hidden = k !== v; }); S.stage = v === 'game' || v === 'send' ? $('.ps-' + v + ' .ps-stage') : null; S.game = null; fit(); };

      // ---------- full screen, and a window that takes the shape of the game ----------
      const native = () => document.fullscreenElement || document.webkitFullscreenElement;
      const setWide = on => { wide = on; A.host.classList.toggle('ps-full', on); con.querySelectorAll('.ps-fs').forEach(b => { b.textContent = on ? 'Leave full screen' : 'Full screen'; }); fit(); };
      // an iPhone has no real full screen for pages: there the console takes the whole page instead
      const goWide = on => {
        if (!on) { if (native()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); setWide(false); return; }
        const f = A.host.requestFullscreen || A.host.webkitRequestFullscreen; setWide(true);
        if (f) try { const p = f.call(A.host); if (p && p.catch) p.catch(() => setWide(false)); } catch (e) { setWide(false); }
      };
      const onFs = () => { if (!native() && wide) setWide(false); };
      document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);
      const fsBtn = () => btn(wide ? 'Leave full screen' : 'Full screen', 'ps-b ps-fs', () => goWide(!wide));
      const st = A.host.style; let home = null;
      function fit() {
        const f = $('.ps-field'), tight = S.view === 'play' && cur.r && !wide && innerWidth > 760 && !A.host.classList.contains('is-max');
        if (!tight) { if (home) { [st.left, st.top, st.width, st.height] = home; home = null; A.host.classList.toggle('is-sized', !!st.height); } return; }
        if (!home) home = [st.left, st.top, st.width, st.height];
        const r = cur.r, frameW = A.host.offsetWidth - f.offsetWidth, W = innerWidth - 24, H = innerHeight - 56; let w = 0, h = 0; st.height = st.height || A.host.offsetHeight + 'px'; A.host.classList.add('is-sized');
        for (let i = 0; i < 2; i++) { const chrome = A.host.offsetHeight - f.offsetHeight, gh = Math.min(H - chrome, (W - frameW) / r); w = Math.max(400, gh * r + frameW); h = gh + chrome; st.width = w + 'px'; st.height = h + 'px'; }
        st.transform = 'none'; st.left = (innerWidth - w) / 2 + 'px'; st.top = Math.max(4, (innerHeight - 48 - h) / 2) + 'px';
      }
      const onSize = () => fit(); addEventListener('resize', onSize);

      // ---------- the shelf ----------
      const dress = g => {   // the look of a game: the host's picture, or a cover with its name
        g.s = SHAPES[g.shape] ? g.shape : 'case'; g.c = COLOURS[g.id % COLOURS.length]; if (!stage || g.tex) return g; g.tex = stage.texOf(cover(g.title, g.nick, g.c));
        if (g.pic) { const im = new Image(); im.onload = () => { if (alive) g.tex = stage.texOf(im); }; im.src = OS.BASE + 'data/pepstation/' + g.pic; } return g;
      };
      const fill = () => {
        const old = L[S.sel] && L[S.sel].id; L = D.items.slice();
        // a fair shelf: another order for every visitor, the same one while this window is open. After the results: winners first.
        const likes = L.some(g => g.likes != null), by = sort === 'top' && !likes ? 'mix' : sort;
        if (by === 'az') L.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true })); else if (by === 'new') L.sort((a, b) => b.id - a.id); else if (by === 'top') L.sort((a, b) => b.likes - a.likes || b.id - a.id);
        else if (D.phase === 'done') L.sort((a, b) => (b.award ? 1 : 0) - (a.award ? 1 : 0) || (b.votes || 0) - (a.votes || 0)); else L.sort((a, b) => (a.id * 97.13 * (1 + seed)) % 1 - (b.id * 97.13 * (1 + seed)) % 1);
        L.forEach(dress); if ((D.phase === 'open' || D.owner) && room(D)) for (let i = L.length ? Math.max(2, 6 - L.length) : innerWidth > 1000 ? 5 : 6; i--;) L.push({ free: true, title: 'Your game here', s: 'empty', c: '#9fb4c4' });
        const grid = $('.ps-grid'); grid.textContent = ''; S.list = L;
        L.forEach((g, i) => { const b = btn('', 'ps-cell', () => { pick(i); choose(); }), n = el('i'); if (g.award) n.appendChild(el('em', '', AWARD[g.award])); n.appendChild(document.createTextNode((g.voted && D.phase === 'vote' ? '✓ ' : '') + g.title)); if (g.likes) n.appendChild(el('b', '', ' +' + g.likes)); b.appendChild(n); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(i); }); b.addEventListener('focus', () => pick(i)); grid.appendChild(b); });
        S.cells = [...grid.children]; $('.ps-phase').textContent = phaseLine(D); const k = L.findIndex(g => g.id && g.id === old); S.sel = -1; if (L.length) pick(k < 0 ? 0 : k, true); else { $('.ps-info h3').textContent = 'No games yet'; $('.ps-info p').textContent = 'Come back soon, fren.'; }
        const tools = $('.ps-tools'), n = D.queue.filter(g => g.status === 'pending').length; tools.textContent = '';
        if (D.items.length > 1) { const o = OS.el('select', { class: 'ps-b ps-sort', 'aria-label': 'Sort the games' }); [['mix', D.phase === 'done' ? 'Winners first' : 'Shuffled'], ['new', 'Newest first'], ['az', 'A to Z']].concat(likes ? [['top', 'Most liked']] : []).forEach(x => { const q = OS.el('option', { value: x[0] }); q.textContent = x[1]; o.appendChild(q); }); o.value = by; o.addEventListener('change', () => { sort = o.value; keep('pepstation-sort', sort); snd.move(); S.sel = -1; fill(); $('.ps-grid').scrollTop = 0; $('.ps-sort').focus(); }); tools.appendChild(o); }
        const ru = el('a', 'ps-b', 'Rules'); tools.appendChild(ru); ru.href = OS.BASE + 'pepstation/'; ru.target = '_blank'; ru.rel = 'noopener';
        if (D.mine.length) tools.appendChild(btn('My game', 'ps-b', () => send())); if (D.owner || D.mod || D.juror) tools.appendChild(btn((D.owner ? 'Host desk' : D.juror ? 'Jury desk' : 'Waiting games') + (n ? ' (' + n + ')' : ''), 'ps-b ps-desk', () => desk()));
        const s = btn(loud ? 'Sound on' : 'Sound off', 'ps-b', () => { loud = !loud; keep('pepstation-sound', loud ? '1' : '0'); s.textContent = loud ? 'Sound on' : 'Sound off'; if (loud) snd.move(); }); tools.appendChild(s); tools.appendChild(fsBtn());
      };
      const pick = (i, quiet) => { if (i === S.sel) return; S.sel = i; S.at = stage ? stage.now() : 0; const g = L[i]; S.cells.forEach((b, k) => b.classList.toggle('on', k === i)); $('.ps-info h3').textContent = g.title; $('.ps-info p').textContent = g.free ? 'Empty slot. Made a browser game with a frog in it? Bring it.' : g.nick + '. ' + g.pitch; $('.ps-keys').firstChild.textContent = g.free ? 'Send your game' : 'Select'; if (!quiet) snd.move(); };
      const shelf = () => { if (!D) { if (failed) { show('shelf'); $('.ps-info h3').textContent = 'The console is closed for a moment'; $('.ps-info p').textContent = 'Try again later.'; } return; } fill(); show('shelf'); const c = S.cells[S.sel]; if (c) c.focus(); };
      const choose = () => { const g = L[S.sel]; if (!g) return; snd.ok(); const from = stage && !calm ? stage.rect(S.cells[S.sel]) : null; if (g.free) send(); else detail(g); S.from = from; };
      $('.ps-keys').appendChild(key('A', 'Select', choose)); $('.ps-keys').appendChild(key('B', 'Turn off', () => back()));

      // ---------- one game ----------
      // likes: any day but the voting ones, for fun and for sorting. The contest vote is another button.
      const likeBtn = g => { if (g.likes == null || g.mine) return null; const b = btn('', 'ps-b ps-like', () => { if (!OS.anySession()) { say('Log on with Discord to like a game.'); if (wide) goWide(false); OS.logOn(); return; } if (!g.liked && !g.played) { play(g); say('Have a go first, then like it right here.'); return; } b.disabled = true; OS.chatRpc('gry_ca_like', { p_id: g.id, p_on: !g.liked }).then(r => { b.disabled = false; g.liked = r.liked; g.likes = r.likes; paint(); if (g.liked) snd.ok(); }, e => { b.disabled = false; fail(e); }); }), paint = () => { b.textContent = (g.liked ? '✓ Liked' : 'Like') + ' +' + g.likes; b.setAttribute('aria-pressed', String(!!g.liked)); }; paint(); return b; };
      const detail = g => {
        cur = g; const t = $('.ps-game .ps-txt'); t.textContent = ''; if (g.award) t.appendChild(el('p', 'ps-aw', AWARD[g.award])); t.appendChild(el('h2', '', g.title)); t.appendChild(el('p', 'ps-by', 'by ' + g.nick)); if (g.pitch) t.appendChild(el('p', '', g.pitch));
        if (g.votes != null && D.phase === 'done' && g.contest) t.appendChild(el('p', '', g.votes + (g.votes === 1 ? ' vote' : ' votes') + (g.guest_votes ? ', guests ' + g.guest_votes : '')));
        // Play and Back: one big bar at the very end, far from Like, so nobody likes a game by accident (owner, 2 Jan 2027)
        const a = el('div', 'ps-go'), b = el('div', 'ps-acts'), p = key('A', 'Play', () => play(g)); a.appendChild(p); a.appendChild(key('B', 'Back', () => back()));
        if (D.phase === 'vote' && g.contest && !g.mine) { const v = btn('', 'ps-b ps-vote', () => { if (!g.voted && !g.played) { play(g); say('Play it for a minute, then vote right here.'); } else vote(g, paint); }), paint = () => { v.textContent = g.voted ? '✓ Your vote is in' : g.played ? 'Vote for it' : 'Play it first, then vote'; v.setAttribute('aria-pressed', String(!!g.voted)); }; paint(); b.appendChild(v); }
        const lk = likeBtn(g); if (lk) b.appendChild(lk);
        if (!g.mine) b.appendChild(btn('💚 Tip', 'ps-b ps-tip', () => tip(g))); b.appendChild(btn('Share', 'ps-b', () => share(g))); b.appendChild(btn('Report', 'ps-b', () => report(g))); t.appendChild(b); t.appendChild(el('p', 'ps-dim ps-small', 'Runs on ' + hostOf(g) + ', not on Pepecoin Hub. You play at your own risk.' + (g.mobile ? '' : ' Best on a computer.') + (g.ai ? ' Made with AI help.' : '') + (g.contest ? '' : ' Outside the contest.'))); t.appendChild(a); show('game'); S.game = g; S.drag = [0, 0]; p.focus({ preventScroll: true });
      };
      const vote = (g, then) => {
        if (D.can !== 'discord' && D.can !== 'guest' && !D.discord) { say(D.can === 'guest_new' ? 'Guests can vote after 5 PEP Drops from before the contest. Log on with Discord to vote.' : 'Log on with Discord to vote.'); if (wide) goWide(false); OS.logOn(); return; }
        OS.chatRpc('gry_ca_vote', { p_id: g.id, p_on: !g.voted }).then(r => { g.voted = r.voted; say(r.voted ? 'Your vote is in' + (D.can === 'guest' ? ', as a guest opinion. Only Discord votes decide the prize.' : '. The count stays secret until the results.') : 'Your vote is taken back.'); if (r.voted && OS.ballotMark) OS.ballotMark('arcade', 'v'); then(); }, fail);
      };
      const share = g => { const t = '🎮 ' + g.title + ' by ' + g.nick + ', on PEPSTATION\n' + shareUrl(g); if (navigator.share) navigator.share({ text: t }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => say('Copied. Paste it anywhere.'), () => say(shareUrl(g))); else say(shareUrl(g)); };
      const sheet = (g, title, build) => { const t = $('.ps-game .ps-txt'); t.textContent = ''; t.appendChild(el('h2', '', title)); build(t); t.appendChild(key('B', 'Back', () => detail(g))); };
      // tips go straight to the creator: with Haze in two clicks, or to the address from any wallet. Nothing passes through us.
      const hazeTip = g => { if (wide) goWide(false); (gameTips || (gameTips = import(OS.BASE + 'games/js/haze-tips.mjs?v=20270102gone').then(m => m.createHazeTips({ rpc: OS.chatRpc, session: OS.anySession, login: OS.logOn, invoke: OS.hazeInvoke, messageTips: false, withGroups: false, notify: t => { if (station) station.say(t); else OS.balloon('PEPSTATION', t, 'pep-console'); } })).catch(() => { gameTips = null; return null; }))).then(t => { if (!t) say('Haze did not load. Try again in a moment' + (g.address ? ', or copy the address.' : '.'), true); else t.tipGame(g.id, g.nick); }); };
      const tip = g => sheet(g, 'Tip ' + g.nick, t => {
        t.appendChild(el('p', '', g.haze || g.address ? 'Liked ' + g.title + '? Send its creator some PEP. All of it goes straight to them.' : g.nick + ' has not left a PEP address yet. A like helps too, and a nice word on Discord.'));
        if (g.haze) { const h = el('div', 'ps-way'), go = key('A', 'Tip with Haze Wallet', () => hazeTip(g)); h.appendChild(go); h.appendChild(el('small', 'ps-dim', 'Recommended. Pick an amount, approve it in Haze, done.')); t.appendChild(h); setTimeout(() => go.focus(), 0); }
        if (g.address) { const w = el('div', 'ps-way'); w.appendChild(el('span', '', g.haze ? 'Or from any other PEP wallet:' : 'From any PEP wallet:')); w.appendChild(el('p', 'ps-addr', g.address)); const c = btn('Copy the address', 'ps-b', () => navigator.clipboard.writeText(g.address).then(() => { c.textContent = '✓ Copied'; }, () => { c.textContent = 'Select it and copy'; })); w.appendChild(c); t.appendChild(w); }
        if (g.haze || g.address) t.appendChild(el('p', 'ps-dim ps-small', 'A tip is a gift and cannot be taken back. The game itself should never ask you for PEP.'));
      });
      const report = g => { if (!OS.anySession()) { say('Log on first (Discord or guest) to report a game.'); return; } sheet(g, 'What is wrong with it?', t => { const i = OS.el('textarea', { class: 'ps-in', rows: '3', maxlength: '200', 'aria-label': 'What is wrong' }), s = btn('Send', 'ps-b', () => OS.chatRpc('gry_ca_report', { p_id: g.id, p_reason: i.value }).then(() => { detail(g); say('Reported. Thank you, fren.'); }, fail)); t.appendChild(i); t.appendChild(s); i.focus(); }); };

      // ---------- playing: our frame, the creator's server, the creator's controls ----------
      let tick = 0;
      const known = () => (keep('pepstation-ok') || '').split(','), play = (g, tools) => {
        if (!HOSTS.test(g.url)) { say('This game cannot be opened: its link is not on the list of safe hosts.', true); return; }
        // not ours: said before the first start of every game, not once and forgotten
        if (g.status === 'live' && !tools && !known().includes(String(g.id))) { detail(g); sheet(g, 'This game is not ours', t => {
          t.appendChild(el('p', '', g.title + ' was made by ' + g.nick + ' and runs on ' + hostOf(g) + '. Pepecoin Hub only shows it in a frame. We do not control it, and we are not responsible for what it does or asks for.'));
          t.appendChild(el('p', 'ps-note', 'A game never needs your wallet, seed phrase, password or PEP. If it asks, it is a scam: close it and press Report.'));
          const go = key('A', 'I understand, play', () => { keep('pepstation-ok', known().concat(g.id).slice(-200).join(',')); play(g); }); t.appendChild(go); setTimeout(() => go.focus(), 0); }); return; }
        clearInterval(tick); ret = S.view === 'send' ? 'send' : 'game'; cur = g; snd.ok(); const live = g.status === 'live'; if (live && !openedNow[g.id]) { openedNow[g.id] = Date.now(); OS.chatRpc('gry_ca_open', { p_id: g.id }).then(() => { if (D.phase !== 'vote') g.played = true; }, () => {}); }
        $('.ps-bar b').textContent = g.title; $('.ps-bar i').textContent = 'on ' + hostOf(g); con.querySelectorAll('.ps-bar > :not(span)').forEach(x => x.remove()); const bar = $('.ps-bar');
        if (live && g.contest && D.phase === 'vote' && !g.mine) { const v = btn('', 'ps-b ps-vote', () => vote(g, paint)), paint = () => { const left = g.played ? 0 : Math.ceil((openedNow[g.id] + 62000 - Date.now()) / 1000); if (left <= 0) { g.played = true; clearInterval(tick); } v.textContent = g.voted ? '✓ Your vote is in' : left > 0 ? 'Vote in ' + left + ' s' : 'Vote for it'; v.disabled = !g.voted && left > 0; v.setAttribute('aria-pressed', String(!!g.voted)); }; tick = setInterval(paint, 1000); paint(); bar.appendChild(v); }
        const lk = live ? likeBtn(g) : null; if (lk) bar.appendChild(lk);
        const tab = OS.el('a', { class: 'ps-b ps-tab', href: g.url, target: '_blank', rel: 'noopener noreferrer nofollow ugc' }); tab.textContent = 'New tab ↗'; bar.appendChild(tab); bar.appendChild(fsBtn()); bar.appendChild(btn('Close', 'ps-b ps-close', () => { snd.back(); clearInterval(tick); if (ret === 'send') { show('send'); S.game = formGame; } else if (tools) { shelf(); desk(); } else detail(g); }));
        const hb = $('.ps-hostbar'); hb.textContent = ''; hb.hidden = !tools; const fr = OS.el('iframe', { class: 'ca-frame', sandbox: SANDBOX, allow: ALLOW, title: g.title, referrerpolicy: 'no-referrer-when-downgrade' }); if (tools) tools(hb);
        if (g.r) fr.style.setProperty('--r', g.r); fr.classList.toggle('ps-any', !g.r); show('play'); fr.src = g.url; $('.ps-field').appendChild(fr); fr.addEventListener('load', () => { try { fr.focus(); } catch (e) {} }, { once: true });
      };

      // ---------- send a game: words and a link, never a file ----------
      const claim = d => { const c = codes(); if (!d.discord || !c.length) return d;   // sent as a guest, back as a Discord fren
        return OS.chatRpc('gry_ca_claim', { p_codes: c }).then(m => { if (!m.full) codes([]); if (m.full) say('You have two games already, so the one you sent as a guest stays where it is.', true); else if (m.moved) say('Your game is on your Discord name now.'); return m.moved ? OS.chatRpc('gry_ca_list', {}) : d; }).catch(() => d); };
      const load = () => OS.freshSession().then(() => OS.chatRpc('gry_ca_list', {})).then(claim).then(d => { if (!d || !d.phase) throw new Error('no list'); return facts().then(b => { d.items.concat(d.mine, d.queue).forEach(g => { const f = b[g.id]; if (f) { g.r = f.r; g.pic = /^[0-9]+-[0-9a-f]+\.jpg$/.test(f.pic || '') ? f.pic : ''; } }); D = d; if (station) station.D = d; failed = false; return d; }); });
      const reload = () => load().then(d => { if (S.view === 'shelf') fill(); if (OS.apps['ca-desk']) desk(true); return d; });
      const logOn = () => { if (wide) goWide(false); OS.logOn(); };
      const send = more => {
        const t = $('.ps-send .ps-txt'); t.textContent = ''; formGame = null; const mine = D.mine;
        mine.forEach(g => { dress(g); if (!formGame) formGame = g; const b = el('div', 'ps-mine is-' + g.status); b.appendChild(el('h3', '', g.title)); b.appendChild(el('p', '', { live: 'Live on PEPSTATION.', pending: 'Waiting for a check. We play every game before it goes live.', changes: 'Needs a small fix.', off: 'Switched off for now.', rejected: 'Not this time.' }[g.status])); if (g.note) b.appendChild(el('p', 'ps-note', 'The host: ' + g.note)); if (g.guest && g.status !== 'rejected') b.appendChild(el('p', 'ps-note', 'Sent as a guest. Log on with Discord by ' + lastDay(D.vote_to) + ', or it cannot win a prize. The game stays yours. Until then come back in this browser to see the answer.'));
          const r = el('div', 'ps-acts'); r.appendChild(btn('Try it here', 'ps-b', () => play(g))); if (g.status === 'pending' || g.status === 'changes') r.appendChild(btn('Change it', 'ps-b', () => { t.textContent = ''; form(t, g); }));
          if (g.status !== 'rejected') { const w = btn('Take it back', 'ps-b', () => { if (!w.dataset.sure) { w.dataset.sure = '1'; w.textContent = g.status === 'live' ? 'Really? It leaves the contest' : 'Really take it back?'; return; } OS.chatRpc('gry_ca_withdraw', { p_id: g.id }).then(load).then(() => send()).catch(fail); }); r.appendChild(w); } b.appendChild(r); t.appendChild(b); });
        if (mine.some(g => g.guest && g.status !== 'rejected')) t.appendChild(key('A', 'Log on with Discord', logOn));
        if (room(D) && D.phase !== 'open' && !D.owner) t.appendChild(el('p', '', D.phase === 'soon' ? 'Submissions open on ' + firstDay(D.submit_from) + ', 00:00 UTC.' : 'Submissions are closed.'));
        else if (room(D) && active(D) && more !== true) t.appendChild(btn('Add another game', 'ps-b', () => send(true)));
        else if (room(D)) { if (active(D)) t.textContent = ''; form(t, null); }
        if (!t.querySelector('form')) t.appendChild(key('B', 'Back', () => back())); show('send'); S.game = formGame || dress({ id: 3, title: 'Your game', nick: 'you', shape: 'case' }); S.drag = [0, 0];
      };
      const form = (t, g) => {
        const f = el('form', 'ps-form'); f.innerHTML = '<h2>' + (g ? 'Change your game' : 'Your game here') + '</h2><p>Your game stays on your server. We need the link and a few words, no files.</p>' +
          '<label>Link to the game<input class="ps-in" name="url" maxlength="600" required inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://"></label>' +
          '<p class="ps-how">No link yet? <a target="_blank" rel="noopener">Make a game and host it for free</a></p><details><summary>Which link do I paste?</summary><p><b>itch.io:</b> Edit game → Distribute → Embed game. Paste that code, or the link that starts with <code>https://itch.io/embed-upload/</code>. The normal game page does not work inside other sites.</p><p><b>Cloudflare, GitHub Pages, Netlify, Vercel:</b> the address where the game starts, for example <code>https://fren.github.io/my-game/</code></p><p><b>Your own domain?</b> Write a letter in Frog Mail first and we will add it.</p></details>' +
          (D.discord ? '' : '<label>Your name<input class="ps-in" name="nick" maxlength="20" minlength="2" required autocomplete="nickname" placeholder="How should we sign the game?"></label><p class="ps-dim ps-guest">You send it as a guest. That is fine, just log on with Discord by ' + lastDay(D.vote_to) + ', or the game cannot win a prize. <button type="button" class="ps-b">Log on now</button></p>') +
          '<label>Name of the game<input class="ps-in" name="title" maxlength="40" required autocomplete="off" placeholder="Lily Pad Tycoon"></label><label>One line about it<input class="ps-in" name="pitch" maxlength="140" required autocomplete="off" placeholder="What do you do in it?"></label>' +
          '<fieldset><legend>Shape on the shelf</legend><div class="ps-acts">' + Object.keys(SHAPES).map(k => '<button type="button" class="ps-b" data-s="' + k + '">' + SHAPES[k] + '</button>').join('') + '</div></fieldset>' +
          '<label>Your PEP address, for tips and prizes <i>(optional, everybody sees it)</i><input class="ps-in" name="address" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="P…"><small class="ps-dim">Frens can tip you for your game. Haze Wallet works best here, any other PEP wallet is fine too.</small></label>' +
          '<label class="ps-ck"><input type="checkbox" name="mobile"> <span>It works on phones too</span></label><label class="ps-ck"><input type="checkbox" name="ai"> <span>I used AI to make it (fine, just say so)</span></label>' +
          '<label class="ps-ck"><input type="checkbox" name="rules" required> <span>It is my own game, I may use everything in it, it asks for no wallets, logins or money, I alone answer for what it does, it stays online until at least 28 February 2027, and I accept the <a target="_blank" rel="noopener">rules</a>.</span></label><p class="ps-dim">No pictures needed. Our robot opens your game, takes one and fits the window by itself.</p><div class="ps-acts"></div>';
        f.querySelector('.ps-ck a').href = OS.BASE + 'pepstation/'; f.querySelector('.ps-how a').href = 'https://pepecoinhub.com/pepstation/make/'; const lg = f.querySelector('.ps-guest button'); if (lg) lg.addEventListener('click', logOn); const E = f.elements, d = formGame = { id: g ? g.id : 3, title: g ? g.title : '', nick: g ? g.nick : 'you', shape: g ? g.shape : 'case', c: COLOURS[g ? g.id % 9 : 3] };
        if (g) { ['title', 'url', 'pitch', 'address'].forEach(k => { E[k].value = g[k] || ''; }); E.mobile.checked = g.mobile; E.ai.checked = g.ai; } if (E.nick) E.nick.value = g ? g.nick : keep('pepstation-nick') || '';
        const look = () => { d.s = d.shape; if (stage) d.tex = stage.texOf(cover(E.title.value, 'you', d.c)); f.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.s === d.shape))); }; look();
        E.title.addEventListener('input', look); f.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { d.shape = b.dataset.s; snd.move(); look(); })); E.url.addEventListener('change', () => { E.url.value = cleanLink(E.url.value); });
        const acts = f.lastElementChild, go = key('A', 'Send it', () => {}); go.type = 'submit';
        acts.appendChild(btn('Test it here', 'ps-b ps-test', () => { const u = cleanLink(E.url.value); if (!HOSTS.test(u)) { say('Paste the link first. For itch.io it starts with https://itch.io/embed-upload/', true); return; } say(''); play({ id: 'test', title: E.title.value || 'Test', nick: 'you', url: u, status: 'test' }); })); acts.appendChild(go); acts.appendChild(key('B', 'Back', () => { if (g) send(); else back(); }));
        f.addEventListener('submit', ev => { ev.preventDefault(); go.disabled = true; say('Checking your address…'); const addr = E.address.value.trim(), p = { title: E.title.value, url: cleanLink(E.url.value), pitch: E.pitch.value, address: addr, shape: d.shape, mobile: E.mobile.checked, ai: E.ai.checked, rules: E.rules.checked }; if (g) p.id = g.id; if (E.nick) { p.nick = E.nick.value.trim(); keep('pepstation-nick', p.nick); }
          (addr ? OS.addrVerdict(addr).catch(() => null) : Promise.resolve(null)).then(v => { if (v && v[0] !== 'ok') throw new Error(v[1] + ' ' + v[2]); return OS.freshSession(); }).then(s => { if (s) return; if (wide) goWide(false); say('One quick bot check…'); return OS.guestSignIn(); })
            .then(() => { say('Sending…'); return OS.chatRpc('gry_ca_submit', { p: p }); }).then(a => { if (a && a.claim) codes(codes().concat(a.claim).slice(-10)); }).then(load).then(() => { snd.ok(); send(); $('.ps-send').scrollTop = 0; say('Got it! We play every game before it goes live. ' + (D.discord ? 'You get a message with the answer.' : 'Come back here to see the answer.')); }).catch(e => { go.disabled = false; fail(e); }); });
        t.appendChild(f);
      };

      // ---------- keys and pad: only in our own menu, a running game owns them ----------
      const back = () => { if (S.view === 'play') return; snd.back(); if (S.view === 'game' || S.view === 'send') shelf(); else A.close(); };
      const step = (dx, dy) => { const n = getComputedStyle($('.ps-grid')).gridTemplateColumns.split(' ').length, c = S.cells[S.sel + dx + dy * n]; if (c) c.focus(); };
      con.addEventListener('keydown', e => { if (S.view === 'play') return; const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.key === 'Escape' && !native() || e.key === 'Backspace' && !typing) { e.preventDefault(); e.stopPropagation(); back(); } else if (d && S.view === 'shelf' && !typing) { e.preventDefault(); step(...d); } });
      let held = ''; const pad = setInterval(() => { if (S.view === 'play' || document.hidden || !A.host.contains(document.activeElement)) return; let g = null; try { g = [...navigator.getGamepads()].find(Boolean); } catch (e) {} if (!g) return; const b = i => g.buttons[i] && g.buttons[i].pressed, k = b(0) ? 'a' : b(1) ? 'b' : b(14) || g.axes[0] < -.6 ? 'l' : b(15) || g.axes[0] > .6 ? 'r' : b(12) || g.axes[1] < -.6 ? 'u' : b(13) || g.axes[1] > .6 ? 'd' : ''; if (k === held) return; held = k; if (k === 'b') back(); else if (k === 'a') document.activeElement.click(); else if (k && S.view === 'shelf') step(...{ l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[k]); }, 60);
      con.querySelectorAll('.ps-stage').forEach(s => { let p = null; s.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; s.setPointerCapture(e.pointerId); }); s.addEventListener('pointermove', e => { if (!p) return; S.drag = [Math.max(-.7, Math.min(.7, S.drag[0] + (e.clientY - p[1]) * .008)), S.drag[1] + (e.clientX - p[0]) * .012]; p = [e.clientX, e.clientY]; }); ['pointerup', 'pointercancel'].forEach(n => s.addEventListener(n, () => { p = null; })); });

      // ---------- on ----------
      const arrive = () => { const w = waiting; waiting = ''; shelf(); if (!D) return; if (w === 'send') send(); else if (w === 'desk') desk(); else if (/^[0-9]+$/.test(w)) { const g = L.find(x => String(x.id) === w); if (g) { pick(L.indexOf(g), true); detail(g); } else say('That game is not on the shelf any more.'); } };
      const start = f => { clearTimeout(bootT); if (f) goWide(true); if (waiting || calm) { show('boot'); ready.then(arrive); return; } show('boot'); $('.ps-boot').focus(); snd.boot(); bootT = setTimeout(() => ready.then(() => { if (alive && S.view === 'boot') arrive(); }), 5000); };
      $('.ps-boot').addEventListener('click', () => { clearTimeout(bootT); ready.then(arrive); });
      station = { D: null, reload, play, say, go: w => { waiting = w; if (D && w) arrive(); }, wide: () => wide, narrow: () => { if (wide) goWide(false); } };
      const fonts = document.fonts ? Promise.all([document.fonts.load('600 40px Oxanium'), document.fonts.load('300 40px Oxanium')]).catch(() => {}) : Promise.resolve();
      const ready = Promise.all([load().catch(() => { failed = true; }), Promise.race([fonts, new Promise(r => setTimeout(r, 2500))])]);
      A.stop = () => { alive = false; station = null; clearInterval(pad); clearInterval(tick); clearTimeout(bootT); removeEventListener('resize', onSize); document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs); if (native()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (stage) stage.end(); };
      const pref = keep('pepstation-full'), set = f => { keep('pepstation-full', f ? '1' : '0'); start(f); };
      if (pref === null && !want) { const a = $('.ps-ask .ps-acts'); a.appendChild(key('A', 'Full screen', () => set(true))); a.appendChild(key('B', 'Stay in the window', () => set(false))); show('ask'); a.firstChild.focus(); } else start(pref === '1' && !want);
      if (stage) requestAnimationFrame(loop);
    }, 1080);
  }

  // ---------- the desk: owner, moderators, jury. A plain PondOS window, and tools over a game that waits ----------
  function desk(quiet) {
    if (!station || !station.D) return; const old = OS.apps['ca-desk'], D = station.D; if (!old) station.narrow();
    const A = old || OS.openApp('ca-desk', 'PEPSTATION: ' + (D.owner ? 'Host desk' : D.juror ? 'Jury desk' : 'Waiting games'), 'pep-console', function () {}, 620), body = A.body; if (old && !quiet) OS.openApp('ca-desk'); body.classList.add('ca-body'); body.textContent = '';
    const say = el('p', 'ca-say'); say.setAttribute('role', 'status'); const fail = e => { say.textContent = e.message; say.classList.add('bad'); }, load = () => station ? station.reload() : null, ab = (label, cls, fn) => btn(label, 'app-btn ' + (cls || ''), fn), row = () => el('div', 'ca-row');
    const note = (li, label, action, g) => { const o = li.querySelector('.ca-notebox'); if (o) o.remove(); const w = el('div', 'ca-notebox'), i = OS.el('textarea', { class: 'ac-in', rows: '2', maxlength: '300', 'aria-label': label, placeholder: label }); w.appendChild(i); w.appendChild(ab('Send the note', 'go', () => host(action, g.id, i.value).then(load).catch(fail))); li.appendChild(w); i.focus(); };
    const tools = g => hb => {   // over the running game: one click says yes, the robot does the rest
      const m = el('span', 'ps-dim', g.status === 'pending' ? 'Looks good? The picture comes by itself.' : 'Host view.');
      if (g.status === 'pending') { const ok = btn('✓ Approve', 'ps-b ps-yes', () => { if (!ok.dataset.sure) { ok.dataset.sure = '1'; ok.textContent = '✓ Yes, make it public'; m.textContent = 'It goes on the shelf for everybody at once.'; setTimeout(() => { if (ok.isConnected && !ok.disabled) { delete ok.dataset.sure; ok.textContent = '✓ Approve'; } }, 6000); return; } ok.disabled = true; host('approve', g.id).then(() => { g.status = 'live'; m.textContent = g.title + ' is live. The robot takes its picture later.'; return load(); }).catch(e => { ok.disabled = false; m.textContent = e.message; }); }); hb.appendChild(ok); } hb.appendChild(m);
    };
    const line = (g, txt) => { const li = el('li'); li.appendChild(el('b', '', g.title)); li.appendChild(el('span', 'ca-nick', ' by ' + g.nick + (g.guest ? ' · guest, no Discord yet' : '') + (g.contest ? '' : ' · outside the contest'))); if (txt) li.appendChild(el('p', 'ca-pitch', txt)); return li; };
    body.appendChild(say); body.appendChild(el('h3', 'ca-h', 'Waiting for a check')); const ul = el('ul', 'ca-rows');
    D.queue.forEach(g => { const li = line(g, g.pitch); li.appendChild(el('p', 'ca-url', g.url)); if (g.status !== 'pending') li.appendChild(el('p', 'ca-pitch', (g.status === 'off' ? 'Switched off. ' : 'Sent back: ') + (g.note || ''))); if (g.reports && g.reports.length) li.appendChild(el('p', 'ca-rep', '⚠ Reported: ' + g.reports.join(' | '))); const r = row(); r.appendChild(ab(D.owner ? '▶ Play and check' : '▶ Play', 'go', () => { A.close(); station.play(g, D.owner ? tools(g) : () => {}); }));
      if (D.owner) { if (g.status === 'pending') r.appendChild(ab('Send back', '', () => note(li, 'What should they fix?', 'changes', g))); if (g.status === 'off') r.appendChild(ab('Switch on again', '', () => host('on', g.id).then(load).catch(fail))); else r.appendChild(ab('Reject', '', () => note(li, 'Why not? Be kind.', 'reject', g))); } li.appendChild(r); ul.appendChild(li); });
    body.appendChild(D.queue.length ? ul : el('p', 'bin-tip', 'Nothing is waiting. Good job.'));
    if (D.items.length) { body.appendChild(el('h3', 'ca-h', 'Live games')); const ol = el('ul', 'ca-rows'); body.appendChild(ol); D.items.forEach(g => {
      const li = line(g, D.owner ? '+' + g.likes + ' likes · contest votes ' + g.votes + (g.guest_votes ? ' + ' + g.guest_votes + ' guests' : '') + (g.same_net ? ' (⚠ ' + g.same_net + ' share a network)' : '') + ' · jury ' + (g.jury_n ? g.jury_avg + ' from ' + g.jury_n : 'no scores') + ' · opened ' + g.opens + '×' + (g.award ? ' · award: ' + g.award : '') : ''); if (g.reports && g.reports.length) li.appendChild(el('p', 'ca-rep', '⚠ Reported: ' + g.reports.join(' | ')));
      if (D.juror && g.contest && D.phase !== 'done') { const s = el('div', 'ca-score'); s.appendChild(el('b', '', 'Your score')); for (let n = 1; n <= 10; n++) { const b = ab(String(n), '', () => OS.chatRpc('gry_ca_score', { p_id: g.id, p_score: n }).then(load).catch(fail)); b.setAttribute('aria-pressed', String(g.my_score === n)); s.appendChild(b); } li.appendChild(s); }
      const r = row(); r.appendChild(ab('▶ Play', '', () => { A.close(); station.play(g, D.owner ? tools(g) : () => {}); })); if (D.owner || D.mod) { const off = ab('Switch off', '', () => { if (!off.dataset.sure) { off.dataset.sure = '1'; off.textContent = 'Really switch it off?'; return; } host('off', g.id).then(load).catch(fail); }); r.appendChild(off); }
      if (D.owner && g.contest && (D.phase === 'count' || D.phase === 'done')) { const has = x => g.award === x || g.award === 'both', flip = x => { const o = x === 'jury' ? 'community' : 'jury'; return has(x) ? (has(o) ? o : '') : (has(o) ? 'both' : x); }; [['jury', '🏆 Jury Pick'], ['community', '💚 Community Choice']].forEach(a => { const b = ab(a[1], '', () => host('award', g.id, flip(a[0])).then(load).catch(fail)); b.setAttribute('aria-pressed', String(has(a[0]))); r.appendChild(b); }); } li.appendChild(r); ol.appendChild(li); }); }
    if (!D.owner) return; body.appendChild(el('h3', 'ca-h', 'Jury')); const w = row(), i = OS.el('input', { class: 'ac-in', maxlength: '40', placeholder: 'PondOS nick (a Discord fren)', 'aria-label': 'Nick of the juror' }); w.appendChild(i); w.appendChild(ab('Add', '', () => host('juror_add', null, i.value).then(load).catch(fail))); body.appendChild(w); const l = row(); D.jury.forEach(n => l.appendChild(ab(n + ' ✕', '', () => host('juror_del', null, n).then(load).catch(fail)))); body.appendChild(D.jury.length ? l : el('p', 'bin-tip', 'No jurors yet. They get a "Jury desk" button here and give every game 1 to 10.'));
    if (D.phase === 'count') { const pub = ab('Publish the results', 'go', () => { if (!pub.dataset.sure) { pub.dataset.sure = '1'; pub.textContent = 'Sure? Everybody will see votes and winners.'; return; } host('results').then(load).catch(fail); }), pr = row(); pr.appendChild(pub); body.appendChild(pr); }
  }
  return communityArcade; })();
    return { communityArcade: communityArcade };
  };
})();
