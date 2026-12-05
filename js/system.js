/* Maskob — system-wide tools (whiteboard «مسكوب», batch 1: edits and system settings).
   - Renaming labels: the system admin or general manager double-clicks a heading, button or menu entry to rename it
     for everyone (config/labels {map:{key:[ar,en,bn,ur]}}).
   - New versions: the app checks for a new release every few minutes and reloads itself when nothing is being typed.
   - Edge scrolling: holding the mouse near the top or bottom edge of a long page or window scrolls it (desktop).
   - Account permissions: an account may be limited to some pages and some branches (set by the system admin).
   - The company stamp (config/companyStamp) and signatures drawn on screen, both printed on documents.
   - Finance can add its own expense types (config/finance.expCats). */

/* ---------- renamed labels ---------- */
const LBL=()=>((S.labels||{}).map)||{};
{const _t=t;t=function(k,v){const o=LBL()[k];if(o&&o[LI()]){let s=o[LI()];if(v)for(const p in v)s=s.split('{'+p+'}').join(v[p]);return s}return _t(k,v)}}
const lblCan=()=>S.role==='admin'||S.realRole==='owner';
/* the key whose text (in this language) is exactly what was clicked; several keys may share it */
function lblKeysFor(text){const s=String(text||'').trim();if(!s||s.length>80)return[];const L=LI(),out=[];
  for(const k in T){const r=T[k];if(!Array.isArray(r))continue;const cur=(LBL()[k]&&LBL()[k][L])||r[L]||r[0];if(cur&&cur.trim()===s)out.push(k)}return out}
document.addEventListener('dblclick',ev=>{if(!lblCan())return;const el=ev.target.closest('h2,h3,h4,.tab-l,.btn,.chip,label>.hint,th,.kpi-ranges .tag');if(!el)return;
  const txt=(el.childNodes.length===1&&el.firstChild.nodeType===3?el.textContent:Array.from(el.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join('')).replace(/^\+\s*/,'').trim();
  const keys=lblKeysFor(txt);if(!keys.length){toast(t('lb_none'));return}
  ev.preventDefault();S.lblEdit={keys,old:txt,val:txt};render()});
function lblSheet(){const d=S.lblEdit;if(!d)return'';
  return hrSheetWrap(t('lb_title'),`<p class="hint">${esc(t('lb_hint'))}</p><label><span class="hint">${esc(t('lb_old'))}: ${esc(d.old)}</span><input class="field" id="lblVal" data-in="lblV" dir="auto" value="${esc(d.val)}"></label>
    ${d.keys.length>1?`<p class="hint">${esc(t('lb_many',{n:d.keys.length}))}</p>`:''}`,
    `<button class="btn btn-ghost" data-act="lblReset">${t('lb_reset')}</button><span class="spacer"></span><button class="btn btn-sun" data-act="lblSave">${t('waSave')}</button>`)}
async function lblWrite(map){const cfg={map};if(S.fb)await db.doc('config/labels').set(cfg);else MEMSET('labels',cfg);S.labels=cfg}
Object.assign(A,{
  lblSave(){const d=S.lblEdit,v=String(d.val||'').trim();if(!v)return;const map=JSON.parse(JSON.stringify(LBL())),L=LI();
    d.keys.forEach(k=>{const row=map[k]||[];row[L]=v;map[k]=row});guard(async()=>{await lblWrite(map);S.lblEdit=null},()=>t('st_saved'))},
  lblReset(){const d=S.lblEdit,map=JSON.parse(JSON.stringify(LBL())),L=LI();d.keys.forEach(k=>{if(map[k]){map[k][L]=null;if(!map[k].some(Boolean))delete map[k]}});
    guard(async()=>{await lblWrite(map);S.lblEdit=null},()=>t('st_saved'))}});
document.addEventListener('input',ev=>{if(ev.target.dataset&&ev.target.dataset.in==='lblV'&&S.lblEdit)S.lblEdit.val=ev.target.value});

/* ---------- a new release: reload by itself ---------- */
let swVer=null;
async function swCheck(){if(!/^https?:$/.test(location.protocol)||!S.fb)return;
  try{const r=await fetch('index.html',{cache:'no-store'});const txt=await r.text();let h=0;for(let i=0;i<txt.length;i++)h=(h*31+txt.charCodeAt(i))|0;
    if(swVer==null){swVer=h;return}if(h===swVer)return;S.newVersion=true;swTry()}catch(e){}}
function swTry(){if(!S.newVersion)return;const ae=document.activeElement,typing=ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
  if(document.querySelector('#sheet .sheet')||typing||S.busy){render();return}location.reload()}
setInterval(swCheck,180000);setTimeout(swCheck,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)swCheck()});
A.swReload=()=>location.reload();
const swBar=()=>S.newVersion?`<div class="note-bar sw-bar">${esc(t('sw_new'))} <button class="btn btn-navy rp-btn" data-act="swReload">${t('sw_reload')}</button></div>`:'';

/* ---------- scrolling at the edges (desktop) ---------- */
(()=>{if(!window.matchMedia||!matchMedia('(pointer:fine)').matches)return;let dir=0,box=null,raf=0,since=0;
  const step=()=>{if(!dir){raf=0;return}if(Date.now()-since>250){if(box)box.scrollTop+=dir*14;else window.scrollBy(0,dir*14)}raf=requestAnimationFrame(step)};
  document.addEventListener('mousemove',ev=>{const sb=ev.target.closest&&ev.target.closest('.sh-body,.sn-in');let d=0,b=null;
    if(sb){const r=sb.getBoundingClientRect();if(sb.scrollHeight>sb.clientHeight+4){if(ev.clientY>r.bottom-36)d=1;else if(ev.clientY<r.top+36&&sb.scrollTop>0)d=-1;b=sb}}
    else{const H=innerHeight,hd=document.querySelector('header'),top=hd?Math.max(0,hd.getBoundingClientRect().bottom):0;if(ev.clientY>H-30&&scrollY+H<document.documentElement.scrollHeight-2)d=1;else if(ev.clientY<top+36&&scrollY>0)d=-1}
    if(d!==dir||b!==box){dir=d;box=b;since=Date.now();if(d&&!raf)raf=requestAnimationFrame(step)}});
  document.addEventListener('mouseleave',()=>{dir=0})})();

/* ---------- account permissions (pages and branches) ---------- */
const aclPages=()=>S.userPages||[];
const aclBranches=()=>S.userBranches||[];
function aclSet(c){S.userPages=Array.isArray(c&&c.pages)?c.pages:[];S.userBranches=Array.isArray(c&&c.branches)?c.branches:[];LS.set('mk.acl',{pages:S.userPages,branches:S.userBranches});aclApply()}
function aclApply(){if(S.allBranches)S.branches=S.allBranches.slice();else S.allBranches=(S.branches||[]).slice();
  const L=aclBranches();if(L.length&&S.role!=='admin'&&S.realRole!=='owner'){const f=S.allBranches.filter(b=>L.includes(b));if(f.length)S.branches=f}}
{const _tabs=tabsFor;tabsFor=function(){const L=_tabs(),P=aclPages();return P.length&&S.realRole!=='owner'?L.filter(x=>P.includes(x.k)||x.k==='guide'):L}}
/* which pages a role has, for the account sheet */
function tabsOfRole(r){const o=S.role,or=S.realRole;S.role=r;S.realRole=null;let L=[];try{L=(S._allTabsFn||tabsFor)()}catch(e){}S.role=o;S.realRole=or;return L}
function aclBlock(d){const role=d.role||'branch';if(role==='owner'||role==='admin')return'';const L=tabsOfRole(role).filter(x=>x.k!=='guide'),P=d.pages||[],B=d.branches||[];
  const brRole=['branch','cashier','kitchen','display'].includes(role);
  return`<h4 class="hr-sub">${t('acl_title')}</h4><p class="hint">${esc(t('acl_hint'))}</p>
  <div class="mg-chips">${L.map(x=>`<button class="chip" aria-pressed="${!P.length||P.includes(x.k)}" data-act="aclPage" data-k="${esc(x.k)}">${esc(x.l)}</button>`).join('')}</div>
  ${brRole?'':`<p class="hint" style="margin-top:10px">${esc(t('acl_brHint'))}</p><div class="mg-chips">${(S.allBranches||S.branches).map(b=>`<button class="chip" aria-pressed="${!B.length||B.includes(b)}" data-act="aclBr" data-k="${esc(b)}">${esc(b)}</button>`).join('')}</div>`}`}
Object.assign(A,{
  aclPage(el){const d=S.hrDraft,all=tabsOfRole(d.role||'branch').filter(x=>x.k!=='guide').map(x=>x.k),cur=d.pages&&d.pages.length?d.pages:all,k=el.dataset.k;
    const nx=cur.includes(k)?cur.filter(x=>x!==k):[...cur,k];d.pages=nx.length===all.length?[]:nx;render()},
  aclBr(el){const d=S.hrDraft,all=S.allBranches||S.branches,cur=d.branches&&d.branches.length?d.branches:all,k=el.dataset.k;
    const nx=cur.includes(k)?cur.filter(x=>x!==k):[...cur,k];d.branches=nx.length===all.length?[]:nx;render()}});

/* ---------- company stamp ---------- */
async function stampSave(data){if(S.fb){if(data)await db.doc('config/companyStamp').set({data});else await db.doc('config/companyStamp').delete()}else MEMSET('companyStamp',data||'');S.coStamp=data||null}
const stampImg=()=>S.coStamp||'';

/* ---------- signatures drawn on screen ---------- */
const SIG={};
function sigPad(key,label,existing){const v=SIG[key]!==undefined?SIG[key]:existing||'';
  return`<div class="sig-box"><div class="row" style="justify-content:space-between"><span class="hint">${esc(label)}</span>${v?`<button class="btn btn-ghost rp-btn" data-act="sigClear" data-k="${esc(key)}">${t('sig_clear')}</button>`:''}</div>
    ${v?`<img class="sig-img" src="${esc(v)}" alt="">`:`<canvas class="sig-pad" data-sig="${esc(key)}" width="480" height="160"></canvas><p class="hint">${esc(t('sig_hint'))}</p>`}</div>`}
const sigGet=key=>SIG[key]!==undefined?SIG[key]:undefined;
A.sigClear=el=>{SIG[el.dataset.k]='';render()};
(()=>{let cv=null,g=null,drawn=false,last=null;
  const pos=ev=>{const r=cv.getBoundingClientRect(),p=ev.touches?ev.touches[0]:ev;return[(p.clientX-r.left)*cv.width/r.width,(p.clientY-r.top)*cv.height/r.height]};
  const down=ev=>{const c=ev.target.closest&&ev.target.closest('canvas.sig-pad');if(!c)return;ev.preventDefault();cv=c;g=c.getContext('2d');g.lineWidth=3;g.lineCap='round';g.strokeStyle='#0b2545';last=pos(ev);drawn=false};
  const move=ev=>{if(!cv)return;ev.preventDefault();const p=pos(ev);g.beginPath();g.moveTo(last[0],last[1]);g.lineTo(p[0],p[1]);g.stroke();last=p;drawn=true};
  const up=()=>{if(!cv)return;if(drawn)SIG[cv.dataset.sig]=cv.toDataURL('image/png');cv=null};
  document.addEventListener('mousedown',down);document.addEventListener('mousemove',move);document.addEventListener('mouseup',up);
  document.addEventListener('touchstart',down,{passive:false});document.addEventListener('touchmove',move,{passive:false});document.addEventListener('touchend',up)})();

/* ---------- finance's own expense types ---------- */
function expCatsApply(){const L=((S.finCfg||{}).expCats)||[];if(typeof EXP_GROUPS==='undefined')return;
  L.forEach(c=>{const g=EXP_GROUPS.find(x=>x[0]===c.g)||EXP_GROUPS[EXP_GROUPS.length-1];if(!g[1].includes(c.k))g[1].push(c.k);T['ec_'+c.k]=[c.name,c.name,c.name,c.name];if(typeof EXP_CATS!=='undefined'&&!EXP_CATS.includes(c.k))EXP_CATS.push(c.k)})}
function expCatSheet(){const d=S.ecDraft||{};
  return hrSheetWrap(t('ecn_title'),`<div class="sl-grid hr-grid"><label><span class="hint">${t('ecn_name')}</span><input class="field" id="ecn-name" data-in="ecD" data-f="name" dir="auto" value="${esc(d.name||'')}"></label>
    <label><span class="hint">${t('ecn_group')}</span><select class="field" id="ecn-g" data-in="ecD" data-f="g">${EXP_GROUPS.map(([g])=>`<option value="${g}" ${d.g===g?'selected':''}>${esc(t('eg_'+g))}</option>`).join('')}</select></label></div>`,
    `<span class="spacer"></span><button class="btn btn-sun" data-act="ecSave">${t('waSave')}</button>`)}
Object.assign(A,{ecNew(){S.ecDraft={name:'',g:'admin'};S.openEc=true;render()},
  ecSave(){const d=S.ecDraft||{},name=String(d.name||'').trim();if(!name){toast(t('mn_needName'));return}
    const cats=[...(((S.finCfg||{}).expCats)||[]),{k:'x'+Date.now().toString(36),name,g:d.g||'admin'}];
    guard(async()=>{if(S.fb)await db.doc('config/finance').set({expCats:cats},{merge:true});else MEMSET('fincfg',Object.assign({},S.finCfg||{},{expCats:cats}));S.finCfg=Object.assign({},S.finCfg||{},{expCats:cats});expCatsApply();S.openEc=false},()=>t('st_saved'))}});
document.addEventListener('input',ev=>{if(ev.target.dataset&&ev.target.dataset.in==='ecD'&&S.ecDraft)S.ecDraft[ev.target.dataset.f]=ev.target.value});

/* ---------- data ---------- */
function sysLoadDemo(){const l=MEM('labels');S.labels=l&&!Array.isArray(l)?l:{};const st=MEM('companyStamp');S.coStamp=typeof st==='string'&&st?st:null;expCatsApply()}
function sysStart(u,onErr){u.push(db.doc('config/labels').onSnapshot(s=>{S.labels=s.exists?s.data():{};render()},onErr));
  u.push(db.doc('config/companyStamp').onSnapshot(s=>{S.coStamp=s.exists?s.data().data:null;render()},onErr))}
{const _r=render;render=function(){expCatsApply();_r();const b=document.getElementById('swBarBox');if(b)b.innerHTML=swBar()}}
EXT.sheets.unshift(()=>S.lblEdit?lblSheet():'',()=>S.openEc?expCatSheet():'');
EXT.close.push(()=>{S.lblEdit=null;S.openEc=false});

/* the general manager's branch indicators: their own page «مؤشرات الفروع» beside the dashboard (2026-12), not on it */
Object.assign(T,{tab_dashKpi:['مؤشرات الفروع','Branch indicators','শাখার সূচক','برانچ اشاریے']});
if(typeof kpiView==='function')EXT.tabs.push({k:'dashKpi',l:'tab_dashKpi',roles:['dash'],view:()=>'<div class="dash-kpi">'+kpiView().replace(/<h2>[^<]*<\/h2>/,'<h2>'+t('tab_dashKpi')+'</h2>')+'</div>'});
if(typeof NAV_ICON!=='undefined')NAV_ICON.dashKpi='bars';
