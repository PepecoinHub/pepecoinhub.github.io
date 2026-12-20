// Fixed pixel grid. The bow and lid fly off as one piece while the box stays on the floor.
const colors={
 k:'#261720',b:'#522128',s:'#77222b',a:'#982534',r:'#bd3039',R:'#de4942',p:'#f57a54',P:'#ffb479',
 d:'#713618',o:'#af5b1d',g:'#e49024',y:'#ffcb47',Y:'#ffe583',w:'#fffbcd',t:'#f8c588',v:'#674224',
 G:'#194c39',l:'#499160',m:'#aad676',z:'#1e152377'
};
function surface(root,cls,width,height){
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
export function paintBox(root){
 root.replaceChildren();
 const {rect:r,rows}=surface(root,'ps-paper',44,40);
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
 const {rect:l,rows:ink}=surface(root,'ps-lid',44,40);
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
