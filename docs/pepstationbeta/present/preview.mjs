import {userHasDiscord} from '/games/js/backend.js?v=20261206nick';
import {LiveGame} from '/games/js/pepegochi-live-view.mjs?v=20261130shelf';
import {renderRoom} from '/games/js/pepegochi-room.mjs?v=20261205notes';
import {attachGift} from './gift.mjs?v=26pepboy';
import {getPreview} from './eligibility.mjs';
const note=document.getElementById('status'),box=document.getElementById('room');
let revision=0,current=null;
function reset(){
 ++revision;current=null;box.replaceChildren();note.textContent='Log on with Discord in PondOS, then return to this page and check again.';
}
async function check(){
 reset();const token=revision;
 note.textContent='Checking your room…';
 try{
  const result=await getPreview(client,userHasDiscord,LiveGame);
  if(token!==revision)return;
  if(!result){reset();return}
  if(!result.pet){note.textContent='You need a PepeGochi. Adopt an egg in PondOS, then check again.';return}
  const {pet,owner,lifeId,placements}=result;
  current=owner;
  const frame=renderRoom(document,{mode:'pet',status:pet.status,stage:pet.stage,needs:pet.needs,day:pet.day,...(placements?{placements}:{})});
  for(const image of frame.querySelectorAll("img[src]")){const path=image.getAttribute("src");if(path.startsWith("img/"))image.src="/games/"+path}
  box.replaceChildren(frame);
  attachGift(frame,{owner,lifeId,preview:true,valid:()=>revision===token&&owner===current});
  note.textContent='Tap the present under the tree. You can unwrap it again here without changing your room.'
 }catch{
  if(token===revision)note.textContent='We couldn’t verify your room. Open PondOS to check your sign-in, then try again.'
 }
}
document.getElementById('retry').onclick=check;
const config=window.PEP_GRY;
const client=window.supabase.createClient(config.supabaseUrl,config.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,flowType:'pkce'}});
client.auth.onAuthStateChange((event,session)=>{
 if(event==='SIGNED_OUT'||(current&&current!==session?.user?.id))reset()
});
window.addEventListener('pageshow',e=>{if(e.persisted)check()});
check();
