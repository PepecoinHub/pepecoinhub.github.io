import {paintBox,paintConsole,paintTree} from './parcel.mjs?v=20261227nye';
// The present grants no account privileges. It is an animated shortcut to the same unlisted game.
const remembered=new Set();
// season: 'pepmas' (the tree stands, Santa hat), 'nye' (no tree, party hat, violet paper) or '' (just the console).
// opened: a promise of the server's answer (this frog's present was opened, on any device). onOpen: first unwrap only.
export function attachGift(frame,{owner,lifeId,season='pepmas',preview=false,launch,valid=()=>true,opened:known=null,onOpen=null}={}){
 const room=frame.querySelector('.pgr');
 if(!room||!owner||!lifeId||room.querySelector('.ps-present'))return;
 const key='pond98.pepmas26.'+owner+'.'+lifeId;
 if(season==='pepmas'){
  const tree=document.createElement('div');tree.className='ps-tree';tree.setAttribute('aria-hidden','true');
  paintTree(tree);room.append(tree)
 }
 const prize=document.createElement('button');prize.className='ps-present';prize.type='button';
 prize.innerHTML='<span class="ps-box"></span><span class="ps-boy"></span>';
 paintBox(prize.firstElementChild,season);paintConsole(prize.lastElementChild,season);
 function opened(){
  prize.classList.add('ps-open');prize.title='Play PEP Boy 98';prize.setAttribute('aria-label',prize.title)
 }
 prize.title=season==='pepmas'?'Open your Pepmas present':'Open your present';prize.setAttribute('aria-label',prize.title);
 if(!preview){
  try{if(localStorage.getItem(key)==='yes')remembered.add(key)}catch{}
  if(remembered.has(key))opened();
  else if(known)Promise.resolve(known).then(v=>{if(v&&prize.isConnected){remembered.add(key);opened()}},()=>{})
 }
 room.append(prize);
 const play=()=>{if(!valid())return;if(launch)launch();else location.assign('/pepboy/')};
 prize.addEventListener('click',()=>{
  if(!valid())return;
  if(prize.classList.contains('ps-open')&&!preview){play();return}
  if(!preview){
   remembered.add(key);
   try{localStorage.setItem(key,'yes')}catch{}
   opened();
   if(onOpen)onOpen()
  }
  const dialog=document.createElement('dialog');dialog.className='ps-unpack';
  dialog.setAttribute('aria-label',season==='pepmas'?'A Pepmas present for your frog':'A present for your frog');
  dialog.innerHTML='<div class="ps-bar">PEPMAS.EXE<button type="button" class="ps-close" aria-label="Close">×</button></div>'+
   '<div class="ps-stage" aria-hidden="true"><div class="ps-prize"></div><div class="ps-box"></div></div>'+
   '<h2>A PEP Boy 98!</h2><p>PEPmas Edition<br>“Batteries included. Sleep sold separately.”</p>'+
   '<button class="ps-play" type="button">PLAY NOW</button><button type="button" class="ps-replay">OPEN AGAIN</button>';
  const stage=dialog.querySelector('.ps-stage');
  paintBox(stage.querySelector('.ps-box'),season);
  for(let i=0;i<24;i++){
   const dot=document.createElement('i'),a=i*2.4;
   dot.style.setProperty('--x',Math.round(Math.cos(a)*143)+'px');
   dot.style.setProperty('--y',Math.round(-39+Math.sin(a)*106)+'px');
   dot.style.backgroundColor=['#ffda65','#a2ff78','#83efff','#ff677b'][i%4];
   stage.append(dot)
  }
  dialog.querySelector('.ps-close').onclick=()=>dialog.close();
  dialog.querySelector('.ps-play').onclick=()=>{dialog.close();play()};
  dialog.querySelector('.ps-replay').onclick=()=>{const scene=dialog.querySelector('.ps-stage');const next=scene.cloneNode(true);paintBox(next.querySelector('.ps-box'),season);scene.replaceWith(next)};
  dialog.onclose=()=>{dialog.remove();if(prize.isConnected)prize.focus()};
  document.body.append(dialog);dialog.showModal()
 });
 return prize
}
