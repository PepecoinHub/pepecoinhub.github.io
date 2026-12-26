(()=>{
// Display-only local collection. No account data, rewards, RPC or external links.
const CartShelf=(()=>{
 const ids=[1,10000,10001,10002,10003],titles=['Classic 6 in 1','Brick Party','Firework Fren','The Morning After','Pepe Bros'],colors=['#64baa0','#f5b941','#6e82db','#e78468','#7fe469'];
 const key=id=>'pond98.collection.v1.'+id;
 const memory=new Set([1]);
 function has(id){try{return memory.has(id)||localStorage.getItem(key(id))==='1'}catch{return memory.has(id)}}
 function earn(id){if(!ids.includes(id)||has(id))return false;memory.add(id);try{localStorage.setItem(key(id),'1')}catch{}refresh();return true}
 function cart(g,x,y,i,owned=true){
  const k=colors[i],dark='#181632',p=(a,b,w,h,col)=>{g.fillStyle=col;g.fillRect(x+a,y+b,w,h)};
  if(!owned){p(0,2,24,25,'#142d31');p(1,3,22,23,'#264848');p(9,11,6,6,dark);p(10,12,4,4,'#759384');p(8,15,8,6,dark);p(11,17,2,2,'#759384');return}
  p(1,0,21,28,dark);p(0,2,24,26,dark);p(1,2,22,24,k);p(2,1,18,3,k);p(2,2,17,1,'#fff6bb');p(2,3,1,22,'#fff6bb');p(21,5,2,21,'#0004');p(2,25,20,2,'#20193488');
  for(let n=0;n<3;n++)p(5,3+n*2,13,1,'#17163588');
  p(3,9,18,14,dark);p(4,10,16,12,['#125659','#6a2456','#291f69','#754139','#164658'][i]);
  if(i<2||i===4){p(7,14,10,5,'#9bde59');for(let j of [7,13]){p(j,12,4,4,'#98dd66');p(j+1,13,2,2,'white');p(j+2,14,1,1,dark)}p(9,17,6,1,'#60342b');if(i)p(5,20,14,1,'#ffec7a')}
  if(i===2){for(let j=0;j<20;j++){let a=j*.63; p(11+Math.round(Math.cos(a)*(j>9?6:3)),15+Math.round(Math.sin(a)*(j>9?5:3)),2,1,j>9?'#ffcd72':'#fa7cab')}p(11,15,2,2,'#fffcc1')}
  if(i===3){p(7,14,8,6,'#ffedcb');p(15,15,3,4,'#ffedcb');p(15,16,2,2,dark);p(8,14,6,1,'#57332c');p(10,12,1,1,'white');p(12,11,1,2,'white')}
 }
 function paint(g,all=false){
  const p=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
  p(3,4,148,45,'#0e242582');p(0,0,148,44,'#1b1422');p(2,1,144,41,'#8b4b28');p(3,2,141,2,'#edac56');p(5,5,138,32,'#321f22');
  for(let j=0;j<5;j++){p(6+j*27,7,26,28,'#503029');p(32+j*27,6,1,30,'#9a552e');cart(g,7+j*27,8,j,all||has(ids[j]))}
  p(1,36,146,3,'#ec9c42');p(2,37,142,1,'#ffd57b');p(4,40,139,2,'#67301c');for(let x of [10,131])p(x,40,3,2,'#edbd5b')
 }
 function style(n,s){n.style.cssText=s;return n}
 function icon(i,owned){let a=document.createElement('canvas');a.width=24;a.height=28;cart(a.getContext('2d'),0,0,i,owned);return style(a,'width:48px;height:56px;image-rendering:pixelated')}
 let preview=false;
 function refresh(){document.querySelectorAll('canvas[data-ny-shelf]').forEach(a=>paint(a.getContext('2d'),preview))}
 function attach(art){
  if(!art||art.querySelector('[data-ny-shelf]'))return;
  let btn=style(document.createElement('button'),'position:absolute;left:34.8%;top:4.5%;width:23.75%;height:12.25%;background:none;border:0;padding:0;box-shadow:none;cursor:pointer;z-index:48;touch-action:manipulation;min-width:0;min-height:0');btn.type='button';btn.title='PEP Boy • Cartridge shelf';btn.setAttribute('aria-label','Open cartridge collection');
  let a=style(document.createElement('canvas'),'width:100%;height:100%;image-rendering:pixelated;display:block');a.dataset.nyShelf='';a.width=152;a.height=49;
  btn.append(a);art.append(btn);paint(a.getContext('2d'),preview);
  btn.onclick=e=>{e.stopPropagation();collection()};
 }
 function collection(){
  let d=style(document.createElement('dialog'),'box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:6px;border:3px outset #ddd;background:#cecfc8;color:#16152e;max-height:92dvh;overflow:auto;width:min(385px,94vw);font:14px Arial;z-index:500;box-shadow:4px 5px #1117');
  document.body.append(d);
  let head=style(document.createElement('div'),'background:linear-gradient(90deg,#103745,#147360);color:white;font-weight:bold;padding:9px');head.textContent='PEP BOY  /  '+ids.filter(has).length+' OF 5 COLLECTED';d.append(head);
  for(let j=0;j<5;j++){
   let row=style(document.createElement('div'),'display:flex;align-items:center;text-align:left;gap:14px;background:#fff9e8;border:2px inset white;padding:3px 7px;margin:3px 0;color:#171832');
   const owned=has(ids[j]);let t=document.createElement('div');t.innerHTML='<strong>'+titles[j]+'</strong><br><small>'+(owned?(j===4?'PondOS · Collected':j?'New Year 2027 · Collected':'Starter cartridge'):j===4?'Clear any stage to collect':'Finish a run with points to collect')+'</small>';
   row.append(icon(j,owned),t);d.append(row)
  }
  let back=style(document.createElement('button'),'padding:9px;min-height:36px;width:100%;cursor:pointer;color:black;background:#ccc;border:2px outset #eee;font:bold 14px Arial');back.textContent='Back to room';back.onclick=()=>d.close();d.append(back);d.onclose=()=>d.remove();d.showModal()
 }
 if(typeof document!=='undefined'){
  const root=document.getElementById('pgb-scene');
  // The shelf comes out by itself on 27 Dec 2026 (the visitor's calendar, like the PondOS season), also in an open room.
  // ?season=nye on PondOS previews it in that tab.
  let test='';try{test=sessionStorage.getItem('pondos-season')||''}catch{}
  const at=new Date(2026,11,27).getTime();let on=false;
  const scan=()=>attach(root.querySelector('.pgr-art'));
  const open=()=>{
   if(on||!root)return;
   if(test?test==='pepmas':Date.now()<at){if(!test)setTimeout(open,Math.min(at-Date.now()+500,3600000));return}
   on=true;addEventListener('storage',refresh);new MutationObserver(scan).observe(root,{childList:true,subtree:true});scan()
  };
  document.addEventListener('visibilitychange',open);open()
 }
 return {collection,attach,earn,has,paint,cart,refresh,showAll(value){preview=value;refresh()},count(){return ids.filter(has).length}}
})();

})();