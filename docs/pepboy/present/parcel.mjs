// Fixed pixel grid. The bow and lid fly off as one piece while the box stays on the floor.
const palette={
 k:'#261720',b:'#522128',s:'#77222b',a:'#982534',r:'#bd3039',R:'#de4942',p:'#f57a54',P:'#ffb479',
 d:'#713618',o:'#af5b1d',g:'#e49024',y:'#ffcb47',Y:'#ffe583',w:'#fffbcd',t:'#f8c588',v:'#674224',
 G:'#194c39',l:'#499160',m:'#aad676',z:'#1e152377'
};
// Frog Year's Eve: the same parcel in violet paper, the gold ribbon stays (a present nobody has opened yet)
const violet={b:'#24104f',s:'#3a1a75',a:'#4d2596',r:'#5f30b4',R:'#7a46d6',p:'#a98af2',P:'#dcc8ff'};
function surface(root,cls,width,height,colors=palette){
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;canvas.className=cls;canvas.setAttribute('aria-hidden','true');
 root.append(canvas);
 const c=canvas.getContext('2d');
 function rect(x,y,w,h,tone){c.fillStyle=colors[tone]||tone;c.fillRect(x,y,w,h)}
 function rows(x,y,lines,mirror=false){
  lines.forEach((s,j)=>{for(let i=0;i<s.length;i++)if(s[i]!=='.')rect(x+(mirror?-i:i),y+j,1,1,s[i])})
 }
 return {rect,rows}
}
export function paintBox(root,season=''){
 root.replaceChildren();
 const tones=season==='nye'?{...palette,...violet}:palette;
 const {rect:r,rows}=surface(root,'ps-paper',44,40,tones);
 r(5,36,35,3,'z');r(9,39,26,1,'z');
 // Front, dark side panel and a glimpse inside the open parcel.
 r(4,17,36,19,'k');r(6,35,32,2,'k');r(6,15,32,4,'k');
 r(6,17,32,17,'s');r(6,21,26,13,'r');r(7,22,22,9,'R');r(7,23,1,9,'p');
 r(32,19,1,15,'b');r(33,22,5,9,'a');r(37,22,1,10,'s');r(6,33,26,1,'a');
 r(7,16,30,4,'d');r(8,17,28,2,'k');r(6,20,32,1,'b');r(7,21,24,1,'a');
 for(const [x,w,c] of [[15,9,'d'],[16,7,'g'],[17,4,'y'],[17,1,'Y'],[22,1,'o']])r(x,21,w,14,c);
 r(16,21,7,2,'o');r(17,23,4,1,'Y');r(16,33,6,1,'g');
 for(const x of [11,27])rows(x-2,24,['..p..','..P..','ptwtp','..P..','..p..']);
 for(const x of [8,14,25,30,35])r(x,30+(x%2),1,1,x>32?'R':'p');
 // Pixelated lid, piping and vertical ribbon.
 const {rect:l,rows:ink}=surface(root,'ps-lid',44,40,tones);
 l(2,14,40,8,'k');l(4,12,36,3,'k');l(6,11,32,2,'k');
 l(4,15,36,5,'s');l(4,15,29,4,'R');l(4,15,29,1,'p');l(5,14,29,1,'P');
 l(6,13,31,1,'p');l(33,15,6,3,'r');l(39,14,1,5,'a');
 for(const [x,w,c] of [[14,11,'b'],[15,9,'g'],[16,6,'y'],[17,3,'Y'],[23,1,'o']])l(x,14,w,6,c);
 l(16,14,6,1,'w');l(16,19,7,1,'g');
 const loop=['...kkkkkk.....','..kdgyyygkk...','.koyYwwYyggk..','koyYygogygyyk.','kgygdkkkooyyyk','kygok..kkdoyyk','kygdk....kogyY','kgygokkkkdogyy','.kgyyyygggoyyg','..kdggggoodogg','...kkkkkkkkkkk'];
 ink(5,2,loop);ink(36,2,loop,true);
 ink(10,11,['....kkgydk....','...kgyYok.....','..kgyYok......','.kgyYgdk......','kgyggdk.......','kggkdk........','kdkkk.........']);
 ink(30,11,['....kkgydk....','...kgyYok.....','..kgyYok......','.kgyYgdk......','kgyggdk.......','kggkdk........','kdkkk.........'],true);
 ink(16,7,['..kkkkk..','.kgyYYyk.','kgywwyygk','kgyYYggok','kdggggodk','.kdooddk.','..kkkkk..']);
 // A sprig of holly on the right corner.
 ink(27,10,['......kk.','..kk.kmk.','.kmGklGk.','..klGkk..','kkkGkkk..','kplkprk..','.kkkrsk..','....kk...'])
}

// Layered fir silhouette with a warm left edge, drooping tips and bead garlands.
export function paintTree(root){
 const {rect:r,rows}=surface(root,'ps-fir',56,76);
 const pine=['#101e20','#123328','#145044','#1d6848','#308351','#549a51','#86b945'];
 r(8,72,41,3,'z');r(13,75,31,1,'z');
 r(19,63,18,11,'k');r(20,65,16,8,'d');r(21,66,10,6,'o');r(22,67,2,5,'g');
 for(const [top,h,w] of [[35,33,27],[24,29,23],[16,23,18],[8,19,13]]){
  for(let y=0;y<h;y++){
   const span=Math.round(w*y/h);
   for(let x=-span;x<=span;x++){
    const u=Math.abs(x),a=(u*3+y*2+top)%11,edge=span-u;
    const tail=h-y-Math.floor((w-u)*.21)-((u+2)%7<3?0:2);
    if(tail<1)continue;
    const dark=edge<2||tail<3;
    const tone=dark?0:Math.min(6,Math.max(1,(x<0?4:3)+(a<4?1:0)+(tail<6?1:0)-(y<h*.52?2:0)-(edge<4?1:0)));
    r(28+x,top+y,1,1,pine[tone])
   }
  }
 }
 for(const [y,w,s] of [[18,8,1],[29,13,-1],[42,18,1],[53,21,-1]]){
  for(let i=-w;i<=w;i++){
   const d=y+Math.round(4*(1-i*i/w/w)+s*i*.23);
   r(28+i,d+1,1,1,'d');r(28+i,d,1,1,i%4?'g':'Y')
  }
 }
 for(const [x,y,t] of [[26,16,0],[34,23,1],[18,26,2],[27,33,0],[38,36,2],[16,41,1],[31,46,2],[43,51,0],[11,55,0],[25,57,1],[36,61,1]]){
  const [sh,md,hi]=[['s','R','p'],['#174369','#308fa3','#8bece8'],['d','g','Y']][t];
  const ornament=['...d...','..kgk..','.kkkkk.','kkHHMkk','kHwHMsk','kHMMssk','kMMsssk','.ksssk.','..kkk..'];
  ornament.forEach((line,j)=>[...line].forEach((v,i)=>{if(v!=='.')r(x+i-3,y+j-4,1,1,({H:hi,M:md,s:sh})[v]||v)}))
 }
 rows(20,0,['.......kk.......','......kyyk......','......kYgk......','.....kYYygk.....','.....kYYygk.....','kkkkkYwwyygkkkkk','kgYYwwwwwyyyygok','.koYYwwwwyygook.','..koYYwwyygook..','...kgYwyyggok...','...kYYyygggok...','...kYyyggggok...','..kYygokkoggok..','..kygok..koook..','..kok......kok..','..kk........kk..'])
}

// The opened console, leaning against the dresser: room pixels, the room's warm light, a shadow on the floor.
// Every row above the floor is moved a little to the right, so it leans back instead of standing like a sticker.
export function paintConsole(root,season=''){
 const {rect}=surface(root,'ps-console',58,72);
 const H=66,lean=y=>Math.floor((H-y)/9),r=(x,y,w,h,k)=>{for(let j=0;j<h;j++)rect(4+x+lean(y+j),y+j,w,1,k)};
 rect(3,66,46,3,'#1a0d0866');rect(8,69,36,1,'#1a0d0844');rect(49,60,5,6,'#1a0d0844');
 const K='#1b1422';
 // the shell: outline, a dark right side, front
 r(1,10,41,56,K);r(0,12,43,52,K);r(39,12,3,51,'#6f6552');r(37,12,2,52,'#958a6f');
 r(1,12,36,52,'#d3c8a4');r(2,11,34,1,'#efe5c3');r(1,12,1,51,'#f4ebcd');r(2,12,34,1,'#efe5c3');
 r(1,62,38,2,'#a3977a');r(2,64,38,1,'#7d725b');r(1,16,36,1,'#b3a888');r(6,12,1,4,'#b3a888');r(32,12,1,4,'#b3a888');
 // the screen, on: a frog looks out of it
 r(4,19,30,23,K);r(5,19,28,22,'#3b3850');r(5,19,28,1,'#57536f');r(8,22,23,17,K);
 r(9,23,21,15,'#7fb23f');r(9,23,21,4,'#97cc50');r(9,36,21,2,'#5d8b35');
 r(14,26,5,2,'#2f4a28');r(20,26,5,2,'#2f4a28');r(12,28,15,7,'#2f4a28');r(13,27,13,9,'#2f4a28');r(13,28,13,6,'#b4df62');
 r(14,28,5,3,'#fbf6d2');r(20,28,6,3,'#fbf6d2');r(17,29,2,2,'#22301f');r(23,29,2,2,'#22301f');r(15,33,10,1,'#2f4a28');
 r(6,29,1,2,'#e8473c');r(6,28,1,1,'#7c2430');
 // pad, buttons, the little print and the speaker
 r(4,43,12,1,'#7a4aa8');r(17,43,7,1,'#a08f70');
 r(8,47,5,13,K);r(4,51,13,5,K);r(9,48,3,11,'#3a364c');r(5,52,11,3,'#3a364c');r(9,48,1,4,'#6d6885');r(5,52,4,1,'#6d6885');
 for(const [x,y] of [[20,52],[28,48]]){r(x,y+1,7,5,K);r(x+1,y,5,7,K);r(x+1,y+1,5,5,'#a32a4b');r(x+1,y+1,4,4,'#d9476a');r(x+1,y+1,2,1,'#ff9bab')}
 r(17,60,5,1,'#6f6552');r(24,60,5,1,'#6f6552');
 for(const x of [30,33])for(let i=0;i<4;i++)r(x+(i>>1),57+i,1,1,'#7d725b');
 if(season==='pepmas'){   // a Santa hat over the right corner
  r(23,8,18,5,K);r(24,3,14,6,K);r(27,1,9,3,K);r(36,4,6,5,K);r(25,4,12,5,'#c42f3b');r(28,2,7,3,'#e04a4c');r(26,4,3,2,'#f0705f');
  r(37,5,4,3,'#fff8e2');r(24,9,16,3,'#fff8e2');r(24,11,16,1,'#cfc3a8')
 }
 if(season==='nye'){      // a paper party hat, like the frog's
  for(let j=0;j<12;j++){const w=1+Math.round(j*.95),x=30-(w>>1);r(x-1,j+1,w+2,1,K);for(let i=0;i<w;i++)r(x+i,j+1,1,1,(i+j*2)%9<3?(i>w*.7?'#e0952a':'#ffcf4d'):i>w*.7?'#3a1a75':i<w*.25?'#9a6bf0':'#6a35c9')}
  r(28,0,5,2,'#ffcf4d');r(30,0,1,1,'#fff3b8');r(23,13,15,1,K)
 }
}
