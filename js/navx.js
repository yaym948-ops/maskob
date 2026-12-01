/* Maskob — menu order and the finance items page.
   - The indicators page is the first entry for branches and operations (a branch sees its own row).
   - Branch: «طلب جديد» sits with its orders under «الطلبات»; expiry dates sit under the stock group (branch, warehouse,
     operations); excuses moved into the work schedule (staff-leave.js).
   - Finance «الأصناف والتكلفة»: stock materials (the catalog, with their classes) and the menu items with their ingredients.
   - Side-menu groups open when the mouse rests on them. Loaded last. */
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
  ${tb==='mat'?`<div class="row" style="gap:6px;margin:6px 0 10px;flex-wrap:wrap"><input class="field" id="clsNew" data-in="clsNew" dir="auto" placeholder="${esc(t('icl_new'))}" value="${esc(S.clsNew||'')}" style="max-width:220px"><button class="btn btn-ghost rp-btn" data-act="clsAdd">+ ${t('icl_new')}</button></div>`+catalogView():pcostView()}`}
EXT.tabs.push({k:'itemsCost',l:'tab_itemsCost',roles:['finance'],view:itemsCostView});
Object.assign(A,{
  icTab(el){S.icTab=el.dataset.k;render()},
  clsAdd(){const n=String(S.clsNew||'').trim();if(!n)return;const L=((S.finCfg||{}).itemCls)||[];if(L.includes(n)||ICL_DEF.some(k=>t('icl_'+k)===n)){S.clsNew='';render();return}
    const itemClsL=[...L,n];S.finCfg=Object.assign({},S.finCfg||{},{itemCls:itemClsL});S.clsNew='';
    guard(async()=>{await saveFinCfg({itemCls:itemClsL})},()=>t('icl_added'))}
});
document.addEventListener('input',ev=>{const el=ev.target;if(el&&el.dataset&&el.dataset.in==='clsNew')S.clsNew=el.value});
document.addEventListener('change',ev=>{const el=ev.target;if(el&&el.id==='catCls'){S.catCls=el.value;render()}});

/* ---------- side-menu groups open under the mouse ---------- */
{const hover=()=>typeof matchMedia==='function'&&matchMedia('(hover: hover) and (pointer: fine)').matches;
  const sub=h=>h&&h.nextElementSibling&&h.nextElementSibling.classList.contains('tab-sub')?h.nextElementSibling:null;
  const setOpen=(h,on)=>{const s=sub(h);if(!s||h.classList.contains('in'))return;h.setAttribute('aria-expanded',on?'true':'false');s.hidden=!on;(S.navOpen||(S.navOpen={}))[h.dataset.g]=on};
  document.addEventListener('mouseover',ev=>{if(!hover())return;const h=ev.target.closest&&ev.target.closest('.tab-grp');if(h&&h.getAttribute('aria-expanded')!=='true')setOpen(h,true)});
  document.addEventListener('mouseout',ev=>{if(!hover())return;const from=ev.target.closest&&(ev.target.closest('.tab-grp')||ev.target.closest('.tab-sub'));if(!from)return;
    const h=from.classList.contains('tab-grp')?from:from.previousElementSibling;if(!h||!h.classList.contains('tab-grp'))return;const s=sub(h),to=ev.relatedTarget;
    if(to&&(h.contains(to)||(s&&s.contains(to))))return;setOpen(h,false)})}
/* the first-time admin code box also shows on the indicators page, now operations' first page */
{const _kv=kpiView;kpiView=function(){return(typeof adminBootBox==='function'?adminBootBox():'')+_kv()};
  EXT.tabs.forEach(x=>{if(x.k==='kpi')x.view=()=>kpiView()})}

/* ---------- what is waiting, on top of each department's first page ---------- */
function homeCards(){let L;try{L=tabsFor()}catch(e){return''}if(!L.length||S.tab!==L[0].k)return'';
  const P=L.filter(x=>+x.b>0&&x.k!==S.tab&&!['mail','guide'].includes(x.k)).sort((a,b)=>(b.late?1:0)-(a.late?1:0)||(+b.b)-(+a.b));
  if(!P.length)return`<div class="box home-ok" style="margin-bottom:12px"><span class="hint">✓ ${esc(t('home_ok'))}</span></div>`;
  return`<div class="rp-sec" style="margin-top:0"><h3>${t('home_t')}</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin-bottom:14px">${P.map(x=>`<button class="box home-card" data-act="tab" data-k="${esc(x.k)}" style="text-align:start;cursor:pointer;${x.late?'border-color:#c0392b;':''}"><b class="num" style="font-size:1.5em;${x.late?'color:#c0392b':''}">${+x.b}</b><div>${esc(x.l)}</div></button>`).join('')}</div></div>`}
{const _v=view;view=function(){const skip=!S.role||['dash','cashier','kitchen','display'].includes(S.role);return(skip?'':homeCards())+_v()}}
