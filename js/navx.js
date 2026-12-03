/* Maskob — menu order and the finance items page.
   - The indicators page is the first entry for branches and operations (a branch sees its own row).
   - Branch: «طلب جديد» sits with its orders under «الطلبات»; expiry dates sit under the stock group (branch, warehouse,
     operations); excuses moved into the work schedule (staff-leave.js).
   - Finance «الأصناف والتكلفة»: stock materials (the catalog, with their classes) and the menu items with their ingredients.
   Loaded last. */
EXT.tabs.push({k:'kpi',l:'tab_kpi',roles:['branch'],view:kpiView});
{const i=EXT.tabs.findIndex(x=>x.k==='excuses'&&x.roles.length===1&&x.roles[0]==='branch');if(i>=0)EXT.tabs.splice(i,1)}
{const _k=kpiCalc;kpiCalc=function(mk){const r=_k(mk);return S.role==='branch'?r.filter(x=>x.b===S.branch):r}}
{const _t=tabsFor;
  tabsFor=function(){let L=_t();const r=S.role,ki=L.findIndex(x=>x.k==='kpi');
    if(['branch','manager'].includes(r)&&ki>0){const k=Object.assign({},L[ki]);delete k.g;L=[k,...L.slice(0,ki),...L.slice(ki+1)]}
    else if(['branch','manager'].includes(r)&&ki===0){L=L.slice();const k=Object.assign({},L[0]);delete k.g;L[0]=k}
    const G={branch:{new:'ord',orders:'ord',expiry:'inv'},warehouse:{stock:'inv',expiry:'inv'},manager:{expiry:'inv'}}[r];
    if(G){L=L.map(x=>G[x.k]?Object.assign({},x,{g:G[x.k]}):x);
      /* a group shows where its first page is: keep each group's pages together */
      const out=[],seen=new Set();L.forEach(x=>{if(seen.has(x))return;if(x.g){L.filter(y=>y.g===x.g).forEach(y=>{seen.add(y);out.push(y)})}else{seen.add(x);out.push(x)}});L=out}
    return L}}

/* ---------- classes of stock materials ---------- */
const ICL_DEF=['food','consumable','packaging','cleaning','tools'];
const itemCls=()=>[...ICL_DEF.map(k=>[k,t('icl_'+k)]),...(((S.finCfg||{}).itemCls)||[]).map(n=>[n,n])];
const clsName=k=>ICL_DEF.includes(k)?t('icl_'+k):k;

/* ---------- finance: items and cost ---------- */
function itemsCostView(){const tb=S.icTab||'mat';
  return`<h2>${t('tab_itemsCost')}</h2><p class="hint">${esc(t('ic_hint'))}</p>
  <div class="filters">${['mat','menu'].map(k=>`<button class="chip" aria-pressed="${tb===k}" data-act="icTab" data-k="${k}">${esc(t('ic_t_'+k))}</button>`).join('')}</div>
  ${tb==='mat'?`<div class="row" style="gap:6px;margin:6px 0 10px;flex-wrap:wrap"><input class="field" id="clsNew" data-in="clsNew" dir="auto" placeholder="${esc(t('icl_new'))}" value="${esc(S.clsNew||'')}" style="max-width:220px"><button class="btn btn-ghost rp-btn" data-act="clsAdd">+ ${t('icl_new')}</button></div>`+icCostCols(catalogView()):pcostView()}`}
/* the unit cost of each material (used for the cost of goods in the income statement) sits beside it here; the separate
   "Item cost" page was removed (2026-12). Costs still update by themselves at the weighted average when purchases arrive. */
function icCostCols(h){const missing=ITEMS.filter(it=>!(itemCost(it.id)>0)).length;
  const io=typeof ioBtns==='function'?ioBtns('costs').replace(t('io_menu'),t('co_io')):'';
  const head=`<div class="box ic-costs"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><span class="hint">${esc(t('co_hint2'))}</span>${io}</div>
    <div class="stats" style="margin-top:8px">${kpi(t('co_priced'),sar(ITEMS.length-missing))}${kpi(t('co_missing'),sar(missing),missing?'hot':'')}</div></div>`;
  const si=h.indexOf('<div class="stats">');h=si<0?head+h:h.slice(0,si)+head+h.slice(si);
  return h.replace(/<button class="oc[^"]*" data-act="catOpen" data-id="([^"]+)">[\s\S]*?<\/button>/g,(m,id)=>{const c=itemCost(id);
    return`<div class="ic-row${c>0?'':' st-low'}">${m}<label class="ic-cost"><span class="hint">${esc(t('co_cost'))}</span><input class="field num pr-in" id="cost-${esc(id)}" data-in="costIn" data-id="${esc(id)}" inputmode="decimal" dir="ltr" value="${c||''}" placeholder="0"></label></div>`})}
EXT.tabs.push({k:'itemsCost',l:'tab_itemsCost',roles:['finance'],view:itemsCostView});
Object.assign(A,{
  icTab(el){S.icTab=el.dataset.k;render()},
  clsAdd(){const n=String(S.clsNew||'').trim();if(!n)return;const L=((S.finCfg||{}).itemCls)||[];if(L.includes(n)||ICL_DEF.some(k=>t('icl_'+k)===n)){S.clsNew='';render();return}
    const itemClsL=[...L,n];S.finCfg=Object.assign({},S.finCfg||{},{itemCls:itemClsL});S.clsNew='';
    guard(async()=>{await saveFinCfg({itemCls:itemClsL})},()=>t('icl_added'))}
});
document.addEventListener('input',ev=>{const el=ev.target;if(el&&el.dataset&&el.dataset.in==='clsNew')S.clsNew=el.value});
document.addEventListener('change',ev=>{const el=ev.target;if(el&&el.id==='catCls'){S.catCls=el.value;render()}});

/* ---------- what is waiting, on top of each department's first page ---------- */
function homeCards(){let L;try{L=tabsFor()}catch(e){return''}if(!L.length||S.tab!==L[0].k)return'';
  const P=L.filter(x=>+x.b>0&&x.k!==S.tab&&!['mail','guide'].includes(x.k)).sort((a,b)=>(b.late?1:0)-(a.late?1:0)||(+b.b)-(+a.b));
  if(!P.length)return`<div class="box home-ok" style="margin-bottom:12px"><span class="hint">✓ ${esc(t('home_ok'))}</span></div>`;
  return`<div class="rp-sec" style="margin-top:0"><h3>${t('home_t')}</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin-bottom:14px">${P.map(x=>`<button class="box home-card" data-act="tab" data-k="${esc(x.k)}" style="text-align:start;cursor:pointer;${x.late?'border-color:#c0392b;':''}"><b class="num" style="font-size:1.5em;${x.late?'color:#c0392b':''}">${+x.b}</b><div>${esc(x.l)}</div></button>`).join('')}</div></div>`}
{const _v=view;view=function(){const skip=!S.role||['dash','cashier','kitchen','display'].includes(S.role);return(skip?'':homeCards())+_v()}}
/* the first-time admin code box also shows on the indicators page, now operations' first page */
{const _kv=kpiView;kpiView=function(){return(typeof adminBootBox==='function'?adminBootBox():'')+_kv()};
  EXT.tabs.forEach(x=>{if(x.k==='kpi')x.view=()=>kpiView()})}

/* ---------- quick bar: the most used pages on this device (pinned first), on top of every page ---------- */
const QB_N=6,qbKey=()=>'mk.qb.'+(S.realRole||'u')+'.'+S.role,qbGet=()=>{const q=LS.get(qbKey(),null);return q&&q.c?q:{c:{},p:[]}};
function qbBar(){if(!S.role||['cashier','kitchen','display','dash'].includes(S.role))return'';let L;try{L=tabsFor()}catch(e){return''}if(!L||L.length<6)return'';
  const q=qbGet(),has=k=>L.find(x=>x.k===k),pins=q.p.filter(has),top=Object.entries(q.c).filter(([k,n])=>has(k)&&!pins.includes(k)&&n>=2).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const ks=[...pins,...top].slice(0,QB_N),pinned=q.p.includes(S.tab);if(!ks.length)return'';
  return`<div class="qb" role="navigation" aria-label="${esc(t('qb_title'))}">${ks.map(k=>{const x=has(k);return`<button class="qb-btn${k===S.tab?' on':''}" data-act="tab" data-k="${esc(k)}" title="${esc(x.l)}"><span class="tab-ico">${navIcon(k)}</span><span class="qb-l">${esc(x.l)}</span>${+x.b?`<span class="badge num">${+x.b}</span>`:''}</button>`}).join('')}
    ${has(S.tab)?`<button class="qb-pin${pinned?' on':''}" data-act="qbPin" title="${esc(t(pinned?'qb_unpin':'qb_pin'))}" aria-label="${esc(t(pinned?'qb_unpin':'qb_pin'))}">${pinned?'★':'☆'}</button>`:''}</div>`}
{const _tab=A.tab;A.tab=function(el){try{const k=el.dataset.k,q=qbGet();q.c[k]=(q.c[k]||0)+1;LS.set(qbKey(),q)}catch(e){}return _tab.call(this,el)}}
A.qbPin=function(){const q=qbGet(),k=S.tab;if(!k)return;q.p=q.p.includes(k)?q.p.filter(x=>x!==k):[...q.p,k].slice(-QB_N);LS.set(qbKey(),q);toast(t(q.p.includes(k)?'qb_pinned':'qb_unpinned'));render()};
{const _v=view;view=function(){return qbBar()+_v()}}

/* ---------- employee files in the operations archive (view and add; HR keeps deleting) ---------- */
function arcEmpView(){const q=String(S.arcEmpQ||'').trim().toLowerCase(),P=(S.staff||[]).filter(x=>x.fromHR&&x.active!==false&&(!q||String(x.name).toLowerCase().includes(q)||String(x.no||'').includes(q))).sort((a,c)=>String(a.branch).localeCompare(String(c.branch),'ar')||String(a.name).localeCompare(String(c.name),'ar'));
  return`<input class="field" id="arcEmpQ" placeholder="${esc(t('ae_search'))}" value="${esc(S.arcEmpQ||'')}" style="margin-bottom:8px">
  <div class="list">${P.length?P.map(x=>`<button class="oc" data-act="arcEmpOpen" data-id="${esc(x.emp||String(x.id).replace(/^emp_/,''))}" data-n="${esc(x.name)}"><span style="flex:1;min-width:0"><span class="t">${esc(x.name)}</span><span class="s">${esc(x.branch||'')}${x.job?' · '+esc(x.job):''}</span></span></button>`).join(''):`<div class="empty">${esc(t('ae_none'))}</div>`}</div>`}
if(typeof archiveView==='function'){const _av=archiveView;archiveView=function(){if(S.role!=='manager')return _av();const e=!!S.arcEmp;
  return`<div class="filters" style="margin-bottom:6px"><button class="chip" aria-pressed="${!e}" data-act="arcEmp" data-k="">${esc(t('tab_archive'))}</button><button class="chip" aria-pressed="${e}" data-act="arcEmp" data-k="1">${esc(t('ae_title'))}</button></div>`+(e?`<h2>${t('ae_title')}</h2><p class="hint">${esc(t('ae_hint'))}</p>`+arcEmpView():_av())}}
A.arcEmp=el=>{S.arcEmp=!!el.dataset.k;render()};
A.arcEmpOpen=el=>{S.arcEmpOpen={id:el.dataset.id,name:el.dataset.n};S.openEmp=el.dataset.id;if(typeof efLoad==='function')efLoad(el.dataset.id);render()};
EXT.sheets.unshift(()=>S.arcEmpOpen&&S.role==='manager'&&typeof empFilesSection==='function'?hrSheetWrap(S.arcEmpOpen.name,empFilesSection(S.arcEmpOpen.id).replace(/<button class="btn btn-ghost rp-btn ef-del"[^>]*>[^<]*<\/button>/g,''),''):'');
EXT.close.push(()=>{if(S.arcEmpOpen){S.arcEmpOpen=null;S.openEmp=null}});
document.addEventListener('input',ev=>{const el=ev.target;if(el&&el.id==='arcEmpQ'){S.arcEmpQ=el.value;clearTimeout(S._aeT);S._aeT=setTimeout(()=>{render();const f=document.getElementById('arcEmpQ');if(f){f.focus();f.setSelectionRange(f.value.length,f.value.length)}},250)}});
A.whSub=el=>{S.whSub=el.dataset.k;render()};

A.icCosts=function(){S.icTab='mat';A.tab({dataset:{k:'itemsCost'}})};
