const el=id=>document.getElementById(id);
const api='https://tossa-photos-1229.tianyujiang9.workers.dev';
const labels={x:'tossaXDec29',reddit:'tossaRedditDec29',site:'tossaWebOrganizer',guide:'tossaGuide',social:'tossaSocialDec29',indie:'tossaIndie',apps:'tossaApps',deals:'tossaDeals',direct:'tossaOffer'};
const channel=new URLSearchParams(location.search).get('from');
const src=channel&&Object.hasOwn(labels,channel)?channel:'direct', localKey='tossaLifetimeDec26';
const store=new URL(el('install').href);
store.searchParams.set('ct',labels[src]);
el('install').href=store.href;
el('qr').querySelector('img').src='qr-'+src+'.png';
const localTime=t=>new Date(t).toLocaleString('en',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});

let ready=false,busy=false;
const getKey=()=>{try{return localStorage.getItem(localKey)||''}catch{return ''}};
const setText=(id,v)=>{el(id).textContent=v};
const enabled=()=>{el('claim').disabled=busy||!ready||!el('eligible').checked};
const display=(id,b)=>{el(id).hidden=!b};
const originCall=async(path,secret)=>{
 const opts={cache:'no-store',credentials:'omit',mode:'cors',referrerPolicy:'strict-origin',signal:AbortSignal.timeout(12000)};
 if(secret){opts.method='POST';opts.headers={'X-Tossa':'1','X-Claim':secret,'X-Eligible':path==='claim'?'yes':'no'}}
 const r=await fetch(api+'/'+path+'?from='+src,opts);
 const data=await r.json();if(!r.ok&&data.phase!=='cooldown')throw Error('Could not check the offer. Please try again in this browser.');
 return data;
};
const tap=action=>{fetch(api+'/tap?from='+src,{method:'POST',headers:{'X-Tossa':'1','X-Action':action},credentials:'omit',mode:'cors',referrerPolicy:'strict-origin',keepalive:true}).catch(()=>{})};
el('install').addEventListener('click',()=>tap('install'));
el('redeem').addEventListener('click',()=>tap('redeem'));
el('eligible').onchange=enabled;
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('value').textContent);setText('copyhint','Copied')}catch{const r=document.createRange();r.selectNodeContents(el('value'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);setText('copyhint','Select Copy to save your code')}};
function show(s){
 const issued=/^[A-Z0-9]{18}$/.test(s.code||'');
 ready=s.phase==='open'&&!issued;
 display('qr',ready||s.phase==='soon');
 if(ready)setText('deadline','Claim by '+localTime(s.closeAt)+' and redeem before '+localTime(s.redeemBy)+'.');
 if(!issued){setText('value','');el('redeem').removeAttribute('href');}
 display('received',issued);display('claimArea',ready);display('reload',!issued&&['soon','unavailable','cooldown'].includes(s.phase));
 el('install').classList.toggle('install',issued||ready);
 if(issued){
  setText('message','Your code is ready. Complete redemption in the App Store.');
  setText('redeemBy',localTime(s.redeemBy));setText('step','Tossa for iPhone');setText('value',s.code);
  el('redeem').href='https://apps.apple.com/redeem?ctx=offercodes&id=6845891905&code='+s.code;
  display('download',false);
  return;
 }
 display('download',true);
 setText('step',ready?'1. Install Tossa for free':'Install Tossa for free');
 const left=s.cap-s.total;
 if(ready)setText('message',left+(left===1?' code left':' codes left')+' · First come, first served');
 else if(s.phase==='soon')setText('message','Opens '+localTime(s.openAt)+'. Check back here then.');
 else if(s.phase==='cooldown')setText('message','A code was recently requested on this network. Try the original browser or wait 15 minutes.');
 else if(['expired','closed','empty'].includes(s.phase)){
  setText('headline','Tossa for iPhone');
  setText('message',s.phase==='empty'?'All 100 codes have been claimed. Tossa is still free to use.':'This offer has ended. Tossa is still free to use.');
  document.querySelector('.deck').textContent='Compare similar shots and review your choices before deleting. The free plan includes unlimited review and 10 deletions per day.';
 }else setText('message','We can’t check availability right now. Please try again.');
}
async function check(claim=false){
 if(busy)return;
 if(claim&&(!el('eligible').checked||!ready))return;
 busy=true;enabled();display('error',false);
 try{
  let key=getKey();if(!/^[a-f0-9]{64}$/.test(key))key='';
  if(claim&&!key){
   key=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
   try{localStorage.setItem(localKey,key)}catch{}
   if(getKey()!==key)throw Error('Please allow site storage or open this page in Safari to safely keep your code.');
  }
  if(claim)setText('claim','Checking…');
  const state=await originCall(claim?'claim':key?'lookup':'status',key);
  show(state);
  if(claim&&state.code)el('received').scrollIntoView({block:'nearest'});
 }catch(e){
  if(!el('received').hidden)return;
  setText('message','Offer status unavailable');
  setText('error',String(e.message).includes('storage')?e.message:'Unable to reach the offer. Check again in this browser to retrieve any existing code.');
  display('error',true);display('reload',true);
 }finally{busy=false;enabled();setText('claim','Get my free code')}
}
el('reload').onclick=()=>check();
el('claim').onclick=()=>navigator.locks?navigator.locks.request(localKey,()=>check(true)):check(true);
window.addEventListener('pageshow',e=>{if(e.persisted)check()});
window.addEventListener('storage',e=>{if(e.key===localKey&&e.newValue&&!busy)check()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)check()});
check();
