const el=id=>document.getElementById(id);
const api='https://tossa-photos-1229.tianyujiang9.workers.dev';
const labels={x:'tossaXDec29',reddit:'tossaRedditDec29',site:'tossaWebOrganizer',guide:'tossaGuide',social:'tossaSocialDec29',indie:'tossaIndie',apps:'tossaApps',deals:'tossaDeals',direct:'tossaOffer'};
const channel=new URLSearchParams(location.search).get('from');
const src=channel&&Object.hasOwn(labels,channel)?channel:'direct', localKey='tossaLifetimeDec26';
const store=new URL(el('install').href);
store.searchParams.set('ct',labels[src]);
el('install').href=store.href;
el('qr').querySelector('img').src='qr-'+src+'.png';
const dictionaries=window.tossaLanguages||{};
const preferred=new URLSearchParams(location.search).get('lang')||(navigator.language||'en').split('-')[0];
const lang=Object.hasOwn(dictionaries,preferred)?preferred:'en';
const locale=lang==='zh'?'zh-Hans':lang;
const localTime=t=>new Date(t).toLocaleString(locale,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});

function copyFor(key,fallback,values={}){
 const template=dictionaries[lang]?.[key]||fallback;
 return template.replace(/[{](\w+)[}]/g,(_,k)=>values[k]??'');
}
function applyLanguage(){
 const select=el('language');
 if(!select||!window.tossaLanguages)return;
 for(const option of select.options)option.selected=option.value===lang;
 select.hidden=false;
 select.setAttribute('aria-label',copyFor('lang','Language'));
 select.addEventListener('change',()=>{
  const next=new URL(location.href);
  next.searchParams.set('lang',select.value);
  location.replace(next.href);
 });
 if(lang==='en')return;
 document.documentElement.lang=locale;
 const values={open:localTime('2026-12-29T06:05Z'),close:localTime('2026-12-30T04:45Z'),end:localTime('2026-12-30T08:00Z')};
 values.deadline=copyFor('deadline','',values);
 const title=copyFor('title','Tossa Pro Lifetime');
 document.title=title+' · '+copyFor('cap','100 free codes');
 el('headline').firstChild.textContent=title;
 el('qr').querySelector('img').alt=copyFor('qrAlt','Open on iPhone');
 el('copy').setAttribute('aria-label',copyFor('copyhint','Copy'));
 for(const node of document.querySelectorAll('[data-t]')){
  node.textContent=copyFor(node.dataset.t,node.textContent,values);
 }
 const codes='AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL NO PL PT RO SK SI ES SE CH GB US'.split(' ');
 if(typeof Intl.DisplayNames==='function'&&typeof Intl.ListFormat==='function'){
  const names=new Intl.DisplayNames([locale],{type:'region'});
  document.querySelector('[data-t="regionsAll"]').textContent=new Intl.ListFormat(locale).format(codes.map(c=>names.of(c)).sort((a,b)=>a.localeCompare(b,locale)))+(lang==='zh'?'。':'.');
 }
 const home='../'+(lang==='zh'?'zh-hans':lang)+'/';
 document.querySelector('header a').href=home;
 document.querySelector('footer a').href=home;
}
applyLanguage();
const demoLocale=lang==='en'?'':(lang==='zh'?'zh-hans':lang)+'/';
if(el('sampleReview'))el('sampleReview').href='../try/'+demoLocale;

// This is the entire share payload. Never reuse the current URL, claim data or displayed text.
const publicOffer='https://yusen-dev.github.io/tossa-site/lifetime/?from=social';
let shareUntil=0;
function updateSharing(state){
 if(!el('shareOffer'))return;
 shareUntil=state.phase==='open'&&state.total<state.cap&&typeof navigator.share==='function'?state.closeAt:0;
 el('shareOffer').hidden=Date.now()>=shareUntil;
}
if(el('sendLink'))el('sendLink').onclick=async()=>{
 if(Date.now()>=shareUntil){el('shareOffer').hidden=true;return}
 try{
  await navigator.share({url:publicOffer});
 }catch(e){
  if(e.name!=='AbortError')el('shareOffer').hidden=true;
 }
};

let ready=false,busy=false;
let boundaryTimer;
function refreshAtDeadline(s){
 if(typeof setTimeout!=='function')return;
 clearTimeout(boundaryTimer);
 const at=s.phase==='open'?s.closeAt:s.code?s.redeemBy:0;
 const changes=Number(at)-Date.now();
 if(changes>0&&changes<2147480000){
  boundaryTimer=setTimeout(()=>{
   updateSharing({});
   if(!busy)check();
  },changes+250);
 }
}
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
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('value').textContent);setText('copyhint',copyFor('copied','Copied'))}catch{const r=document.createRange();r.selectNodeContents(el('value'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);setText('copyhint',copyFor('select','Select Copy to save your code'))}};
function show(s){
 updateSharing(s);
 refreshAtDeadline(s);
 const issued=/^[A-Z0-9]{18}$/.test(s.code||'');
 ready=s.phase==='open'&&!issued;
 display('qr',ready||s.phase==='soon');
 if(ready)setText('deadline',copyFor('deadline','Claim by {close} and redeem before {end}.',{close:localTime(s.closeAt),end:localTime(s.redeemBy)}));
 if(!issued){setText('value','');el('redeem').removeAttribute('href');}
 display('received',issued);display('claimArea',ready);display('reload',!issued&&['soon','unavailable','cooldown'].includes(s.phase));
 el('install').classList.toggle('install',issued||ready);
 if(issued){
  setText('message',copyFor('issued','Your code is ready. Complete redemption in the App Store.'));
  setText('redeemBy',localTime(s.redeemBy));setText('step','Tossa for iPhone');setText('value',s.code);
  el('redeem').href='https://apps.apple.com/redeem?ctx=offercodes&id=6845891905&code='+s.code;
  display('download',false);
  return;
 }
 display('download',true);
 setText('step',(ready?'1. ':'')+copyFor('install','Install Tossa for free'));
 const left=s.cap-s.total;
 if(ready)setText('message',copyFor('left',left+(left===1?' code left':' codes left')+' · First come, first served',{n:left}));
 else if(s.phase==='soon')setText('message',copyFor('soon','Opens {open}. Check back here then.',{open:localTime(s.openAt)}));
 else if(s.phase==='cooldown')setText('message',copyFor('cooldown','A code was recently requested on this network. Try the original browser or wait 15 minutes.'));
 else if(['expired','closed','empty'].includes(s.phase)){
  setText('headline','Tossa');
  document.title='Tossa';
  setText('message',s.phase==='empty'?copyFor('empty','All 100 codes have been claimed. Tossa is still free to use.'):copyFor('closed','This offer has ended. Tossa is still free to use.'));
  document.querySelector('.deck').textContent=copyFor('free','Compare similar shots and review your choices before deleting. The free plan includes unlimited review and 10 deletions per day.');
 }else setText('message',copyFor('unavailable','We can’t check availability right now. Please try again.'));
}
async function check(claim=false){
 if(busy)return;
 if(claim&&(!el('eligible').checked||!ready))return;
 busy=true;enabled();display('error',false);updateSharing({});
 try{
  let key=getKey();if(!/^[a-f0-9]{64}$/.test(key))key='';
  if(claim&&!key){
   key=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
   try{localStorage.setItem(localKey,key)}catch{}
   if(getKey()!==key)throw Error('Please allow site storage or open this page in Safari to safely keep your code.');
  }
  if(claim)setText('claim',copyFor('checking','Checking…'));
  const state=await originCall(claim?'claim':key?'lookup':'status',key);
  show(state);
  if(claim&&state.code)el('received').scrollIntoView({block:'nearest'});
 }catch(e){
  if(!el('received').hidden)return;
  setText('message',copyFor('unavailable','Offer status unavailable'));
  setText('error',String(e.message).includes('storage')?copyFor('storage',e.message):copyFor('network','Unable to reach the offer. Check again in this browser to retrieve any existing code.'));
  display('error',true);display('reload',true);
 }finally{busy=false;enabled();setText('claim',copyFor('claim','Get my free code'))}
}
el('reload').onclick=()=>check();
el('claim').onclick=()=>navigator.locks?navigator.locks.request(localKey,()=>check(true)):check(true);
window.addEventListener('pageshow',e=>{if(e.persisted)check()});
window.addEventListener('storage',e=>{if(e.key===localKey&&e.newValue&&!busy)check()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)check()});
check();
