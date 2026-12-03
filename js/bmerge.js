/* Maskob — the branch menu in nine entries instead of twenty-two (2026-12). No page is removed: pages that belong
   together sit under one menu entry and switch with chips at the top of the page.
     daily:      Home (phone home, indicators, calendar) · Orders (new, my orders/receiving) · Stock (stock, production,
                 count, transfers, expiry) · Daily closing (sales, custody) · Tasks and quality (checks, logs, visits)
     occasional: Team (schedule, forms, reviews, permissions) · Maintenance · Guide · Mail
   Reviews and employee permissions are for the branch manager (the branch code itself), not its sub-users.
   Loaded after theme.js, so it wraps every earlier tabsFor/view/navHtml. */
const BM_GROUPS=[['home','bm_home',['mhome','kpi','opsCal']],['inv','nav_inv',['bstock','prod','count','xfer','expiry']],
  ['close','tab_dclose',['sales','custody2']],['qual','bm_qual',['checks','blogs','visits']],['team','bm_team',['lr','forms','reviews','empPerm']]];
const BM_ORDER=['mhome','kpi','opsCal','new','tasks','orders','ckOrd','bstock','prod','count','xfer','expiry','sales','custody2','checks','blogs','visits','|',
  'lr','forms','reviews','empPerm','maint','opsGuide','mail'];
const BM_MGR=['reviews','empPerm'];
const bmOn=()=>S.role==='branch';
const bmGroupOf=k=>BM_GROUPS.find(g=>g[2].includes(k));
{const _t=tabsFor;tabsFor=function(){let L=_t();if(!bmOn())return L;
  if(S.userId&&S.realRole!=='owner')L=L.filter(x=>!BM_MGR.includes(x.k));
  const div=BM_ORDER.indexOf('|'),pos=k=>{const i=BM_ORDER.indexOf(k);return i<0?div-.5:i};
  L=L.map((x,i)=>({x,i})).sort((a,b)=>pos(a.x.k)-pos(b.x.k)||a.i-b.i).map(o=>{const x=Object.assign({},o.x),g=bmGroupOf(x.k);
    if(g){x.bm=g[0];if(x.g==='inv'||x.g==='fol')delete x.g}
    if(x.k==='opsGuide')x.l=t('bm_guide');if(x.k==='mhome')x.l=t('bm_today');return x});
  const first=L.find(x=>pos(x.k)>div);if(first)first.bmDiv=true;return L}}
/* the side menu: one entry per group (badges summed), a thin line before the occasional pages */
{const _n=navHtml;navHtml=function(tabs){if(!bmOn())return _n(tabs);
  const last=S.bmLast||(S.bmLast={}),out=[],done={};let run=[];
  const flush=()=>{if(run.length){out.push(_n(run));run=[]}};
  for(const x of tabs){if(x.bmDiv){flush();out.push('<div class="bm-div" role="separator"></div>')}
    const g=x.bm&&BM_GROUPS.find(y=>y[0]===x.bm),mem=g?tabs.filter(y=>y.bm===x.bm):[];
    if(!g||mem.length<2){run.push(g?Object.assign({},x,{l:t(g[1])}):x);continue}
    if(done[x.bm])continue;done[x.bm]=true;flush();
    const cur=mem.find(y=>y.k===S.tab),go=cur||mem.find(y=>y.k===last[x.bm])||mem[0],b=mem.reduce((s0,y)=>s0+(+y.b||0),0);
    out.push(`<button class="tab" role="tab" aria-selected="${!!cur}" data-act="tab" data-k="${esc(go.k)}"><span class="tab-ico">${navIcon(mem[0].k==='mhome'&&mem[1]?mem[1].k:mem[0].k)}</span><span class="tab-l">${esc(t(g[1]))}</span>${b?`<span class="badge num${mem.some(y=>y.late)?' late':''}">${b}</span>`:''}</button>`)}
  flush();return out.join('')}}
/* chips at the top of a merged page */
{const _v=view;view=function(){if(!bmOn())return _v();const g=bmGroupOf(S.tab);if(!g)return _v();
  let L=[];try{L=tabsFor()}catch(e){}const mem=L.filter(x=>x.bm===g[0]);if(mem.length<2)return _v();
  (S.bmLast||(S.bmLast={}))[g[0]]=S.tab;
  const bar=`<div class="filters bm-chips" style="margin-bottom:10px">${mem.map(x=>`<button class="chip" aria-pressed="${x.k===S.tab}" data-act="tab" data-k="${esc(x.k)}">${esc(x.l)}${+x.b?` <span class="badge num${x.late?' late':''}">${+x.b}</span>`:''}</button>`).join('')}</div>`;
  return bar+_v()}}
if(typeof MH_KEYS!=='undefined')MH_KEYS.branch=['new','orders','sales','checks','count'];
