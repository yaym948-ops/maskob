/* Maskob — device alerts from the bell: when a page's waiting count grows while the app is in the background, the
   device shows a notification. Works while the app is open (or in a background tab); a closed app gets nothing
   without a server (Blaze plan). Messages keep their own notifications. */
const AL_SKIP=new Set(['mail','orders','guide']);
const alCan=()=>typeof Notification!=='undefined';
function alWatch(){if(!S.role)return;const key=S.role+'|'+(S.branch||'');let L=[];try{L=tabsFor()}catch(e){return}
  const now={};L.forEach(x=>{if(!AL_SKIP.has(x.k)&&+x.b>0)now[x.k]={n:+x.b,l:x.l}});
  const W=S._al;if(!W||W.key!==key){S._al={key,since:Date.now(),seen:now};return}
  const grew=Object.keys(now).filter(k=>now[k].n>((W.seen[k]||{}).n||0));W.seen=now;
  /* the first seconds are the data arriving, not news */
  if(!grew.length||Date.now()-W.since<10000)return;
  if(document.hidden&&alCan()&&Notification.permission==='granted')alShow(grew.map(k=>now[k].l+': '+now[k].n).join(' · '))}
function alShow(body){const title='مسكوب — '+t('bell_title'),opt={body,tag:'maskob-alerts',renotify:true,icon:'maskob-wordmark.png'};
  if(navigator.serviceWorker&&navigator.serviceWorker.ready)navigator.serviceWorker.ready.then(r=>r.showNotification(title,opt)).catch(()=>{try{new Notification(title,opt)}catch(e){}});
  else try{new Notification(title,opt)}catch(e){}}
{const _bh=bellHtml;bellHtml=function(){alWatch();let h=_bh();
  if(S.bellOpen&&alCan()&&Notification.permission==='default')h=h.replace('<div class="bell-h">',`<button class="btn btn-navy rp-btn al-on" data-act="alOn">${esc(t('al_enable'))}</button><div class="bell-h">`);
  return h}}
A.alOn=async()=>{try{const p=await Notification.requestPermission();toast(t(p==='granted'?'al_on':'al_denied'))}catch(e){}render()};
/* while in the background, live data still arrives: check the counts then too */
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
