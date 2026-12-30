const el=id=>document.getElementById(id);
const api='https://tossa-photos-1229.tianyujiang9.workers.dev';
const labels={x:'tossaXDec29',reddit:'tossaRedditDec29',site:'tossaWebOrganizer',guide:'tossaGuide',social:'tossaSocialDec29',indie:'tossaIndie',apps:'tossaApps',deals:'tossaDeals',direct:'tossaOffer'};
const channel=new URLSearchParams(location.search).get('from');
const src=channel&&Object.hasOwn(labels,channel)?channel:'direct', localKey='tossaLifetimeDec26';
const store=new URL(el('install').href);
store.searchParams.set('ct',labels[src]);
el('install').href=store.href;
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
 el('copy').setAttribute('aria-label',copyFor('copyhint','Copy'));
 for(const node of document.querySelectorAll('[data-t]')){
  node.textContent=copyFor(node.dataset.t,node.textContent);
 }
 const home='../'+(lang==='zh'?'zh-hans':lang)+'/';
 document.querySelector('header a').href=home;
 document.querySelector('footer a').href=home;
}
applyLanguage();
const demoLocale=lang==='en'?'':(lang==='zh'?'zh-hans':lang)+'/';
if(el('sampleReview'))el('sampleReview').href='../try/'+demoLocale;

const redeemBy = Date.parse('2026-12-30T08:00:00Z')
const ended = () => copyFor('closed', 'The offer has ended. Tossa is still free to use.')
const returnHere = () => copyFor('returnHere', 'New claims have closed. To retrieve your code, use the browser you claimed it in before {end}.', {end:localTime(redeemBy)})
const setText = (id, text) => { el(id).textContent = text }
let busy = false
let timer

function reset() {
  window.clearTimeout(timer)
  el('received').hidden = true
  el('download').hidden = false
  el('error').hidden = el('reload').hidden = true
  el('redeem').removeAttribute('href')
  setText('value', '')
  setText('message', ended())
}

function finishAtExpiry() {
  const wait = redeemBy - Date.now()
  if (wait > 0 && wait < 2147483647) timer = window.setTimeout(reset, wait)
}

async function recover() {
  if (busy) return
  if (Date.now() >= redeemBy) return reset()
  let key
  try { key = localStorage.getItem(localKey) } catch {}
  if (!/^[a-f0-9]{64}$/.test(key || '')) {
    reset()
    setText('message', returnHere())
    finishAtExpiry()
    return
  }
  busy = true
  el('reload').disabled = true
  try {
    const r = await fetch(api+'/lookup?from='+src, {
      method:'POST', mode:'cors', cache:'no-store', credentials:'omit',
      referrerPolicy:'strict-origin', signal:AbortSignal.timeout(12000),
      headers:{'X-Tossa':'1','X-Claim':key,'X-Eligible':'no'}
    })
    const s = await r.json()
    if(!r.ok || !['empty','closed','expired'].includes(s.phase) || s.redeemBy!==redeemBy) throw Error()
    reset()
    if(s.phase==='expired' || Date.now()>=redeemBy) return
    finishAtExpiry()
    if(!/^[A-Z0-9]{18}$/.test(s.code || '')) {
      setText('message', returnHere())
      return
    }
    setText('value', s.code)
    setText('message', copyFor('issued', 'Your code is ready. Complete redemption in the App Store.'))
    setText('redeemBy', localTime(redeemBy))
    el('redeem').href = 'https://apps.apple.com/redeem?ctx=offercodes&id=6845891905&code='+s.code
    el('received').hidden = false
    el('download').hidden = true
  } catch {
    if (Date.now() >= redeemBy) return reset()
    if (!el('received').hidden) return
    reset()
    setText('message', returnHere())
    setText('error', copyFor('network','Unable to retrieve your code. Try again in the original browser.'))
    el('reload').hidden = el('error').hidden = false
    finishAtExpiry()
  } finally {
    busy = false
    el('reload').disabled = false
  }
}

el('copy').onclick = async () => {
  if(Date.now() >= redeemBy) return reset()
  if(el('received').hidden) return
  try {
    await navigator.clipboard.writeText(el('value').textContent)
    setText('copyhint',copyFor('copied','Copied'))
  } catch {
    const range = document.createRange()
    range.selectNodeContents(el('value'))
    const selection = getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    setText('copyhint',copyFor('select','Select Copy to save your code'))
  }
}
el('redeem').addEventListener('click', event => {
  if(Date.now()>=redeemBy) {event.preventDefault();reset()}
})
el('reload').onclick = recover
window.addEventListener('pageshow', e => {if(e.persisted) recover()})
document.addEventListener('visibilitychange', () => {if(!document.hidden) recover()})
recover()
