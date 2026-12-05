/* Maskob — shorter menus (2026-12). No page is removed: pages that belong together sit under one menu entry and
   switch with chips at the top of the page.
   The branch, nine entries instead of twenty-two:
     daily:      Home (phone home, indicators, calendar) · Orders (new, my orders/receiving) · Stock (stock, production,
                 count, transfers, expiry) · Daily closing (sales, custody) · Tasks and quality (checks, logs, visits)
     · Team (notes and warnings, team.js)
     occasional: Staff matters (leave request, forms, reviews, permissions) · Maintenance · Guide · Mail
     Reviews and employee permissions are for the branch manager (the branch code itself), not its sub-users.
   The warehouse, five entries: Incoming orders (to prepare, central kitchen, schedule, returns) · Stock (stock, expiry) ·
     Purchase orders · Mail; the department's users stay as the icon on top (no menu entry).
   Finance, eleven entries: Financial summary (summary, early warning) · Approvals · Expenses and payments · Suppliers and
     purchasing · Sales · Payroll · Items and cost · Profit and budget · Accounting · Finance assistant (fiai.js), then after a line Archive · Mail.
   HR, eight entries: Employees (employees, files, documents, reviews) · Attendance and leave (attendance, leave, excuses) ·
     Requests and approvals · Pay and dues (payroll, advances, vouchers, forms) · Custody, vehicles and licences, then after
     a line Operating guide · Archive · Mail.
   Operations, ten entries: Indicators and reports · Orders · Field follow-up (visits, logs, maintenance, checklist items) ·
     Team and schedule · Branch stock · Warehouse and central kitchen · Products and cost, then after a line Guide · Archive · Mail;
     the two pages called Production become Branch production and Kitchen production, Stock becomes Warehouse stock (here only).
   Central kitchen, four entries: Branch orders · Production and recipes · Stock (kitchen stock, materials from the
     warehouse, expiry) · Mail.
   Marketing, five entries: Indicators and analytics · Content and occasions · Ads and offers · Marketing assistant (mkai.js) · Mail. Purchasing: purchase
     orders and mail. General manager: Indicators (with the weekly report) · Approvals · Profit and budget · Oversight
     (early warning, audit trail) · Mail.
   System admin: Settings (general, branches) · Operating guide · Mail; Users and activity (accounts, activity log) opens
     from the users icon on top, like the departments' users.
   Employee self-service, four entries: the branch (team notes, team.js) · My file (file, reviews) · My pay (payslips, advances) · Attendance and leave.
   Loaded after theme.js, so it wraps every earlier tabsFor/view/navHtml. */
const BM_CFG={
  branch:{groups:[['home','bm_home',['mhome','kpi','opsCal']],['ord','nav_orders',['new','orders','tasks','ckOrd']],['inv','nav_inv',['bstock','prod','count','xfer','expiry']],
      ['close','tab_dclose',['sales','custody2']],['qual','bm_qual',['checks','blogs','maint','visits']],['team','bm_staffAff',['lr','forms','reviews','empPerm']]],
    order:['mhome','kpi','opsCal','new','orders','tasks','ckOrd','bstock','prod','count','xfer','expiry','sales','custody2','checks','blogs','maint','visits','brTeam','|',
      'lr','forms','reviews','empPerm','opsGuide','mail'],
    mgr:['reviews','empPerm']},
  warehouse:{groups:[['in','bm_whIn',['prep','ckSupply','sched','incoming']],['inv','nav_inv',['stock','expiry']]],
    order:['mhome','prep','ckSupply','sched','incoming','stock','expiry','purReq','mail'],
    hide:['deptUsers']},
  finance:{groups:[['fhome','bm_fHome',['mhome','fsum','warn']],['pay','bm_pay',['expenses','vouchers','advances','custodyAll']],
      ['sup','bm_sup',['purReq','poMatch','supinv','suppliers','supst']],['sales','bm_sales',['salesAll','apps','menuEng']],['payroll','bm_payroll',['payroll']],
      ['cost','bm_cost',['itemsCost','mcounts','ckCost']],['profit','bm_profit',['pnl','brProfit','budget','cash']],['acc','bm_acc',['ledger','close','assets','comply','audit']],['fiai','bm_fiAi',['fiAnom','fiVat','fiSim']]],
    order:['mhome','fsum','warn','approvals','expenses','vouchers','advances','custodyAll','purReq','poMatch','supinv','suppliers','supst','salesAll','apps','menuEng',
      'payroll','itemsCost','mcounts','ckCost','pnl','brProfit','budget','cash','ledger','close','assets','comply','audit','fiAnom','fiVat','fiSim','|','archive','mail'],
    hide:['deptUsers']},
  hr:{groups:[['emps','tab_emps',['emps','empFiles','docs','reviewsAll']],['att','bm_att',['attend','leaves','excuses']],['req','bm_req',['selfReqs','approvals']],
      ['pay','bm_hrPay',['payroll','advances','vouchers','forms']],['assets','bm_hrAst',['custody','vehicles','lic']]],
    order:['mhome','emps','empFiles','docs','reviewsAll','attend','leaves','excuses','selfReqs','approvals','payroll','advances','vouchers','forms','custody','vehicles','lic',
      '|','opsGuide','archive','mail'],
    hide:['deptUsers']},
  manager:{groups:[['rep','bm_mRep',['mhome','kpi','report','salesAll','bestBr']],['ord','nav_orders',['pending','all','poAll']],
      ['fol','bm_mFol',['visits','brWarnOps','blogsAll','maintAll','ckItems']],['team','bm_mTeam',['work','opsCal','reviewsAll']],
      ['brInv','bm_mBrInv',['bstockAll','prodAll','xferAll','expiry','stockVal']],['whck','bm_mWhCk',['stock','ckStock','ckProd']],
      ['prod','bm_mProd',['products','recipes','ckProds','pcost','menuEng','ckCost']]],
    order:['mhome','kpi','report','salesAll','bestBr','pending','all','poAll','visits','brWarnOps','blogsAll','maintAll','ckItems','work','opsCal','reviewsAll',
      'bstockAll','prodAll','xferAll','expiry','stockVal','stock','ckStock','ckProd','products','recipes','ckProds','pcost','menuEng','ckCost','|','opsGuide','archive','mail'],
    hide:['deptUsers'],ren:{prodAll:'bm_prodBr',ckProd:'bm_prodCk',stock:'bm_whStock',mhome:'bm_today'}},
  central:{groups:[['prod','bm_ckProd',['ckProd','ckProds']],['inv','nav_inv',['ckStock','ckSupply','expiry']]],
    order:['mhome','ckOrders','ckProd','ckProds','ckStock','ckSupply','expiry','mail'],hide:['deptUsers']},
  marketing:{groups:[['kpi','bm_mkKpi',['mkKpi','mktStats']],['cont','bm_mkCont',['content','mkOcc']],['ads','bm_mkAds',['mkAds','offers']],
      ['ai','bm_mkAi',['maWrite','maReview','maPlan','maTrack']]],
    order:['mhome','mkKpi','mktStats','content','mkOcc','mkAds','offers','maWrite','maReview','maPlan','maTrack','mail'],hide:['deptUsers']},
  purchasing:{groups:[],order:['mhome','purReq','mail'],hide:['deptUsers']},
  dash:{groups:[['dash','tab_dash',['dash','dashKpi','weekRep']],['profit','bm_profit',['brProfit','budget']],['ctl','bm_ctl',['warn','audit']]],
    order:['mhome','dash','dashKpi','weekRep','approvals','brProfit','budget','warn','audit','mail']},
  admin:{groups:[['set','bm_admSet',['branches','branchCfg']],['users','bm_admUsers',['users','actlog']]],
    order:['mhome','branches','branchCfg','users','actlog','opsGuide','mail'],ren:{branches:'bm_admGen'},hide:['users','actlog']},
  emp:{groups:[['me','bm_empMe',['me','myRev']],['pay','bm_empPay',['mySlips','myAdv']],['att','bm_empAtt',['myAtt','myLeave']]],
    order:['mhome','me','myRev','myTeam','mySlips','myAdv','myAtt','myLeave']}};
const bmCfg=()=>BM_CFG[S.role]||null;
const bmOn=()=>!!bmCfg();
const bmGroupOf=k=>{const c=bmCfg();return c?c.groups.find(g=>g[2].includes(k)):undefined};
{const _t=tabsFor;tabsFor=function(){let L=_t();const c=bmCfg();if(!c)return L;
  if(c.mgr&&S.userId&&S.realRole!=='owner')L=L.filter(x=>!c.mgr.includes(x.k));
  const O=c.order,div=O.indexOf('|'),end=div<0?O.length:div,pos=k=>{const i=O.indexOf(k);return i<0?end-.5:i};
  L=L.map((x,i)=>({x,i})).sort((a,b)=>pos(a.x.k)-pos(b.x.k)||a.i-b.i).map(o=>{const x=Object.assign({},o.x),g=bmGroupOf(x.k);
    if(g){x.bm=g[0];delete x.g}
    if(S.role==='branch'&&x.k==='tasks')x.l=t('tab_tasks');
    if(c.hide&&c.hide.includes(x.k))x.navHide=true;
    if(x.k==='opsGuide')x.l=t('bm_guide');if(x.k==='mhome')x.l=t('bm_today');if(c.ren&&c.ren[x.k])x.l=t(c.ren[x.k]);return x});
  if(div>=0){const first=L.find(x=>pos(x.k)>div);if(first)first.bmDiv=true}return L}}
const bmLast=()=>{const m=S.bmLast||(S.bmLast={});return m[S.role]||(m[S.role]={})};
/* the side menu: one entry per group (badges summed), a thin line before the occasional pages */
{const _n=navHtml;navHtml=function(tabs){const c=bmCfg();if(!c)return _n(tabs);
  tabs=tabs.filter(x=>!x.navHide);const last=bmLast(),out=[],done={};let run=[];
  const flush=()=>{if(run.length){out.push(_n(run));run=[]}};
  for(const x of tabs){if(x.bmDiv){flush();out.push('<div class="bm-div" role="separator"></div>')}
    const g=x.bm&&c.groups.find(y=>y[0]===x.bm),mem=g?tabs.filter(y=>y.bm===x.bm):[];
    if(!g||mem.length<2){run.push(g?Object.assign({},x,{l:t(g[1])}):x);continue}
    if(done[x.bm])continue;done[x.bm]=true;flush();
    const cur=mem.find(y=>y.k===S.tab),go=cur||mem.find(y=>y.k===last[x.bm])||mem[0],b=mem.reduce((s0,y)=>s0+(+y.b||0),0);
    out.push(`<button class="tab" role="tab" aria-selected="${!!cur}" data-act="tab" data-k="${esc(go.k)}"><span class="tab-ico">${navIcon(mem[0].k==='mhome'&&mem[1]?mem[1].k:mem[0].k)}</span><span class="tab-l">${esc(t(g[1]))}</span>${b?`<span class="badge num${mem.some(y=>y.late)?' late':''}">${b}</span>`:''}</button>`)}
  flush();return out.join('')}}
/* chips at the top of a merged page */
{const _v=view;view=function(){if(!bmOn())return _v();const h=_v();const g=bmGroupOf(S.tab);if(!g)return h;   // the page first: the phone home may switch the page
  let L=[];try{L=tabsFor()}catch(e){}const mem=L.filter(x=>x.bm===g[0]);if(mem.length<2)return h;
  bmLast()[g[0]]=S.tab;
  const bar=`<div class="filters bm-chips" style="margin-bottom:10px">${mem.map(x=>`<button class="chip" aria-pressed="${x.k===S.tab}" data-act="tab" data-k="${esc(x.k)}">${esc(x.l)}${+x.b?` <span class="badge num${x.late?' late':''}">${+x.b}</span>`:''}</button>`).join('')}</div>`;
  return bar+h}}
if(typeof MH_KEYS!=='undefined'){MH_KEYS.branch=['new','orders','sales','checks','count'];MH_KEYS.warehouse=['prep','sched','stock','expiry','purReq'];MH_KEYS.hr=['emps','leaves','selfReqs','attend','payroll'];MH_KEYS.dash=['dash','approvals','weekRep','brProfit','warn']}
