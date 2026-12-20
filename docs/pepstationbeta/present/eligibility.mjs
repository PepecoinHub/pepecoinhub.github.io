// Inspect the existing identity and ask the same owner-scoped RPCs as the room.
// No guest creation, adoption, care, room initialization, writes or polling.
export async function getPreview(client,hasDiscord,LiveGame){
 const session=(await client.auth.getSession()).data?.session;
 if(!session?.user||session.user.is_anonymous)return null;
 const {data,error}=await client.auth.getUser();
 if(error||!hasDiscord(data?.user)||session.user.id!==data.user.id)return null;
 const owner=data.user.id;
 const game=new LiveGame({rpc:async name=>{
  if(!['gry_pepegochi_state','gry_pepegochi_room_state'].includes(name))throw Error('Read only');
  const response=await client.rpc(name,{});
  if(response.error)throw response.error;
  return response.data
 }});
 const state=await game.call('gry_pepegochi_state');
 if(!state.ok)throw Error('No room access');
 const view=game.view(),lifeId=game.last?.pet?.life_id;
 if(view.mode!=='pet'||!lifeId||view.pet.status==='departed')return {owner,pet:null};
 await game.roomCall('gry_pepegochi_room_state');
 if(owner!==(await client.auth.getSession()).data?.session?.user?.id)return null;
 return {pet:view.pet,owner,lifeId,placements:game.placements()}
}
