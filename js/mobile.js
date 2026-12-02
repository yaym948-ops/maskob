/* Maskob — phone home: on a phone every department opens on a page of five large buttons for its daily work, with
   what is waiting on each; the rest of its pages are under "More" (the side menu). Loaded after navx.js. */
const MH_KEYS={branch:['new','checks','sales','count','prod'],manager:['pending','kpi','visits','maintAll','bstockAll'],warehouse:['prep','sched','incoming','stock','purReq'],
  finance:['fsum','expenses','purReq','custodyAll','ledger'],hr:['emps','leaves','payroll','attend','selfReqs'],central:['ckOrders','ckProd','ckStock','ckSupply','expiry'],
  marketing:['mkKpi','content','mkOcc','mkAds','mktStats'],purchasing:['purReq'],dash:['dash','weekRep','brProfit','mail'],emp:['me','mySlips','myLeave','myAdv','myAtt'],admin:['branches','users','actlog']};
const MH_SKIP=['cashier','kitchen','display'];
const mhPhone=()=>{try{return window.matchMedia('(max-width: 760px)').matches}catch(e){return false}};
const mhOn=()=>!!S.role&&!MH_SKIP.includes(S.role)&&mhPhone();
function mhTabs(){let L=[];try{L=tabsFor().filter(x=>x.k!=='mhome')}catch(e){}const want=MH_KEYS[S.role]||[],pick=want.map(k=>L.find(x=>x.k===k)).filter(Boolean);
  for(const x of L){if(pick.length>=5)break;if(!pick.includes(x)&&!['mail','guide','ws','archive'].includes(x.k))pick.push(x)}return{pick:pick.slice(0,5),L}}
function mhView(){const{pick,L}=mhTabs(),rest=L.filter(x=>!pick.includes(x)&&+x.b>0);
  const day=(()=>{try{return new Date().toLocaleDateString(LOCALE[LANG]||"en-GB",{weekday:"long",day:"numeric",month:"long"})}catch(e){return""}})();
  return`<div class="mh-page"><div class="mh-hd"><div class="mh-day">${esc(day)}</div><h2>${esc(S.userName?t('ss_hello',{n:S.userName}):roleL(S.role)+(S.role==='branch'&&S.branch?' — '+S.branch:''))}</h2></div>
  <div class="mh-grid">${pick.map(x=>`<button class="mh-btn${x.late?' late':''}" data-act="tab" data-k="${esc(x.k)}"><span class="mh-ic">${navIcon(x.k)}</span><span class="mh-l">${esc(x.l)}</span>${+x.b?`<span class="badge num">${+x.b}</span>`:''}</button>`).join('')}
    <button class="mh-btn mh-more" data-act="menuOpen"><span class="mh-ic">☰</span><span class="mh-l">${esc(t('mh_more'))}</span>${rest.length?`<span class="badge num">${rest.reduce((s0,x)=>s0+(+x.b||0),0)}</span>`:''}</button></div>
  ${rest.length?`<div class="rp-sec"><h3>${t('mh_waiting')}</h3><div class="list">${rest.map(x=>`<button class="oc" data-act="tab" data-k="${esc(x.k)}"><span class="t">${esc(x.l)}</span><span class="side"><span class="badge num">${+x.b}</span></span></button>`).join('')}</div></div>`:''}</div>`}
EXT.tabs.push({k:'mhome',l:'mh_home',roles:[...new Set([...ALL_ROLES,'dash','emp'])].filter(r=>!MH_SKIP.includes(r)),view:mhView,when:mhOn});
/* first in the menu, and where a phone lands after signing in */
{const _t=tabsFor;tabsFor=function(){const L=_t(),i=L.findIndex(x=>x.k==='mhome');if(i<=0)return L;const h=L[i];return[h,...L.slice(0,i),...L.slice(i+1)]}}
{const _v=view;view=function(){if(mhOn()){const who=S.role+'|'+(S.branch||'')+'|'+(S.userId||'');if(S._mhWho!==who){S._mhWho=who;S.tab='mhome'}}else if(S.tab==='mhome'){let L=[];try{L=tabsFor()}catch(e){}S.tab=(L[0]||{}).k||S.tab}
  if(S.tab==='mhome')return mhView();return _v()}}
if(typeof NAV_ICON!=='undefined')NAV_ICON.mhome='dash';
