// PH-HAZE-TEST: runs the real, current PondOS (/meme/) against the isolated test project and Haze Test.
// Nothing is copied: the live files are fetched and only their addresses are changed in memory, so this page always
// tests what players get. Every replacement is checked; if the live code changes shape, the page stops and says so.
const TEST_REF='jzkljrxhxxddkgchlhxs',LIVE_REF='azbwciqfbsdpwubznncg',LIVE_KEY='sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX';
const LIVE_HAZE="'https://hazewallet.com'",TEST_HAZE="'https://test.hazewallet.com'";
export const STORE='__phHazeTestStore';
export function swap(text,from,to,count){
  const found=text.split(from).length-1;
  if(count===undefined?found<1:found!==count)throw Error('PondOS changed: expected '+(count??'at least 1')+' × "'+String(from).slice(0,60)+'", found '+found+'.');
  return text.split(from).join(to);
}
// Only the addresses, the sign-in link and the storage change. origin: https://pepecoinhub.com
export function testMeme(text,{origin,key,src,tips}){
  text=swap(text,LIVE_REF,TEST_REF);text=swap(text,LIVE_KEY,key);
  text=swap(text,'document.currentScript.src',JSON.stringify(src),1);
  text=swap(text,"import('./","import('"+origin+'/meme/');
  text=text.split("import('/").join("import('"+origin+'/');
  text=text.replace(/import\(BASE \+ 'games\/js\/haze-tips\.mjs\?v=[^']*'\)/g,'import('+JSON.stringify(tips)+')');
  if(!text.includes('import('+JSON.stringify(tips)+')')||/import\(BASE \+/.test(text))throw Error('PondOS changed: the Haze module import was not found.');
  text=swap(text,"function signInHref() { return ","function signInHref() { return '/haze-test/pondos.html'; ",1);
  text=text.split('Object.keys(localStorage)').join('Object.keys(window.localStorage)');
  return '(function(localStorage){\n'+text+'\n})(window.'+STORE+');';
}
export function testHaze(text,{origin,name,imports={}}){
  text=text.replaceAll('win.localStorage','win.'+STORE).replaceAll('import.meta.url',JSON.stringify(origin+'/games/js/'+name));
  for(const [file,url]of Object.entries(imports)){
    const re=new RegExp("'\\./"+file.replaceAll('.','\\.')+"\\?v=[^']*'");if(!re.test(text))throw Error('PondOS changed: '+file+' import was not found.');
    text=text.replace(re,()=>JSON.stringify(url));
  }
  return name==='haze-tips.mjs'?swap(text,LIVE_HAZE,TEST_HAZE,1):text;
}
// The test page shares pepecoinhub.com with the live site. Its settings, tip queue and Quick Tips scope get their own
// names, so a test receipt never lands in the live queue. Sign-in keys already carry the project's own name.
export function testStorage(real){
  const name=k=>/^sb-/.test(k)?String(k):'phtest:'+k,own=()=>Object.keys(real).filter(k=>k.startsWith('phtest:'));
  return {getItem:k=>real.getItem(name(k)),setItem:(k,v)=>real.setItem(name(k),v),removeItem:k=>real.removeItem(name(k)),
    key:n=>own()[n]?.slice(7)??null,get length(){return own().length;}};
}

async function main(){
  const cfg=window.PEP_GRY,$=id=>document.getElementById(id),gate=$('ht-gate'),status=$('ht-status'),login=$('ht-login'),out=$('ht-out');
  const origin=location.origin,page='/haze-test/pondos.html';
  try{
    if(new URL(cfg.supabaseUrl).hostname!==TEST_REF+'.supabase.co')throw Error('This page must use the test project.');
    window[STORE]=testStorage(window.localStorage);
    window[STORE].setItem('pondos-haze-quick','1');   // Quick Tips on, for this test page only
    const sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
    const problem=new URLSearchParams(location.search).get('error_description');
    const session=(await sb.auth.getSession()).data.session;
    out.onclick=async()=>{out.disabled=true;await sb.auth.signOut({scope:'local'});location.replace(page);};
    if(!session||session.user.is_anonymous){
      status.textContent=problem||'Private test page. Sign in with the Discord account you use for the Haze test.';
      login.hidden=false;
      login.onclick=async()=>{login.disabled=true;const {error}=await sb.auth.signInWithOAuth({provider:'discord',options:{redirectTo:origin+page}});if(error){status.textContent=error.message;login.disabled=false;}};
      return;
    }
    out.hidden=false;
    // Testers only. The database enforces it as well; this only gives a clear message.
    const {data,error}=await sb.rpc('gry_haze_status');
    if(error)throw Error(error.message);
    if(!data?.enabled){status.textContent='This account is not on the Haze test list.';return;}
    await sb.auth.stopAutoRefresh();   // PondOS refreshes the session itself
    status.textContent='Starting PondOS…';
    history.replaceState(null,'',page+(location.hash||'#lan'));

    const text=async url=>{const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw Error('Could not load '+url);return r.text();};
    const blob=code=>URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    const html=new DOMParser().parseFromString(await text('/meme/index.html'),'text/html');
    const memeSrc=html.querySelector('script[src^="meme.js"]')?.getAttribute('src'),bootSrc=html.querySelector('script[src^="boot.js"]')?.getAttribute('src'),css=html.querySelector('link[rel=stylesheet][href^="meme.css"]')?.getAttribute('href');
    const pricesSrc=html.querySelector('script[src^="../prices.js"]')?.getAttribute('src');
    if(!memeSrc||!bootSrc||!css||!pricesSrc)throw Error('PondOS changed: its files were not found.');
    const meme=await text('/meme/'+memeSrc),tipsPath=/games\/js\/haze-tips\.mjs\?v=[^']*/.exec(meme)?.[0];
    if(!tipsPath)throw Error('PondOS changed: the Haze module was not found.');
    const tips=await text('/'+tipsPath),part=async file=>{
      const path=new RegExp("'\\./("+file.replaceAll('.','\\.')+"\\?v=[^']*)'").exec(tips)?.[1];if(!path)throw Error('PondOS changed: '+file+' was not found.');
      return blob(testHaze(await text('/games/js/'+path),{origin,name:file}));
    };
    const tipsURL=blob(testHaze(tips,{origin,name:'haze-tips.mjs',imports:{'haze-groups.mjs':await part('haze-groups.mjs'),'haze-coins.mjs':await part('haze-coins.mjs')}}));

    // <base> makes the live relative paths work, but "#lan" must stay on this page.
    for(const name of ['replaceState','pushState']){const real=history[name].bind(history);history[name]=(state,title,url)=>real(state,title,typeof url==='string'&&url.startsWith('#')?location.pathname+location.search+url:url);}
    addEventListener('click',event=>{
      const a=event.target.closest?.('a[href]');if(!a||event.defaultPrevented||a.target==='_blank')return;
      const href=a.getAttribute('href');event.preventDefault();
      if(href.startsWith('#'))location.hash=href;else if(new URL(a.href).pathname===page)location.assign(page);
    });
    // An inert service worker: no live push or notifications from here (PondOS still opens #lan by itself).
    Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{controller:null,ready:new Promise(()=>{}),addEventListener(){},removeEventListener(){},startMessages(){},
      getRegistration:async()=>undefined,getRegistrations:async()=>[],register:()=>Promise.reject(Error('Notifications are off on the test page.'))}});

    const style=document.createElement('link');style.rel='stylesheet';style.href=css;
    await new Promise((ok,no)=>{style.onload=ok;style.onerror=()=>no(Error('PondOS styles did not load.'));document.head.append(style);});
    html.querySelectorAll('script,noscript').forEach(x=>x.remove());
    gate.before(...[...html.body.childNodes].map(x=>document.importNode(x,true)));
    const run=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('PondOS did not start.'));document.head.append(s);});
    await run(blob('(function(localStorage){\n'+await text('/meme/'+bootSrc)+'\n})(window.'+STORE+');'));
    await run(pricesSrc);
    await run(blob(testMeme(meme,{origin,key:cfg.supabaseKey,src:origin+'/meme/'+memeSrc,tips:tipsURL})));
    gate.hidden=true;
  }catch(error){gate.hidden=false;status.textContent='Test page stopped: '+error.message;}
}
if(globalThis.document?.getElementById('ht-gate'))main();
