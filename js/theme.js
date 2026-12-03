/* Maskob — appearance: light / dark / automatic (kept on the device), and the general manager's department and branch
   picker as one elegant panel. Loaded last. */
const THEMES=['auto','light','dark'];
const themeGet=()=>{const v=LS.get('mk.theme','auto');return THEMES.includes(v)?v:'auto'};
function themeApply(){const v=themeGet(),r=document.documentElement;if(v==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',v);
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#0758a7');
  const b=document.getElementById('themeBtn');if(b){b.innerHTML=THEME_IC[v];b.title=t('th_'+v);b.setAttribute('aria-label',t('th_'+v))}}
const THEME_IC={
  auto:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/></svg>',
  light:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  dark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'};
A.themeCycle=function(){const i=THEMES.indexOf(themeGet()),v=THEMES[(i+1)%THEMES.length];LS.set('mk.theme',v);themeApply();toast(t('th_'+v))};
(function(){const tools=document.querySelector('.scene .tools');if(tools&&!document.getElementById('themeBtn')){const b=document.createElement('button');b.id='themeBtn';b.className='hd-ic';b.dataset.act='themeCycle';tools.insertBefore(b,tools.firstChild)}themeApply()})();

/* ---------- the general manager's picker ---------- */
const OW_IC={dash:'dash',manager:'clipboard',warehouse:'box',purchasing:'cart',central:'flask',hr:'users',finance:'wallet',marketing:'target',admin:'sliders'};
const owIco=n=>typeof ico==='function'?ico(n):'';
function owPanel(){const cur=S.role==='branch'?'branch:'+S.branch:S.role;
  return`<div class="ow-pop" role="dialog" aria-label="${esc(t('ow_view'))}"><div class="ow-h">${esc(t('ow_depts'))}</div>
    <div class="ow-grid">${OWNER_VIEWS.map(r=>`<button class="ow-it${cur===r?' on':''}" data-act="owPick" data-v="${r}"><span class="ow-i">${owIco(OW_IC[r]||'dot')}</span><span>${esc(r==='dash'?t('tab_dash'):roleL(r))}</span></button>`).join('')}</div>
    ${S.branches.length?`<div class="ow-h">${esc(t('ow_branches'))}</div><div class="ow-grid br">${S.branches.map(b=>`<button class="ow-it${cur==='branch:'+b?' on':''}" data-act="owPick" data-v="branch:${esc(b)}"><span class="ow-i">${owIco('store')}</span><span>${esc(b)}</span></button>`).join('')}</div>`:''}</div>`}
if(typeof renderWho==='function'){const _rw=renderWho;renderWho=function(authed){_rw(authed);if(!authed||S.realRole!=='owner')return;const el=document.getElementById('who');const box=el&&el.querySelector('.who.ow');if(!box)return;
  box.classList.add('ow-fancy');const cur=S.role==='branch'?S.branch:S.role==='dash'?t('tab_dash'):roleL(S.role),ic=S.role==='branch'?'store':(OW_IC[S.role]||'dot');
  const btn=`<button class="ow-btn" data-act="owToggle" aria-expanded="${!!S.owOpen}"><span class="ow-i">${owIco(ic)}</span><span class="ow-cur">${esc(cur)}</span><svg class="ow-car" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>`;
  box.insertAdjacentHTML('beforeend',btn+(S.owOpen?owPanel():''))}}
A.owToggle=function(){S.owOpen=!S.owOpen;render()};
A.owPick=function(el){const v=el.dataset.v,sel=document.getElementById(v.startsWith('branch:')?'ownerBranch':'ownerView');S.owOpen=false;if(!sel){render();return}sel.value=v;sel.dispatchEvent(new Event('change',{bubbles:true}))};
document.addEventListener('click',ev=>{if(S.owOpen&&!(ev.target.closest&&ev.target.closest('.ow-fancy'))){S.owOpen=false;render()}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&S.owOpen){S.owOpen=false;render()}});

/* the branch orders from the central kitchen from the new order page; a draft left as a return becomes a supply order */
A.ckGoOrd=function(){if(S.draft&&S.draft.kind==='return')S.draft.kind='supply';S.tab='ckOrd';LS.set('mk.tab','ckOrd');A.ckOpen({dataset:{k:'ord',id:'new'}})};
{const _v=view;view=function(){if(S.role==='branch'&&S.draft&&S.draft.kind==='return')S.draft.kind='supply';return _v()}}
/* dates typed or picked show Latin digits */
(function(){const fix=root=>root.querySelectorAll&&root.querySelectorAll('input[type=date],input[type=month],input[type=time],input[type=datetime-local]').forEach(i=>{if(i.lang!=='en-GB'){i.lang='en-GB';i.dir='ltr'}});
  fix(document);new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches&&n.matches('input'))fix(n.parentNode||document);else fix(n)}}))).observe(document.body,{childList:true,subtree:true})})();
/* pages that had no icon */
if(typeof NAV_ICON!=='undefined')Object.assign(NAV_ICON,{ws:'layers',reports:'bars',bestBr:'award',ckItems:'listCheck',attend:'clock',opsCal:'cal',expiry:'alert',opsGuide:'book',purReq:'cart',
  empFiles:'folder',ledger:'sheet',itemsCost:'tag',content:'calCheck',mktStats:'trend',eosProv:'coins',audit:'shield',weekRep:'fileText'});
/* the browser draws date and month fields in its own language (Arabic digits on an Arabic device): the field's own text
   is hidden and the value is shown over it with Latin digits */
function dtLabel(i){const v=i.value;if(!v)return'';try{
  if(i.type==='month'){const[y,m]=v.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString(LOCALE[LANG]||'en-GB',{month:'long',year:'numeric'})}
  if(i.type==='date'){const[y,m,d]=v.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(LOCALE[LANG]||'en-GB',{day:'numeric',month:'short',year:'numeric'})}
  return v}catch(e){return v}}
function dtWrap(i){if(i._dtw)return;const p=i.parentNode;if(!p)return;const w=document.createElement('span');w.className='dt-wrap'+(/width\s*:\s*auto/.test(i.getAttribute('style')||'')?' auto':'');
  const o=document.createElement('span');o.className='dt-ov';p.insertBefore(w,i);w.appendChild(i);w.appendChild(o);i._dtw=o;const up=()=>{o.textContent=dtLabel(i);w.classList.toggle('has',!!i.value)};up();i.addEventListener('input',up);i.addEventListener('change',up)}
(function(){const scan=root=>root.querySelectorAll&&root.querySelectorAll('input[type=date],input[type=month]').forEach(dtWrap);scan(document);
  new MutationObserver(m=>m.forEach(x=>x.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.matches&&n.matches('input[type=date],input[type=month]'))dtWrap(n);else scan(n)}))).observe(document.body,{childList:true,subtree:true})})();

/* the branch: receiving sits inside "My orders"; operations: attendance inside the work schedule */
{const _t=tabsFor;tabsFor=function(){const L=_t();if(S.role!=='branch')return L;const rc=L.find(x=>x.k==='tasks');if(!rc)return L;
  return L.filter(x=>x.k!=='tasks').map(x=>x.k==='orders'?Object.assign({},x,{b:(+x.b||0)+(+rc.b||0),late:x.late||rc.late}):x)}}
{const _v=view;view=function(){
  if(S.role==='branch'&&(S.tab==='orders'||S.tab==='tasks')){if(S.tab==='tasks'){S.tab='orders';S.ordSub='recv'}const r=S.ordSub==='recv';
    const n=(()=>{try{const L=_tabsAll();const x=L.find(y=>y.k==='tasks');return x?+x.b||0:0}catch(e){return 0}})();
    const bar=`<div class="filters" style="margin-bottom:8px"><button class="chip" aria-pressed="${!r}" data-act="ordSub" data-k="">${esc(t('tab_mine'))}</button><button class="chip" aria-pressed="${r}" data-act="ordSub" data-k="recv">${esc(t('tab_tasks'))}${n?' <span class="badge num">'+n+'</span>':''}</button></div>`;
    if(r){S.tab='tasks';let h='';try{h=_v()}finally{S.tab='orders'}return bar+h}return bar+_v()}
  if(S.role==='manager'&&S.tab==='work'&&typeof attendView==='function'){const a=S.wkSub==='att';
    const bar=`<div class="filters" style="margin-bottom:8px"><button class="chip" aria-pressed="${!a}" data-act="wkSub" data-k="">${esc(t('tab_shifts'))}</button><button class="chip" aria-pressed="${a}" data-act="wkSub" data-k="att">${esc(t('tab_attend'))}</button></div>`;
    return bar+(a?attendView():_v())}
  return _v()}}
const _tabsAll=()=>{const L=tabsFor0();return L.concat(extTabs(S.role))};
A.ordSub=el=>{S.ordSub=el.dataset.k;render()};
A.wkSub=el=>{S.wkSub=el.dataset.k;render()};
/* quantities: the mouse wheel over a quantity stepper raises or lowers it; over a focused number field it moves by one */
document.addEventListener('wheel',ev=>{const t0=ev.target;if(!t0||!t0.closest)return;const st=t0.closest('.step');
  if(st){const bs=[...st.querySelectorAll('button')],plus=bs.find(b=>b.textContent.trim()==='+'),minus=bs.find(b=>/^[−-]$/.test(b.textContent.trim()));const b=ev.deltaY<0?plus:minus;if(b){ev.preventDefault();b.click()}return}
  const i=t0.closest('input');if(!i||i!==document.activeElement||i.type==='date'||i.type==='month'||!(i.inputMode==='decimal'||i.inputMode==='numeric'||i.type==='number'||i.classList.contains('num')))return;
  ev.preventDefault();const v=num(i.value)||0,nv=Math.max(0,Math.round((v+(ev.deltaY<0?1:-1))*1000)/1000);i.value=String(nv);i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))},{passive:false});
/* sales reports: the reports page joins the sales page (one entry "Sales reports"); supplier statements under reports */
{const _t=tabsFor;tabsFor=function(){const L=_t();if(!L.some(x=>x.k==='salesAll'))return L;
  return L.filter(x=>x.k!=='reports').map(x=>x.k==='salesAll'?Object.assign({},x,{l:t('tab_salesRep')}):x)}}
if(typeof salesAllView==='function'&&typeof reportsView==='function'){const _sa=salesAllView;salesAllView=function(){const r=S.slSub==='rep';
  const bar=`<div class="filters" style="margin-bottom:8px"><button class="chip" aria-pressed="${!r}" data-act="slSub" data-k="">${esc(t('tab_sales'))}</button><button class="chip" aria-pressed="${r}" data-act="slSub" data-k="rep">${esc(t('tab_reports'))}</button></div>`;
  return bar+(r?reportsView():_sa())}}
A.slSub=el=>{S.slSub=el.dataset.k;render()};
if(typeof NAV_MAP!=='undefined')NAV_MAP.finance.supst='rep';
/* the department's users (and the admin's accounts): an icon on top beside the bell instead of a menu entry */
const usKey=()=>S.role==='admin'?'users':'deptUsers';
if(typeof renderWho==='function'){const _rw2=renderWho;renderWho=function(authed){_rw2(authed);const bb=document.getElementById('bellBox');if(!authed||!bb)return;
  let has=false;try{has=tabsFor().some(x=>x.k===usKey())}catch(e){}if(!has)return;
  bb.insertAdjacentHTML('afterbegin',`<button class="hd-ic us-ic${S.tab===usKey()?' on':''}" data-act="tab" data-k="${usKey()}" title="${esc(t(S.role==='admin'?'tab_users':'du_title'))}" aria-label="${esc(t(S.role==='admin'?'tab_users':'du_title'))}">${typeof ico==='function'?ico('users'):''}</button>`)}}

/* the pointer: an orange dot, and a ring that follows it with a soft lag; the ring grows over what can be pressed and
   tightens on a press. Mouse only (phones and pens keep theirs); one animation frame loop that stops when the ring settles. */
(function(){try{if(!window.matchMedia||!matchMedia('(hover: hover) and (pointer: fine)').matches||typeof document==='undefined')return}catch(e){return}
  const still=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}})();
  const dot=document.createElement('div'),ring=document.createElement('div');dot.className='cur-dot';ring.className='cur-ring';dot.setAttribute('aria-hidden','true');ring.setAttribute('aria-hidden','true');
  const add=()=>{document.body.appendChild(ring);document.body.appendChild(dot);document.documentElement.classList.add('cur-on')};
  if(document.body)add();else document.addEventListener('DOMContentLoaded',add);
  let mx=-100,my=-100,rx=-100,ry=-100,raf=0;
  const HOT='a,button,select,label,summary,[data-act],.chip,.oc,.tab,[role="button"],input[type=checkbox],input[type=radio],input[type=date],input[type=month]';
  const TXT='input:not([type=checkbox]):not([type=radio]):not([type=date]):not([type=month]):not([type=file]):not([type=button]):not([type=submit]),textarea,[contenteditable="true"]';
  const step=()=>{rx+=(mx-rx)*.2;ry+=(my-ry)*.2;if(Math.abs(mx-rx)<.3&&Math.abs(my-ry)<.3){rx=mx;ry=my;raf=0}else raf=requestAnimationFrame(step);
    ring.style.transform='translate3d('+rx+'px,'+ry+'px,0)'};
  document.addEventListener('mousemove',ev=>{mx=ev.clientX;my=ev.clientY;dot.style.transform='translate3d('+mx+'px,'+my+'px,0)';
    if(!dot.classList.contains('on')){dot.classList.add('on');ring.classList.add('on');if(rx<0){rx=mx;ry=my}}
    if(still){rx=mx;ry=my;ring.style.transform=dot.style.transform}else if(!raf)raf=requestAnimationFrame(step)},{passive:true});
  document.addEventListener('mouseover',ev=>{const el=ev.target&&ev.target.closest?ev.target:null;if(!el)return;const txt=!!el.closest(TXT);
    dot.classList.toggle('txt',txt);ring.classList.toggle('txt',txt);ring.classList.toggle('hov',!txt&&!!el.closest(HOT))},{passive:true});
  document.addEventListener('mousedown',()=>ring.classList.add('down'),{passive:true});
  document.addEventListener('mouseup',()=>ring.classList.remove('down'),{passive:true});
  document.documentElement.addEventListener('mouseleave',()=>{dot.classList.remove('on');ring.classList.remove('on')});
})();

/* every department has the correspondence (the warehouse, purchasing, the central kitchen, marketing and system admin too), last in their menus */
if(typeof mailView==='function')EXT.tabs.push({k:'mail',l:'tab_mail',roles:['warehouse','purchasing','central','marketing','admin'],view:mailView,badge:()=>mailUnreadN()});
